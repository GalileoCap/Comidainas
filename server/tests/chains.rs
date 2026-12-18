//! What the server promises the app about the chains' prices (docs/plan-precios.md, 6d): what a
//! store's answer reads as, that both calls need a plan's token, and that a product asked for is
//! fetched once by the loop and answered from then on. The stores' answers are trimmed copies of
//! real ones, in `tests/fixtures`.

use std::error::Error;
use std::sync::Arc;

use axum::Router;
use axum::body::Body;
use axum::http::{HeaderValue, Request, StatusCode};
use comidainas_server::chain_calls::refresh_one;
use comidainas_server::chains::{Chain, Unit, products};
use comidainas_server::fetch::Fetch;
use comidainas_server::http::{Server, app};
use comidainas_server::store::Store;
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

type Tried<T> = Result<T, Box<dyn Error>>;

const VTEX_SEARCH: &[u8] = include_bytes!("fixtures/vtex-search.json");
const COTO_SEARCH: &[u8] = include_bytes!("fixtures/coto-search.json");
const COTO_PRODUCT: &[u8] = include_bytes!("fixtures/coto-product.json");

#[test]
fn a_vtex_answer_reads_its_shelf_price_and_its_teasers() {
    let found = products(Chain::Carrefour, VTEX_SEARCH);
    let ids: Vec<&str> = found.iter().map(|p| p.id.as_str()).collect();
    assert_eq!(ids, ["504726", "720851"]);
    assert_eq!(found[0].unit, Unit::Un);
    assert!((found[1].price - 3825.0).abs() < f64::EPSILON);
    assert!((found[1].list - 5100.0).abs() < f64::EPSILON);
    assert!((found[0].list - found[0].price).abs() < f64::EPSILON);
    assert!(
        found[1]
            .promo
            .as_deref()
            .is_some_and(|p| p.starts_with("35% Off Tarjeta"))
    );
    assert_eq!(found[0].promo, None);
}

#[test]
fn a_coto_answer_takes_a_plain_percent_off_and_reads_weighed_ones_by_the_kilo() -> Tried<()> {
    let found = products(Chain::Coto, COTO_SEARCH);
    let acelga = found
        .iter()
        .find(|p| p.id == "00040156")
        .ok_or("no acelga")?;
    assert!((acelga.price - 1274.15).abs() < 1e-9);
    assert!(acelga.list > acelga.price);
    assert_eq!(acelga.promo.as_deref(), Some("15%Dto"));
    assert!(found.iter().any(|p| p.unit == Unit::Kg));
    let one = products(Chain::Coto, COTO_PRODUCT);
    assert_eq!(one.len(), 1);
    assert_eq!(one[0].name, "Acelga X Uni");
    Ok(())
}

/// A web that answers each store's address with its fixture, and counts the calls.
fn fixtures(calls: Arc<std::sync::atomic::AtomicUsize>) -> Fetch {
    Arc::new(move |url: &str| {
        calls.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        if url.contains("coto.com.ar/sitios/cdigi/productos/") {
            Ok(COTO_PRODUCT.to_vec())
        } else if url.contains("coto.com.ar") {
            Ok(COTO_SEARCH.to_vec())
        } else {
            Ok(VTEX_SEARCH.to_vec())
        }
    })
}

async fn call(
    app: &Router,
    path: &str,
    token: Option<&str>,
    body: Value,
) -> Tried<(StatusCode, Value)> {
    let mut request = Request::post(path).header("content-type", "application/json");
    if let Some(t) = token {
        request = request.header("authorization", format!("Bearer {t}"));
    }
    let response = app
        .clone()
        .oneshot(request.body(Body::from(body.to_string()))?)
        .await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    let value = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes)?
    };
    Ok((status, value))
}

#[tokio::test]
async fn a_product_asked_for_is_fetched_once_and_answered_from_then_on() -> Tried<()> {
    let calls = Arc::new(std::sync::atomic::AtomicUsize::new(0));
    let server = Server::new(Store::open(":memory:")?, fixtures(Arc::clone(&calls)));
    let app = app(
        Arc::clone(&server),
        vec![HeaderValue::from_static("https://comidainas.smplworks.net")],
    );
    let (_, opened) = call(&app, "/plans", None, json!({})).await?;
    let token = opened["token"].as_str().ok_or("no token")?;
    let acelga = json!({ "products": [{ "chain": "coto", "id": "00040156" }] });

    let (status, _) = call(&app, "/chain/prices", None, acelga.clone()).await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let (status, _) = call(
        &app,
        "/chain/search",
        None,
        json!({ "chain": "coto", "q": "acelga" }),
    )
    .await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let (status, _) = call(
        &app,
        "/chain/prices",
        Some(token),
        json!({ "products": [{ "chain": "coto", "id": "1/../x" }] }),
    )
    .await?;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 0);

    let (status, first) = call(&app, "/chain/prices", Some(token), acelga.clone()).await?;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(first["prices"], json!([]));
    assert!(refresh_one(&server).await.map_err(|e| format!("{e:?}"))?);
    assert!(!refresh_one(&server).await.map_err(|e| format!("{e:?}"))?);
    assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 1);

    let (_, then) = call(&app, "/chain/prices", Some(token), acelga).await?;
    assert_eq!(then["prices"][0]["name"], "Acelga X Uni");
    assert_eq!(then["prices"][0]["unit"], "un");
    assert_eq!(then["prices"][0]["promo"], "15%Dto");
    assert!(then["prices"][0]["list"].as_f64() > then["prices"][0]["price"].as_f64());

    let (status, found) = call(
        &app,
        "/chain/search",
        Some(token),
        json!({ "chain": "carrefour", "q": "acelga" }),
    )
    .await?;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(found["products"].as_array().map(Vec::len), Some(2));
    let before = calls.load(std::sync::atomic::Ordering::SeqCst);
    let (_, again) = call(
        &app,
        "/chain/search",
        Some(token),
        json!({ "chain": "carrefour", "q": " Acelga" }),
    )
    .await?;
    assert_eq!(again, found);
    assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), before);
    // A product found by a search and never asked for is not fetched again.
    assert!(!refresh_one(&server).await.map_err(|e| format!("{e:?}"))?);
    Ok(())
}
