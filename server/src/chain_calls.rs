//! The two calls on the chains' prices, and the loop that keeps them fresh (A50,
//! docs/plan-precios.md, 6d). Both calls take a plan's token, so the server is no open proxy.

use std::sync::Arc;
use std::time::Duration;

use axum::body::Bytes;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::Json;

use crate::chains::{
    Found, Prices, Wanted, prices_request, product_url, products, search_request, search_url,
};
use crate::core::Refusal;
use crate::discounts::{ChainDiscount, day_of, discounts as read_discounts, urls};
use crate::http::{Failure, Server, lock, now, token_of};

/// How long the loop waits between two fetches, so a store sees one call a second at most.
const BETWEEN_FETCHES: Duration = Duration::from_secs(1);
/// How long the loop waits when nothing is due, or after a failure of its own.
const IDLE: Duration = Duration::from_mins(1);

/// Fetches `url`, one outgoing call at a time across the server.
///
/// Effects: calls the network.
async fn fetch(server: &Server, url: String) -> Result<Vec<u8>, Failure> {
    let _turn = server.outgoing.lock().await;
    let get = Arc::clone(&server.fetch);
    tokio::task::spawn_blocking(move || get(&url))
        .await
        .map_err(|_| Failure::Chain("the fetch panicked".to_owned()))?
        .map_err(Failure::Chain)
}

/// `POST /chain/search`: the products of a chain's store that match the words, with their prices,
/// which the server keeps. The same words within a day are answered from what the server kept,
/// so two devices searching for the plan's foods call the store once.
///
/// Effects: reads the clock and the database, calls the network, writes the database.
pub async fn search(
    State(server): State<Arc<Server>>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Json<Found>, Failure> {
    let token = token_of(&headers)?;
    let (chain, q) = search_request(&body).ok_or(Refusal::Malformed)?;
    {
        let store = lock(&server)?;
        store.open_plan(&token.digest())?;
        if let Some(found) = store.searched_before(chain, &q, now()?)? {
            return Ok(Json(Found { products: found }));
        }
    }
    let answer = fetch(&server, search_url(chain, &q)).await?;
    let found = products(chain, &answer);
    let at = now()?;
    let mut store = lock(&server)?;
    store.found(chain, &found, at)?;
    store.searched(chain, &q, &found, at)?;
    Ok(Json(Found { products: found }))
}

/// `POST /chain/prices`: the last price of each product asked for that has one. Asking keeps the
/// product fresh for a month.
///
/// Effects: reads the clock, reads and writes the database.
pub async fn prices(
    State(server): State<Arc<Server>>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Json<Prices>, Failure> {
    let token = token_of(&headers)?;
    let wanted = prices_request(&body).ok_or(Refusal::Malformed)?;
    let mut store = lock(&server)?;
    let access = store.open_plan(&token.digest())?;
    let prices = store.ask(&access, &wanted, now()?)?;
    Ok(Json(Prices { prices }))
}

/// The answer to `/chain/discounts`.
#[derive(Debug, serde::Serialize)]
pub struct Discounts {
    pub discounts: Vec<ChainDiscount>,
}

/// `POST /chain/discounts`: the discounts the server last read from the chains' sites (A52).
/// Asking keeps them fresh for a month, and the first ask has them within a minute.
///
/// Effects: reads the clock, reads and writes the database.
pub async fn discounts(
    State(server): State<Arc<Server>>,
    headers: HeaderMap,
) -> Result<Json<Discounts>, Failure> {
    let token = token_of(&headers)?;
    let mut store = lock(&server)?;
    let access = store.open_plan(&token.digest())?;
    let discounts = store.ask_discounts(&access, now()?)?;
    Ok(Json(Discounts { discounts }))
}

/// Fetches the discounts of the chain due, if one is, and says whether one was. One answer that
/// fails keeps the chain's last discounts.
///
/// Effects: reads the clock and the database, calls the network, writes the database, writes to
/// stderr.
async fn refresh_discounts(server: &Server) -> Result<bool, Failure> {
    let Some(chain) = lock(server)?.discounts_due(now()?)? else {
        return Ok(false);
    };
    let mut answers = Vec::new();
    for url in urls(chain) {
        match fetch(server, url).await {
            Ok(body) => answers.push(body),
            Err(Failure::Chain(why)) => {
                eprintln!("comidainas-server: {} discounts: {why}", chain.name());
                lock(server)?.kept_discounts(chain, None, now()?)?;
                return Ok(true);
            }
            Err(other) => return Err(other),
        }
    }
    let at = now()?;
    let read = read_discounts(chain, &answers, &day_of(at));
    if read.is_empty() {
        eprintln!("comidainas-server: {} discounts: none read", chain.name());
    }
    lock(server)?.kept_discounts(chain, (!read.is_empty()).then_some(read.as_slice()), at)?;
    Ok(true)
}

/// Fetches the discounts due, else the product due next, if there is one, and says whether there
/// was.
///
/// Effects: reads the clock and the database, calls the network, writes the database, writes to
/// stderr.
pub async fn refresh_one(server: &Server) -> Result<bool, Failure> {
    if refresh_discounts(server).await? {
        return Ok(true);
    }
    let Some(Wanted { chain, id }) = lock(server)?.next_due(now()?)? else {
        return Ok(false);
    };
    let fetched = fetch(server, product_url(chain, &id)).await;
    let at = now()?;
    let found: Vec<_> = match fetched {
        Ok(body) => products(chain, &body)
            .into_iter()
            .filter(|p| p.id == id)
            .collect(),
        Err(Failure::Chain(why)) => {
            eprintln!("comidainas-server: {} {id}: {why}", chain.name());
            Vec::new()
        }
        Err(other) => return Err(other),
    };
    let mut store = lock(server)?;
    if found.is_empty() {
        store.missed(chain, &id, at)?;
    } else {
        store.found(chain, &found, at)?;
    }
    Ok(true)
}

/// Keeps every product asked for fresh, one a second while some are due, until the server stops.
///
/// Effects: reads the clock and the database, calls the network, writes the database, writes to
/// stderr, sleeps.
pub async fn refresh_forever(server: Arc<Server>) {
    loop {
        let wait = match refresh_one(&server).await {
            Ok(true) => BETWEEN_FETCHES,
            Ok(false) => IDLE,
            Err(e) => {
                eprintln!("comidainas-server: refreshing prices: {e:?}");
                IDLE
            }
        };
        tokio::time::sleep(wait).await;
    }
}
