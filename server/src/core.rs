//! What the server decides, with no I/O: the shape of what comes and goes, which version of a
//! record stays, and what a token is. The server orders records by their stamps and never reads
//! their values (A45, docs/plan-sync.md).

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use serde::{Deserialize, Serialize};
use serde_json::value::RawValue;
use sha2::{Digest, Sha256};

/// A moment, in milliseconds since the epoch.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct Millis(pub u64);

/// The largest request body, in bytes. With [`MAX_REQUESTS`] it holds the server under 50 MB.
pub const MAX_BODY: usize = 1024 * 1024;
/// The requests served at once. The rest wait their turn.
pub const MAX_REQUESTS: usize = 8;
/// A page of records stops once its values pass this many bytes, so an answer stays near
/// [`MAX_BODY`] whatever the plan holds.
pub const PAGE_BYTES: usize = 512 * 1024;
/// How far ahead of the server's clock a stamp may be. A device whose clock runs further ahead
/// would win every conflict until the world caught up with it.
pub const MAX_AHEAD_MS: u64 = 24 * 60 * 60 * 1000;
/// The longest record key, in bytes.
pub const MAX_KEY: usize = 200;

const MS_DIGITS: usize = 13;
const COUNT_DIGITS: usize = 6;
const MAX_DEVICE: usize = 16;
const TOKEN_BYTES: usize = 32;

/// Why a request is refused.
#[derive(Debug, PartialEq, Eq)]
pub enum Refusal {
    /// No token, or one that names no plan.
    Unauthorized,
    /// The body is not the JSON the call takes.
    Malformed,
    /// The body is over [`MAX_BODY`].
    TooLarge,
    /// A stamp that does not have the shape `src/core/sync.ts` writes.
    BadStamp,
    /// A stamp further ahead of the server's clock than [`MAX_AHEAD_MS`].
    StampAhead,
    /// A record key that is empty or longer than [`MAX_KEY`].
    BadKey,
}

/// When a record changed, by the hybrid logical clock of `src/core/sync.ts`: 13 digits of
/// milliseconds, 6 of counter and the device's id, joined by dots. Two stamps compare as strings.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(transparent)]
pub struct Stamp(String);

impl Stamp {
    /// The stamp `s` is, if it has the shape of one and is no more than [`MAX_AHEAD_MS`] after
    /// `now`.
    pub fn parse(s: String, now: Millis) -> Result<Self, Refusal> {
        let parts: Vec<&str> = s.split('.').collect();
        let [ms, count, device] = parts.as_slice() else {
            return Err(Refusal::BadStamp);
        };
        let digits = |p: &str, n: usize| p.len() == n && p.bytes().all(|b| b.is_ascii_digit());
        let device_ok = !device.is_empty()
            && device.len() <= MAX_DEVICE
            && device
                .bytes()
                .all(|b| b.is_ascii_digit() || b.is_ascii_lowercase());
        if !(digits(ms, MS_DIGITS) && digits(count, COUNT_DIGITS) && device_ok) {
            return Err(Refusal::BadStamp);
        }
        let at: u64 = ms.parse().map_err(|_| Refusal::BadStamp)?;
        if at > now.0.saturating_add(MAX_AHEAD_MS) {
            return Err(Refusal::StampAhead);
        }
        Ok(Self(s))
    }

    /// A stamp read back from the store, which only holds stamps that passed [`Stamp::parse`].
    pub fn stored(s: String) -> Self {
        Self(s)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Whether a record stamped `came` replaces the version held, stamped `held`. The later stamp
/// wins, and on a tie the held version stays, as `newer` does in `src/core/sync.ts`.
pub fn replaces(held: Option<&Stamp>, came: &Stamp) -> bool {
    held.is_none_or(|h| h < came)
}

/// The record number to read after, for a device that read up to `since` from a plan whose last
/// record is numbered `last`. A device that read past `last` read numbers the server lost, as
/// after the database comes back from a backup, and reads everything again.
pub fn read_from(since: i64, last: i64) -> i64 {
    if since > last { 0 } else { since }
}

/// A record as it travels: its key, its value as the device wrote it, whether it was deleted,
/// and when it changed.
#[derive(Debug, Serialize)]
pub struct Record {
    pub key: String,
    pub value: Box<RawValue>,
    pub deleted: bool,
    pub stamp: Stamp,
}

#[derive(Deserialize)]
struct RecordIn {
    key: String,
    value: Box<RawValue>,
    deleted: bool,
    stamp: String,
}

#[derive(Deserialize)]
struct SyncIn {
    since: i64,
    changes: Vec<RecordIn>,
}

/// What a device sends to `/sync`: its queue of changes, and the last record number it has seen.
#[derive(Debug)]
pub struct SyncRequest {
    /// Record numbers start at 1, so 0 asks for every record.
    pub since: i64,
    pub changes: Vec<Record>,
}

/// The `/sync` request in `body`, with every stamp and key checked against `now`.
pub fn sync_request(body: &[u8], now: Millis) -> Result<SyncRequest, Refusal> {
    let read: SyncIn = serde_json::from_slice(body).map_err(|_| Refusal::Malformed)?;
    if read.since < 0 {
        return Err(Refusal::Malformed);
    }
    let changes = read
        .changes
        .into_iter()
        .map(|r| {
            if r.key.is_empty() || r.key.len() > MAX_KEY {
                return Err(Refusal::BadKey);
            }
            Ok(Record {
                key: r.key,
                value: r.value,
                deleted: r.deleted,
                stamp: Stamp::parse(r.stamp, now)?,
            })
        })
        .collect::<Result<_, _>>()?;
    Ok(SyncRequest {
        since: read.since,
        changes,
    })
}

/// The answer to `/sync`: the plan's records numbered after `since`, oldest first, the number of
/// the last one sent, and whether more remain after it.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Synced {
    pub records: Vec<Record>,
    pub up_to: i64,
    pub more: bool,
}

/// The secret that opens a plan: 32 random bytes, written in base64url. Its debug form hides it.
pub struct Token([u8; TOKEN_BYTES]);

impl std::fmt::Debug for Token {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Token(…)")
    }
}

/// The SHA-256 of a token's bytes: what the store keeps instead of the token.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TokenDigest(pub [u8; 32]);

impl Token {
    pub fn from_bytes(bytes: [u8; TOKEN_BYTES]) -> Self {
        Self(bytes)
    }

    pub fn digest(&self) -> TokenDigest {
        TokenDigest(Sha256::digest(self.0).into())
    }

    /// The token as the device keeps it and shows it in the link to join the plan.
    pub fn shown(&self) -> String {
        URL_SAFE_NO_PAD.encode(self.0)
    }
}

/// The token an `Authorization: Bearer <token>` header carries.
pub fn bearer(header: Option<&str>) -> Result<Token, Refusal> {
    let written = header
        .and_then(|h| h.strip_prefix("Bearer "))
        .ok_or(Refusal::Unauthorized)?;
    let bytes = URL_SAFE_NO_PAD
        .decode(written)
        .map_err(|_| Refusal::Unauthorized)?;
    let bytes: [u8; TOKEN_BYTES] = bytes.try_into().map_err(|_| Refusal::Unauthorized)?;
    Ok(Token(bytes))
}

/// The answer to `/plans` and `/token`: the plan's token, shown this once.
#[derive(Debug, Serialize)]
pub struct Opened {
    pub token: String,
}
