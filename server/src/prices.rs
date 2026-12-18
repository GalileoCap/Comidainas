//! The chains' prices the server keeps in `SQLite` (A50, docs/plan-precios.md, 6d). A product is
//! fetched again a day after its last try, while some plan asked for it in the last month.

use rusqlite::{OptionalExtension, params};

use crate::chains::{Chain, Priced, Product, Unit, Wanted};
use crate::core::Millis;
use crate::deals::Terms;
use crate::discounts::{CHAINS, ChainDiscount};
use crate::store::{Access, Store, StoreError};

/// How long after a try a product is due again. Under a day, so the daily price does not drift
/// later each day by the time a fetch takes.
pub const REFRESH_MS: u64 = 20 * 60 * 60 * 1000;
/// How long after a plan last asked for a product the server keeps fetching it.
pub const ASKED_WITHIN_MS: u64 = 30 * 24 * 60 * 60 * 1000;

/// `SQLite` stores integers signed. A moment past `i64::MAX` milliseconds is not one this server
/// lives to see, and saturates.
fn stored(m: Millis) -> i64 {
    i64::try_from(m.0).unwrap_or(i64::MAX)
}

/// The words of a search as the cache keys them: the same words in another case are the same
/// search.
fn search_key(q: &str) -> String {
    q.split_whitespace()
        .map(str::to_lowercase)
        .collect::<Vec<_>>()
        .join(" ")
}

/// A product's list price as kept. A row fetched before the server kept list prices has none, and
/// its list price is its shelf price until the next fetch, at most [`REFRESH_MS`] later.
fn listed(list: Option<f64>, price: f64) -> f64 {
    list.unwrap_or(price)
}

/// What a product's promos ask, as kept. A row fetched before the server kept them has none: no
/// deal and no card, until the next fetch, at most [`REFRESH_MS`] later.
fn termed(terms: Option<&str>) -> Terms {
    terms
        .and_then(|t| serde_json::from_str(t).ok())
        .unwrap_or_default()
}

/// What a product's promos ask, to keep: none when they ask nothing.
fn kept_terms(terms: &Terms) -> Option<String> {
    (*terms != Terms::default())
        .then(|| serde_json::to_string(terms).ok())
        .flatten()
}

impl Store {
    /// Marks the products as asked for now, and answers with those that have a price. One never
    /// fetched is due at once, and has a price at a later call.
    ///
    /// Effects: reads and writes the database.
    pub fn ask(
        &mut self,
        _proof: &Access,
        wanted: &[Wanted],
        now: Millis,
    ) -> Result<Vec<Priced>, StoreError> {
        let tx = self.db.transaction()?;
        let mut out = Vec::new();
        {
            let mut mark = tx.prepare_cached(
                "INSERT INTO products (chain, id, asked) VALUES (?1, ?2, ?3)
                 ON CONFLICT (chain, id) DO UPDATE SET asked = excluded.asked",
            )?;
            let mut read = tx.prepare_cached(
                "SELECT name, unit, price, promo, fetched, list, terms FROM products
                 WHERE chain = ?1 AND id = ?2 AND price IS NOT NULL",
            )?;
            for w in wanted {
                mark.execute(params![w.chain.name(), w.id, stored(now)])?;
                let row = read
                    .query_row(params![w.chain.name(), w.id], |r| {
                        Ok((
                            r.get::<_, String>(0)?,
                            r.get::<_, String>(1)?,
                            r.get::<_, f64>(2)?,
                            r.get::<_, Option<String>>(3)?,
                            r.get::<_, i64>(4)?,
                            r.get::<_, Option<f64>>(5)?,
                            r.get::<_, Option<String>>(6)?,
                        ))
                    })
                    .optional()?;
                let Some((name, unit, price, promo, fetched, list, terms)) = row else {
                    continue;
                };
                let (Some(unit), Ok(fetched)) = (Unit::named(&unit), u64::try_from(fetched)) else {
                    continue;
                };
                out.push(Priced {
                    chain: w.chain,
                    product: Product {
                        id: w.id.clone(),
                        name,
                        unit,
                        price,
                        list: listed(list, price),
                        promo,
                        terms: termed(terms.as_deref()),
                    },
                    fetched,
                });
            }
        }
        tx.commit()?;
        Ok(out)
    }

    /// Keeps what a store showed of each product, as of `now`.
    ///
    /// Effects: writes the database.
    pub fn found(
        &mut self,
        chain: Chain,
        products: &[Product],
        now: Millis,
    ) -> Result<(), StoreError> {
        let tx = self.db.transaction()?;
        {
            let mut put = tx.prepare_cached(
                "INSERT INTO products
                   (chain, id, name, unit, price, list, promo, terms, fetched, tried)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
                 ON CONFLICT (chain, id) DO UPDATE SET
                   name = excluded.name, unit = excluded.unit, price = excluded.price,
                   list = excluded.list, promo = excluded.promo, terms = excluded.terms,
                   fetched = excluded.fetched, tried = excluded.tried",
            )?;
            for p in products {
                put.execute(params![
                    chain.name(),
                    p.id,
                    p.name,
                    p.unit.name(),
                    p.price,
                    p.list,
                    p.promo,
                    kept_terms(&p.terms),
                    stored(now)
                ])?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    /// Notes a try at the product that found nothing, as when the store dropped it or did
    /// not answer. Its last price stays, and it is due again a day later.
    ///
    /// Effects: writes the database.
    pub fn missed(&self, chain: Chain, id: &str, now: Millis) -> Result<(), StoreError> {
        self.db.execute(
            "UPDATE products SET tried = ?3 WHERE chain = ?1 AND id = ?2",
            params![chain.name(), id, stored(now)],
        )?;
        Ok(())
    }

    /// Keeps which products a search found, in their order, so the same words within
    /// [`REFRESH_MS`] are answered without calling the store.
    ///
    /// Effects: writes the database.
    pub fn searched(
        &self,
        chain: Chain,
        q: &str,
        products: &[Product],
        now: Millis,
    ) -> Result<(), StoreError> {
        let ids: Vec<&str> = products.iter().map(|p| p.id.as_str()).collect();
        self.db.execute(
            "INSERT INTO searches (chain, q, ids, fetched) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT (chain, q) DO UPDATE SET ids = excluded.ids, fetched = excluded.fetched",
            params![chain.name(), search_key(q), ids.join(" "), stored(now)],
        )?;
        Ok(())
    }

    /// What the same words found at the chain within [`REFRESH_MS`], with each product as it was
    /// last seen. None when they were not searched for that recently.
    ///
    /// Effects: reads the database.
    pub fn searched_before(
        &self,
        chain: Chain,
        q: &str,
        now: Millis,
    ) -> Result<Option<Vec<Product>>, StoreError> {
        let ids: Option<String> = self
            .db
            .query_row(
                "SELECT ids FROM searches WHERE chain = ?1 AND q = ?2 AND fetched > ?3",
                params![
                    chain.name(),
                    search_key(q),
                    stored(Millis(now.0.saturating_sub(REFRESH_MS)))
                ],
                |r| r.get(0),
            )
            .optional()?;
        let Some(ids) = ids else { return Ok(None) };
        let mut read = self.db.prepare_cached(
            "SELECT name, unit, price, promo, list, terms FROM products
             WHERE chain = ?1 AND id = ?2 AND price IS NOT NULL",
        )?;
        let mut out = Vec::new();
        for id in ids.split_whitespace() {
            let row = read
                .query_row(params![chain.name(), id], |r| {
                    Ok((
                        r.get::<_, String>(0)?,
                        r.get::<_, String>(1)?,
                        r.get::<_, f64>(2)?,
                        r.get::<_, Option<String>>(3)?,
                        r.get::<_, Option<f64>>(4)?,
                        r.get::<_, Option<String>>(5)?,
                    ))
                })
                .optional()?;
            let Some((name, unit, price, promo, list, terms)) = row else {
                continue;
            };
            let Some(unit) = Unit::named(&unit) else {
                continue;
            };
            out.push(Product {
                id: id.to_owned(),
                name,
                unit,
                price,
                list: listed(list, price),
                promo,
                terms: termed(terms.as_deref()),
            });
        }
        Ok(Some(out))
    }

    /// The product to fetch next: one asked for within [`ASKED_WITHIN_MS`] and not tried for
    /// [`REFRESH_MS`], never-tried ones first.
    ///
    /// Effects: reads the database.
    pub fn next_due(&self, now: Millis) -> Result<Option<Wanted>, StoreError> {
        let row = self
            .db
            .query_row(
                "SELECT chain, id FROM products
                 WHERE asked >= ?1 AND (tried IS NULL OR tried <= ?2)
                 ORDER BY tried IS NOT NULL, tried LIMIT 1",
                params![
                    stored(Millis(now.0.saturating_sub(ASKED_WITHIN_MS))),
                    stored(Millis(now.0.saturating_sub(REFRESH_MS)))
                ],
                |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)),
            )
            .optional()?;
        Ok(row.and_then(|(chain, id)| Chain::named(&chain).map(|chain| Wanted { chain, id })))
    }

    /// Marks the chains' discounts as asked for now, and answers with those the server has.
    ///
    /// Effects: reads and writes the database.
    pub fn ask_discounts(
        &mut self,
        _proof: &Access,
        now: Millis,
    ) -> Result<Vec<ChainDiscount>, StoreError> {
        let tx = self.db.transaction()?;
        let mut out = Vec::new();
        {
            let mut mark = tx.prepare_cached(
                "INSERT INTO discounts (chain, asked) VALUES (?1, ?2)
                 ON CONFLICT (chain) DO UPDATE SET asked = excluded.asked",
            )?;
            let mut read = tx.prepare_cached("SELECT body FROM discounts WHERE chain = ?1")?;
            for chain in CHAINS {
                mark.execute(params![chain.name(), stored(now)])?;
                let body: Option<String> = read.query_row(params![chain.name()], |r| r.get(0))?;
                // A body in a shape an older server wrote does not read, and counts as never
                // fetched: the loop fetches it again within a day.
                if let Some(list) =
                    body.and_then(|b| serde_json::from_str::<Vec<ChainDiscount>>(&b).ok())
                {
                    out.extend(list);
                }
            }
        }
        tx.commit()?;
        Ok(out)
    }

    /// The chain whose discounts are due: asked for within [`ASKED_WITHIN_MS`] and not tried for
    /// [`REFRESH_MS`], never-tried ones first.
    ///
    /// Effects: reads the database.
    pub fn discounts_due(&self, now: Millis) -> Result<Option<Chain>, StoreError> {
        let chain: Option<String> = self
            .db
            .query_row(
                "SELECT chain FROM discounts
                 WHERE asked >= ?1 AND (tried IS NULL OR tried <= ?2)
                 ORDER BY tried IS NOT NULL, tried LIMIT 1",
                params![
                    stored(Millis(now.0.saturating_sub(ASKED_WITHIN_MS))),
                    stored(Millis(now.0.saturating_sub(REFRESH_MS)))
                ],
                |r| r.get(0),
            )
            .optional()?;
        Ok(chain.and_then(|c| Chain::named(&c)))
    }

    /// Keeps a chain's discounts as of `now`, or notes a try that found none, keeping the last.
    ///
    /// Effects: writes the database.
    pub fn kept_discounts(
        &self,
        chain: Chain,
        list: Option<&[ChainDiscount]>,
        now: Millis,
    ) -> Result<(), StoreError> {
        let body = list.map(serde_json::to_string).transpose().map_err(|e| {
            StoreError::Sqlite(rusqlite::Error::ToSqlConversionFailure(Box::new(e)))
        })?;
        match body {
            Some(body) => self.db.execute(
                "UPDATE discounts SET body = ?2, tried = ?3 WHERE chain = ?1",
                params![chain.name(), body, stored(now)],
            )?,
            None => self.db.execute(
                "UPDATE discounts SET tried = ?2 WHERE chain = ?1",
                params![chain.name(), stored(now)],
            )?,
        };
        Ok(())
    }
}
