//! The plans and their records in `SQLite`. A plan is reached only through [`Access`], which only
//! [`Store::open_plan`] and [`Store::create_plan`] make, so every read and write acts on a plan
//! whose token was checked.

use rusqlite::{Connection, OptionalExtension, params};
use serde_json::value::RawValue;

use crate::core::{PAGE_BYTES, Record, Stamp, Synced, TokenDigest, read_from, replaces};

const SCHEMA: &str = "
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY,
  digest BLOB NOT NULL UNIQUE,
  last INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS records (
  plan INTEGER NOT NULL REFERENCES plans(id),
  key TEXT NOT NULL,
  stamp TEXT NOT NULL,
  value TEXT NOT NULL,
  deleted INTEGER NOT NULL,
  number INTEGER NOT NULL,
  PRIMARY KEY (plan, key)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS records_by_number ON records (plan, number);
CREATE TABLE IF NOT EXISTS products (
  chain TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT,
  unit TEXT,
  price REAL,
  list REAL,
  promo TEXT,
  terms TEXT,
  fetched INTEGER,
  tried INTEGER,
  asked INTEGER,
  PRIMARY KEY (chain, id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS discounts (
  chain TEXT NOT NULL PRIMARY KEY,
  body TEXT,
  tried INTEGER,
  asked INTEGER
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS searches (
  chain TEXT NOT NULL,
  q TEXT NOT NULL,
  ids TEXT NOT NULL,
  fetched INTEGER NOT NULL,
  PRIMARY KEY (chain, q)
) WITHOUT ROWID;
";

/// `SQLite`'s page cache, in KiB. Its default is 2 MB, and the server has 50 MB in all.
const CACHE_KIB: i64 = 2048;

/// Proof that a request's token opens this plan.
#[derive(Debug)]
pub struct Access {
    plan: i64,
}

/// Why the store failed.
#[derive(Debug)]
pub enum StoreError {
    /// The token names no plan.
    NoPlan,
    Sqlite(rusqlite::Error),
}

impl std::fmt::Display for StoreError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NoPlan => f.write_str("the token opens no plan"),
            Self::Sqlite(e) => write!(f, "sqlite: {e}"),
        }
    }
}

impl std::error::Error for StoreError {}

impl From<rusqlite::Error> for StoreError {
    fn from(e: rusqlite::Error) -> Self {
        Self::Sqlite(e)
    }
}

/// The columns of `products` a database made before the server kept them lacks: the list price
/// (A52) and what the promos ask (A53).
const LATER_COLUMNS: [(&str, &str); 2] = [("list", "REAL"), ("terms", "TEXT")];

/// Adds to a database made before them the columns it lacks.
///
/// Effects: reads and writes the database.
fn add_later_columns(db: &Connection) -> Result<(), StoreError> {
    for (name, kind) in LATER_COLUMNS {
        let has: bool = db.query_row(
            "SELECT count(*) > 0 FROM pragma_table_info('products') WHERE name = ?1",
            [name],
            |r| r.get(0),
        )?;
        if !has {
            db.execute_batch(&format!("ALTER TABLE products ADD COLUMN {name} {kind}"))?;
        }
    }
    Ok(())
}

pub struct Store {
    pub(crate) db: Connection,
}

impl Store {
    /// The store in the database at `path`, made if it is missing.
    ///
    /// Effects: opens and writes the database file.
    pub fn open(path: &str) -> Result<Self, StoreError> {
        let db = Connection::open(path)?;
        db.execute_batch(SCHEMA)?;
        add_later_columns(&db)?;
        db.pragma_update(None, "cache_size", -CACHE_KIB)?;
        Ok(Self { db })
    }

    /// Copies the database to `dest`, consistent even while the server writes it.
    ///
    /// Effects: reads the database, writes the file at `dest`.
    pub fn backup(&self, dest: &str) -> Result<(), StoreError> {
        self.db.backup(
            rusqlite::MAIN_DB,
            dest,
            None::<fn(rusqlite::backup::Progress)>,
        )?;
        Ok(())
    }

    /// A new, empty plan that `digest`'s token opens.
    ///
    /// Effects: writes the database.
    pub fn create_plan(&self, digest: &TokenDigest) -> Result<Access, StoreError> {
        self.db
            .execute("INSERT INTO plans (digest) VALUES (?1)", params![digest.0])?;
        Ok(Access {
            plan: self.db.last_insert_rowid(),
        })
    }

    /// The plan `digest`'s token opens.
    ///
    /// Effects: reads the database.
    pub fn open_plan(&self, digest: &TokenDigest) -> Result<Access, StoreError> {
        self.db
            .query_row(
                "SELECT id FROM plans WHERE digest = ?1",
                params![digest.0],
                |r| r.get(0),
            )
            .optional()?
            .map(|plan| Access { plan })
            .ok_or(StoreError::NoPlan)
    }

    /// Gives the plan a new token, which `digest` is the digest of. The old one opens nothing.
    ///
    /// Effects: writes the database.
    pub fn rotate(&self, access: &Access, digest: &TokenDigest) -> Result<(), StoreError> {
        self.db.execute(
            "UPDATE plans SET digest = ?1 WHERE id = ?2",
            params![digest.0, access.plan],
        )?;
        Ok(())
    }

    /// Keeps each change whose stamp is later than the version held, numbered after every record
    /// the plan has.
    ///
    /// Effects: reads and writes the database.
    pub fn apply(&mut self, access: &Access, changes: &[Record]) -> Result<(), StoreError> {
        let tx = self.db.transaction()?;
        let mut last: i64 = tx.query_row(
            "SELECT last FROM plans WHERE id = ?1",
            params![access.plan],
            |r| r.get(0),
        )?;
        {
            let mut held =
                tx.prepare_cached("SELECT stamp FROM records WHERE plan = ?1 AND key = ?2")?;
            let mut put = tx.prepare_cached(
                "INSERT INTO records (plan, key, stamp, value, deleted, number)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)
                 ON CONFLICT (plan, key) DO UPDATE SET
                   stamp = excluded.stamp, value = excluded.value,
                   deleted = excluded.deleted, number = excluded.number",
            )?;
            for c in changes {
                let stamp: Option<String> = held
                    .query_row(params![access.plan, c.key], |r| r.get(0))
                    .optional()?;
                if replaces(stamp.map(Stamp::stored).as_ref(), &c.stamp) {
                    last += 1;
                    put.execute(params![
                        access.plan,
                        c.key,
                        c.stamp.as_str(),
                        c.value.get(),
                        c.deleted,
                        last
                    ])?;
                }
            }
        }
        tx.execute(
            "UPDATE plans SET last = ?1 WHERE id = ?2",
            params![last, access.plan],
        )?;
        tx.commit()?;
        Ok(())
    }

    /// The plan's records numbered after `since`, oldest first, until their values pass
    /// [`PAGE_BYTES`].
    ///
    /// Effects: reads the database.
    pub fn since(&self, access: &Access, since: i64) -> Result<Synced, StoreError> {
        let last: i64 = self.db.query_row(
            "SELECT last FROM plans WHERE id = ?1",
            params![access.plan],
            |r| r.get(0),
        )?;
        let since = read_from(since, last);
        let mut rows = self.db.prepare_cached(
            "SELECT key, value, deleted, stamp, number FROM records
             WHERE plan = ?1 AND number > ?2 ORDER BY number",
        )?;
        let mut rows = rows.query(params![access.plan, since])?;
        let mut records = Vec::new();
        let mut bytes = 0;
        let mut up_to = since;
        while let Some(row) = rows.next()? {
            if bytes >= PAGE_BYTES {
                return Ok(Synced {
                    records,
                    up_to,
                    more: true,
                });
            }
            let value: String = row.get(1)?;
            bytes += value.len();
            records.push(Record {
                key: row.get(0)?,
                value: RawValue::from_string(value).map_err(|e| {
                    StoreError::Sqlite(rusqlite::Error::FromSqlConversionFailure(
                        1,
                        rusqlite::types::Type::Text,
                        Box::new(e),
                    ))
                })?,
                deleted: row.get(2)?,
                stamp: Stamp::stored(row.get(3)?),
            });
            up_to = row.get(4)?;
        }
        Ok(Synced {
            records,
            up_to,
            more: false,
        })
    }
}
