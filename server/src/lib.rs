//! The sync server of comidainas (A45, docs/plan-sync.md). It keeps each plan's records, keeps the
//! newest version of each, and hands every device the ones it has not seen. It also fetches the
//! chains' prices for the plans (A50, docs/plan-precios.md).

pub mod chain_calls;
pub mod chains;
pub mod core;
pub mod deals;
pub mod discounts;
pub mod fetch;
pub mod http;
pub mod prices;
pub mod store;
