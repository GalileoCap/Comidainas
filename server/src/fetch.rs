//! The server's one outgoing call: a GET to a chain's store (A50).

use std::sync::Arc;
use std::time::Duration;

use ureq::tls::{TlsConfig, TlsProvider};

/// Fetches an address and answers with its body, or with why it could not. The tests give one
/// that answers from files.
pub type Fetch = Arc<dyn Fn(&str) -> Result<Vec<u8>, String> + Send + Sync>;

/// How long a store has to answer, under the 10 seconds a request to this server may take. Coto
/// takes from a third of a second to nine.
const STORE_TIMEOUT: Duration = Duration::from_secs(9);
/// The largest answer read. A Coto search is about 400 kB.
const MAX_ANSWER: u64 = 2 * 1024 * 1024;

/// A [`Fetch`] that calls the web, over TLS checked against the Mozilla roots.
#[expect(
    deprecated,
    reason = "ring lacks post-quantum key exchange, which public prices do not need, and it \
              cross-builds to musl where aws-lc does not build as easily"
)]
pub fn from_the_web() -> Fetch {
    let tls = TlsConfig::builder()
        .provider(TlsProvider::Rustls)
        .unversioned_rustls_crypto_provider(Arc::new(rustls::crypto::ring::default_provider()))
        .build();
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(STORE_TIMEOUT))
        .user_agent("comidainas-server")
        .tls_config(tls)
        .build()
        .into();
    Arc::new(move |url| get(&agent, url))
}

/// Effects: calls the network.
fn get(agent: &ureq::Agent, url: &str) -> Result<Vec<u8>, String> {
    let mut answer = agent.get(url).call().map_err(|e| e.to_string())?;
    answer
        .body_mut()
        .with_config()
        .limit(MAX_ANSWER)
        .read_to_vec()
        .map_err(|e| e.to_string())
}
