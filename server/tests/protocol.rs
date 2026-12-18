//! What the server promises the app (docs/plan-sync.md, El protocolo): a change made on one device
//! reaches the other, the later stamp wins, a token opens only its plan until it is replaced, and
//! what would break the 50 MB ceiling is refused or paged.

use std::error::Error;
use std::sync::Arc;

use axum::Router;
use axum::body::Body;
use axum::http::{HeaderValue, Request, StatusCode};
use comidainas_server::core::{MAX_BODY, PAGE_BYTES};
use comidainas_server::http::{Server, app};
use comidainas_server::store::Store;
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

type Tried<T> = Result<T, Box<dyn Error>>;

const SITE: &str = "https://comidainas.smplworks.net";
/// Two stamps 100 seconds apart, `EARLY` first.
const EARLY: &str = "1797500000000.000000.aaaaaa";
const LATE: &str = "1797500100000.000000.bbbbbb";

fn server() -> Tried<Router> {
    Ok(app(
        Server::new(
            Store::open(":memory:")?,
            Arc::new(|_: &str| Err("no network in tests".to_owned())),
        ),
        vec![HeaderValue::from_static(SITE)],
    ))
}

async fn call(
    app: &Router,
    path: &str,
    token: Option<&str>,
    body: Body,
) -> Tried<(StatusCode, Value)> {
    let mut request = Request::post(path).header("content-type", "application/json");
    if let Some(t) = token {
        request = request.header("authorization", format!("Bearer {t}"));
    }
    let response = app.clone().oneshot(request.body(body)?).await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    let value = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes)?
    };
    Ok((status, value))
}

async fn create(app: &Router) -> Tried<String> {
    let (status, body) = call(app, "/plans", None, Body::empty()).await?;
    assert_eq!(status, StatusCode::CREATED);
    Ok(body["token"].as_str().ok_or("no token")?.to_owned())
}

async fn sync(app: &Router, token: &str, since: i64, changes: Value) -> Tried<(StatusCode, Value)> {
    let body = json!({ "since": since, "changes": changes }).to_string();
    call(app, "/sync", Some(token), Body::from(body)).await
}

fn record(key: &str, value: &Value, stamp: &str) -> Value {
    json!({ "key": key, "value": value, "deleted": false, "stamp": stamp })
}

#[tokio::test]
async fn a_change_from_one_device_reaches_the_other_once() -> Tried<()> {
    let app = server()?;
    let token = create(&app).await?;
    let change = record("utensils", &json!(["olla"]), EARLY);
    let (status, _) = sync(&app, &token, 0, json!([change])).await?;
    assert_eq!(status, StatusCode::OK);

    let (_, got) = sync(&app, &token, 0, json!([])).await?;
    assert_eq!(got["records"], json!([change]));
    assert_eq!(got["more"], json!(false));
    let (_, again) = sync(
        &app,
        &token,
        got["upTo"].as_i64().ok_or("no upTo")?,
        json!([]),
    )
    .await?;
    assert_eq!(again["records"], json!([]));
    Ok(())
}

#[tokio::test]
async fn the_later_stamp_stays_whichever_arrives_first_and_a_tie_keeps_what_is_held() -> Tried<()> {
    let app = server()?;
    let token = create(&app).await?;
    let late = record("utensils", &json!(["olla"]), LATE);
    sync(&app, &token, 0, json!([late])).await?;
    let early = record("utensils", &json!(["sartén"]), EARLY);
    let tie = record("utensils", &json!(["wok"]), LATE);
    let (_, got) = sync(&app, &token, 0, json!([early, tie])).await?;
    assert_eq!(got["records"], json!([late]));
    Ok(())
}

#[tokio::test]
async fn a_token_opens_only_its_plan_until_it_is_replaced() -> Tried<()> {
    let app = server()?;
    let token = create(&app).await?;
    let other = create(&app).await?;
    sync(
        &app,
        &other,
        0,
        json!([record("eaters", &json!({}), EARLY)]),
    )
    .await?;
    let (_, mine) = sync(&app, &token, 0, json!([])).await?;
    assert_eq!(mine["records"], json!([]));

    let (status, _) = sync(&app, "AAAA", 0, json!([])).await?;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let (status, fresh) = call(&app, "/token", Some(&token), Body::empty()).await?;
    assert_eq!(status, StatusCode::OK);
    let (old, _) = sync(&app, &token, 0, json!([])).await?;
    assert_eq!(old, StatusCode::UNAUTHORIZED);
    let (new, _) = sync(
        &app,
        fresh["token"].as_str().ok_or("no token")?,
        0,
        json!([]),
    )
    .await?;
    assert_eq!(new, StatusCode::OK);
    Ok(())
}

#[tokio::test]
async fn a_stamp_days_ahead_of_the_server_clock_is_refused() -> Tried<()> {
    let app = server()?;
    let token = create(&app).await?;
    let (status, body) = sync(
        &app,
        &token,
        0,
        json!([record("eaters", &json!({}), "9999999999999.000000.aaaaaa")]),
    )
    .await?;
    assert_eq!(
        (status, body),
        (
            StatusCode::UNPROCESSABLE_ENTITY,
            json!({ "error": "stamp_ahead" })
        )
    );
    Ok(())
}

#[tokio::test]
async fn a_body_over_a_megabyte_is_refused_and_a_large_plan_comes_in_pages() -> Tried<()> {
    let app = server()?;
    let token = create(&app).await?;
    let (status, body) = sync(
        &app,
        &token,
        0,
        json!([record("big", &json!("x".repeat(MAX_BODY)), EARLY)]),
    )
    .await?;
    assert_eq!(
        (status, body),
        (
            StatusCode::PAYLOAD_TOO_LARGE,
            json!({ "error": "too_large" })
        )
    );

    let piece = json!("x".repeat(PAGE_BYTES / 4));
    let changes: Vec<Value> = (0..6)
        .map(|i| record(&format!("recipes/r{i}"), &piece, EARLY))
        .collect();
    sync(&app, &token, 0, json!(changes)).await?;
    let (_, first) = sync(&app, &token, 0, json!([])).await?;
    assert_eq!(first["more"], json!(true));
    let (_, rest) = sync(
        &app,
        &token,
        first["upTo"].as_i64().ok_or("no upTo")?,
        json!([]),
    )
    .await?;
    assert_eq!(rest["more"], json!(false));
    let count = |v: &Value| v["records"].as_array().map_or(0, Vec::len);
    assert_eq!(count(&first) + count(&rest), 6);
    Ok(())
}

#[tokio::test]
async fn only_the_site_may_call_from_a_browser() -> Tried<()> {
    let app = server()?;
    let preflight = |origin: &str| {
        Request::options("/sync")
            .header("origin", origin)
            .header("access-control-request-method", "POST")
            .header(
                "access-control-request-headers",
                "authorization,content-type",
            )
            .body(Body::empty())
    };
    let site = app.clone().oneshot(preflight(SITE)?).await?;
    assert_eq!(
        site.headers().get("access-control-allow-origin"),
        Some(&HeaderValue::from_static(SITE))
    );
    let elsewhere = app.oneshot(preflight("https://example.com")?).await?;
    assert_eq!(elsewhere.headers().get("access-control-allow-origin"), None);
    Ok(())
}

#[tokio::test]
async fn a_device_that_read_past_the_server_numbers_reads_everything_again() -> Tried<()> {
    // As after the database comes back from a backup older than what the device read.
    let app = server()?;
    let token = create(&app).await?;
    let change = record("utensils", &json!(["olla"]), EARLY);
    sync(&app, &token, 0, json!([change])).await?;
    let (_, got) = sync(&app, &token, 999, json!([])).await?;
    assert_eq!(got["records"], json!([change]));
    assert_eq!(got["upTo"], json!(1));
    Ok(())
}
