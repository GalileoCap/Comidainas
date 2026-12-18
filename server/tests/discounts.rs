//! What the server promises the app about the chains' discounts (docs/plan-precios.md, 6f): what
//! each chain's answer reads as, and that `/chain/discounts` needs a plan's token and answers what
//! the loop read. The chains' answers are trimmed copies of real ones, in `tests/fixtures`.

use std::error::Error;
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};

use axum::body::Body;
use axum::http::{HeaderValue, Request, StatusCode};
use comidainas_server::chain_calls::refresh_one;
use comidainas_server::discounts::{
    Cap, ChainDiscount, Format, Per, Section, carrefour, coto, dia,
};
use comidainas_server::fetch::Fetch;
use comidainas_server::http::{Server, app};
use comidainas_server::store::Store;
use http_body_util::BodyExt;
use serde_json::Value;
use tower::ServiceExt;

type Tried<T> = Result<T, Box<dyn Error>>;

const PROMOTIONS: &[u8] = include_bytes!("fixtures/carrefour-promotions.json");
const CARDS: &[u8] = include_bytes!("fixtures/carrefour-cards.json");
const BANKS: &[u8] = include_bytes!("fixtures/carrefour-banks.json");
const DIA: &[u8] = include_bytes!("fixtures/dia-payments.json");
const COTO: &[u8] = include_bytes!("fixtures/coto-promotions.json");
const TODAY: &str = "2026-12-17";

fn by_payment<'a>(list: &'a [ChainDiscount], payment: &str) -> Tried<&'a ChainDiscount> {
    Ok(list
        .iter()
        .find(|d| d.payments.iter().any(|p| p == payment))
        .ok_or(format!("no discount with {payment}"))?)
}

#[test]
fn carrefour_reads_the_formats_the_cap_of_the_tier_and_what_stacks() -> Tried<()> {
    let read = carrefour(PROMOTIONS, CARDS, BANKS, TODAY);
    // The online-only one, the instalments and the provinces' one are left out.
    assert_eq!(read.len(), 5);
    let digital = by_payment(&read, "Cuenta Digital Carrefour")?;
    assert!(digital.stacks && digital.cap.is_none());
    assert_eq!(digital.weekdays, [5]);
    assert_eq!(
        digital.formats.as_deref(),
        Some(&[Format::Hyper, Format::Market, Format::Express][..])
    );
    assert_eq!(
        digital.except,
        [Section::Meat, Section::Produce, Section::Egg, Section::Deli]
    );
    assert_eq!(digital.until.as_deref(), Some("2026-12-31"));
    // Its short text says $10.000 a month, the legal text a cap for each tier of its percent.
    let patagonia = by_payment(&read, "Banco Patagonia")?;
    assert_eq!(
        patagonia.cap,
        Some(Cap {
            pesos: 10_000.0,
            per: Per::Month
        })
    );
    assert!(!patagonia.stacks);
    assert_eq!(by_payment(&read, "Mercado Pago")?.min, Some(20_000.0));
    Ok(())
}

#[test]
fn dia_reads_the_promos_shown_in_its_stores_with_their_terms() -> Tried<()> {
    let read = dia(DIA, TODAY);
    // Out: an online one, an expired one, an inactive one and instalments.
    let titles: Vec<&str> = read.iter().map(|d| d.title.as_str()).collect();
    assert_eq!(
        titles,
        [
            "Banco Provincia",
            "MP  15%",
            "Columbia 20% de reintegro",
            "Naranja 25%",
            "Ciudadania Portena"
        ]
    );
    let mp = by_payment(&read, "Mercado Pago")?;
    assert_eq!(
        (mp.min, mp.until.as_deref(), mp.stacks),
        (Some(35_000.0), Some("2026-12-27"), false)
    );
    let naranja = by_payment(&read, "Naranja X")?;
    assert_eq!(
        naranja.cap,
        Some(Cap {
            pesos: 9_500.0,
            per: Per::Week
        })
    );
    let columbia = by_payment(&read, "Banco Columbia")?;
    assert_eq!(
        columbia.cap,
        Some(Cap {
            pesos: 10_000.0,
            per: Per::Purchase
        })
    );
    assert!(by_payment(&read, "Ciudadanía Porteña")?.stacks);
    Ok(())
}

#[test]
fn coto_reads_its_stores_discounts_and_a_one_day_one() -> Tried<()> {
    let read = coto(COTO, TODAY);
    assert_eq!(read.len(), 6);
    let comunidad = by_payment(&read, "Comunidad Coto")?;
    assert_eq!((comunidad.percent, comunidad.cap), (15.0, None));
    assert!(!by_payment(&read, "MODO")?.stacks);
    let icbc = by_payment(&read, "ICBC")?;
    assert_eq!(icbc.until.as_deref(), Some(TODAY));
    assert!(
        coto(COTO, "2026-12-18")
            .iter()
            .all(|d| d.payments != ["ICBC"])
    );
    Ok(())
}

/// A web that answers each chain's address with its fixture, and counts the calls.
fn fixtures(calls: Arc<AtomicUsize>) -> Fetch {
    Arc::new(move |url: &str| {
        calls.fetch_add(1, Ordering::SeqCst);
        Ok(if url.contains("GetPromotions") {
            PROMOTIONS
        } else if url.contains("GetCards") {
            CARDS
        } else if url.contains("GetBanks") {
            BANKS
        } else if url.contains("supermercadosdia") {
            DIA
        } else {
            COTO
        }
        .to_vec())
    })
}

async fn call(app: &axum::Router, path: &str, token: Option<&str>) -> Tried<(StatusCode, Value)> {
    let mut request = Request::post(path).header("content-type", "application/json");
    if let Some(t) = token {
        request = request.header("authorization", format!("Bearer {t}"));
    }
    let response = app.clone().oneshot(request.body(Body::from("{}"))?).await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    Ok((status, serde_json::from_slice(&bytes)?))
}

#[tokio::test]
async fn discounts_asked_for_are_read_by_the_loop_and_answered_from_then_on() -> Tried<()> {
    let calls = Arc::new(AtomicUsize::new(0));
    let server = Server::new(Store::open(":memory:")?, fixtures(Arc::clone(&calls)));
    let app = app(
        Arc::clone(&server),
        vec![HeaderValue::from_static("https://comidainas.smplworks.net")],
    );
    let (_, opened) = call(&app, "/plans", None).await?;
    let token = opened["token"].as_str().ok_or("no token")?;
    let (status, _) = call(&app, "/chain/discounts", None).await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, first) = call(&app, "/chain/discounts", Some(token)).await?;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(first["discounts"], serde_json::json!([]));
    for _ in 0..3 {
        assert!(refresh_one(&server).await.map_err(|e| format!("{e:?}"))?);
    }
    assert!(!refresh_one(&server).await.map_err(|e| format!("{e:?}"))?);
    assert_eq!(calls.load(Ordering::SeqCst), 5);

    let (_, then) = call(&app, "/chain/discounts", Some(token)).await?;
    let chains: Vec<&str> = then["discounts"]
        .as_array()
        .ok_or("no list")?
        .iter()
        .filter_map(|d| d["chain"].as_str())
        .collect();
    assert!(
        ["carrefour", "dia", "coto"]
            .iter()
            .all(|c| chains.contains(c))
    );
    Ok(())
}
