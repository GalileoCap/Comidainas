//! The calls, and where every failure becomes an answer (A45, docs/plan-sync.md). The chains'
//! calls are in `chain_calls` (A50).

use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use axum::Router;
use axum::body::Bytes;
use axum::extract::rejection::BytesRejection;
use axum::extract::{DefaultBodyLimit, State};
use axum::http::header::{AUTHORIZATION, CONTENT_TYPE};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode};
use axum::response::{IntoResponse, Json, Response};
use axum::routing::{get, post};
use tower::limit::ConcurrencyLimitLayer;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::timeout::TimeoutLayer;

use crate::chain_calls;
use crate::core::{
    MAX_BODY, MAX_REQUESTS, Millis, Opened, Refusal, Synced, Token, bearer, sync_request,
};
use crate::fetch::Fetch;
use crate::store::{Store, StoreError};

/// How long a request may take, its body's upload included, before it is cut and its turn freed.
const REQUEST_TIMEOUT: Duration = Duration::from_secs(10);
/// How long a browser may keep the answer to its CORS preflight.
const PREFLIGHT_CACHE: Duration = Duration::from_hours(24);

/// What every request shares: the store, how to reach the chains' stores, and the turn for
/// calling them, one at a time.
pub struct Server {
    store: Mutex<Store>,
    pub(crate) fetch: Fetch,
    pub(crate) outgoing: tokio::sync::Mutex<()>,
}

impl Server {
    pub fn new(store: Store, fetch: Fetch) -> Arc<Self> {
        Arc::new(Self {
            store: Mutex::new(store),
            fetch,
            outgoing: tokio::sync::Mutex::new(()),
        })
    }
}

type Shared = Arc<Server>;

/// Why a call did not do what it was asked.
#[derive(Debug)]
pub enum Failure {
    Refused(Refusal),
    Store(StoreError),
    /// The store's lock was poisoned by a request that panicked while holding it.
    Poisoned,
    Random,
    Clock,
    /// A chain's store did not answer, or answered an error.
    Chain(String),
}

impl From<Refusal> for Failure {
    fn from(r: Refusal) -> Self {
        Self::Refused(r)
    }
}

impl From<StoreError> for Failure {
    fn from(e: StoreError) -> Self {
        match e {
            StoreError::NoPlan => Self::Refused(Refusal::Unauthorized),
            e @ StoreError::Sqlite(_) => Self::Store(e),
        }
    }
}

#[derive(serde::Serialize)]
struct Error {
    error: &'static str,
}

impl IntoResponse for Failure {
    fn into_response(self) -> Response {
        let (status, error) = match self {
            Self::Refused(Refusal::Unauthorized) => (StatusCode::UNAUTHORIZED, "unauthorized"),
            Self::Refused(Refusal::Malformed) => (StatusCode::BAD_REQUEST, "malformed"),
            Self::Refused(Refusal::TooLarge) => (StatusCode::PAYLOAD_TOO_LARGE, "too_large"),
            Self::Refused(Refusal::BadStamp) => (StatusCode::BAD_REQUEST, "bad_stamp"),
            Self::Refused(Refusal::BadKey) => (StatusCode::BAD_REQUEST, "bad_key"),
            Self::Refused(Refusal::StampAhead) => (StatusCode::UNPROCESSABLE_ENTITY, "stamp_ahead"),
            Self::Store(e) => internal(&e.to_string()),
            Self::Poisoned => internal("the store's lock is poisoned"),
            Self::Random => internal("no randomness for a token"),
            Self::Clock => internal("the clock is before 1970"),
            Self::Chain(why) => {
                eprintln!("comidainas-server: a chain's store: {why}");
                (StatusCode::BAD_GATEWAY, "chain")
            }
        };
        (status, Json(Error { error })).into_response()
    }
}

/// Logs a failure that is the server's own, and answers it without its detail.
///
/// Effects: writes to stderr.
fn internal(what: &str) -> (StatusCode, &'static str) {
    eprintln!("comidainas-server: {what}");
    (StatusCode::INTERNAL_SERVER_ERROR, "internal")
}

/// The server's routes over `store`, answering browsers from `origins` only.
pub fn app(server: Shared, origins: Vec<HeaderValue>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::POST])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE])
        .max_age(PREFLIGHT_CACHE);
    Router::new()
        .route("/plans", post(create_plan))
        .route("/sync", post(sync))
        .route("/token", post(rotate_token))
        .route("/chain/search", post(chain_calls::search))
        .route("/chain/prices", post(chain_calls::prices))
        .route("/chain/discounts", post(chain_calls::discounts))
        .route("/health", get(health))
        .with_state(server)
        .layer(DefaultBodyLimit::max(MAX_BODY))
        .layer(cors)
        .layer(TimeoutLayer::with_status_code(
            StatusCode::REQUEST_TIMEOUT,
            REQUEST_TIMEOUT,
        ))
        .layer(ConcurrencyLimitLayer::new(MAX_REQUESTS))
}

pub(crate) fn lock(server: &Server) -> Result<MutexGuard<'_, Store>, Failure> {
    server.store.lock().map_err(|_| Failure::Poisoned)
}

/// Effects: reads the clock.
pub(crate) fn now() -> Result<Millis, Failure> {
    let since = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|_| Failure::Clock)?;
    u64::try_from(since.as_millis())
        .map(Millis)
        .map_err(|_| Failure::Clock)
}

/// Effects: draws randomness.
fn new_token() -> Result<Token, Failure> {
    let mut bytes = [0; 32];
    getrandom::fill(&mut bytes).map_err(|_| Failure::Random)?;
    Ok(Token::from_bytes(bytes))
}

pub(crate) fn token_of(headers: &HeaderMap) -> Result<Token, Failure> {
    let header = headers.get(AUTHORIZATION).and_then(|h| h.to_str().ok());
    Ok(bearer(header)?)
}

/// `POST /plans`: a new, empty plan, and the token that opens it.
///
/// Effects: draws randomness, writes the database.
async fn create_plan(State(store): State<Shared>) -> Result<impl IntoResponse, Failure> {
    let token = new_token()?;
    lock(&store)?.create_plan(&token.digest())?;
    Ok((
        StatusCode::CREATED,
        Json(Opened {
            token: token.shown(),
        }),
    ))
}

/// `POST /sync`: keeps the device's changes that are newer, and answers with the records numbered
/// after the last one it saw.
///
/// Effects: reads the clock, reads and writes the database.
async fn sync(
    State(store): State<Shared>,
    headers: HeaderMap,
    body: Result<Bytes, BytesRejection>,
) -> Result<Json<Synced>, Failure> {
    let token = token_of(&headers)?;
    let body = body.map_err(|r| {
        Failure::Refused(if r.status() == StatusCode::PAYLOAD_TOO_LARGE {
            Refusal::TooLarge
        } else {
            Refusal::Malformed
        })
    })?;
    let request = sync_request(&body, now()?)?;
    drop(body);
    let mut store = lock(&store)?;
    let access = store.open_plan(&token.digest())?;
    store.apply(&access, &request.changes)?;
    drop(request.changes);
    Ok(Json(store.since(&access, request.since)?))
}

/// `POST /token`: a new token for the plan. The one that asked opens nothing anymore.
///
/// Effects: draws randomness, writes the database.
async fn rotate_token(
    State(store): State<Shared>,
    headers: HeaderMap,
) -> Result<Json<Opened>, Failure> {
    let token = token_of(&headers)?;
    let fresh = new_token()?;
    let store = lock(&store)?;
    let access = store.open_plan(&token.digest())?;
    store.rotate(&access, &fresh.digest())?;
    Ok(Json(Opened {
        token: fresh.shown(),
    }))
}

/// `GET /health`: whether the server answers, for the deploy to check that the server came up.
async fn health() -> StatusCode {
    StatusCode::NO_CONTENT
}
