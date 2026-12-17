//! The sync server of comidainas (A45, docs/plan-sync.md). It keeps each plan's records, keeps the
//! newest version of each, and hands every device the ones it has not seen.

pub mod core;
pub mod http;
pub mod store;
