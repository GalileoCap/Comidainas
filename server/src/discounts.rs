//! The chains' discounts by way of payment, read from their sites with no I/O (A52,
//! docs/plan-precios.md, 6f, and docs/research/precios.md). Carrefour answers a GraphQL query, Día
//! puts its promos in its page's content, and Coto answers a JSON service. The percent and the
//! days come as data. The cap, the least purchase, whether a discount stacks on the shelf promos
//! and what it leaves out come as legal text, read here by a few patterns.
//!
//! Only what holds in the stores counts. What does not read as a percent
//! off, such as interest-free instalments, is left out, and so is what holds only in a province
//! other than Buenos Aires.

use std::sync::LazyLock;

use regex_lite::{Captures, Regex};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::chains::Chain;
use crate::core::Millis;

/// What a cap is counted over.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Per {
    Purchase,
    Week,
    Month,
}

/// The most a discount gives back, and over what.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
pub struct Cap {
    pub pesos: f64,
    pub per: Per,
}

/// A section of the store a discount may leave out, as the legal text names it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Section {
    Meat,
    Produce,
    Egg,
    Deli,
    Fish,
}

/// A kind of Carrefour store: a discount may hold in some only.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Format {
    Hyper,
    Market,
    Express,
    Maxi,
}

/// A chain's discount paying in a certain way, as the app reads it.
#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
pub struct ChainDiscount {
    /// The chain's own id, or its title where it gives none, after the chain's name.
    pub id: String,
    pub chain: Chain,
    pub title: String,
    /// The chain's short text of the conditions, when it has one.
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub note: Option<String>,
    /// The ways to pay it holds for, any of them, by the names [`canonical`] gives.
    pub payments: Vec<String>,
    /// The days of the week, 0 for Sunday, as the app counts them.
    pub weekdays: Vec<u8>,
    pub percent: f64,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub cap: Option<Cap>,
    /// The least a purchase has to cost, in pesos.
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub min: Option<f64>,
    /// The first and last days it holds, as `YYYY-MM-DD`.
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub from: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub until: Option<String>,
    /// Whether it adds to a shelf promo. When the text does not say, it does not.
    pub stacks: bool,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub except: Vec<Section>,
    /// The Carrefour formats it holds in.
    #[serde(skip_serializing_if = "Option::is_none", default)]
    pub formats: Option<Vec<Format>>,
}

/// A pattern of this module. Each is a constant that the tests compile.
#[expect(
    clippy::expect_used,
    reason = "the patterns are constants, and every test reading a chain compiles them all"
)]
fn pattern(p: &str) -> Regex {
    Regex::new(p).expect("a constant pattern")
}

static PERCENT: LazyLock<Regex> = LazyLock::new(|| pattern(r"(\d{1,2})(?:,\d+)?\s*%"));
static OFF_WORDS: LazyLock<Regex> =
    LazyLock::new(|| pattern(r"DESCUENTO|REINTEGRO|AHORRO|BONIFICA|OFF"));
static AMOUNT: LazyLock<Regex> =
    LazyLock::new(|| pattern(r"\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?"));
static BARE_AMOUNT: LazyLock<Regex> = LazyLock::new(|| pattern(r"^[^$\d.]{0,30}?(\d{4,})"));
static CAP: LazyLock<Regex> =
    LazyLock::new(|| pattern(r"TOPE|LIMITE DE (?:DESCUENTO|REINTEGRO|DEVOLUCION)"));
static NO_CAP: LazyLock<Regex> = LazyLock::new(|| pattern(r"SIN (?:TOPE|LIMITE)"));
static WEEK: LazyLock<Regex> = LazyLock::new(|| pattern(r"SEMAN"));
static MONTH: LazyLock<Regex> = LazyLock::new(|| pattern(r"\bMES\b|MENSUAL"));
static PURCHASE: LazyLock<Regex> = LazyLock::new(|| pattern(r"TRANSACCI|COMPRA|TICKET|OPERACI"));
static MIN: LazyLock<Regex> = LazyLock::new(|| {
    pattern(
        r"(?:MINIMO DE COMPRA|COMPRA MINIMA|PAGO MINIMO|MONTO MINIMO|A PARTIR DE|MAYORES O IGUALES A|MAYOR O IGUAL A|COMPRAS DESDE)(?:\s+(?:DE|LOS))?\s*\$\s*(\d{1,3}(?:\.\d{3})+|\d+)",
    )
});
static NOT_STACKING: LazyLock<Regex> = LazyLock::new(|| {
    pattern(
        r"NO\s+(?:ES\s+|SON\s+|SERA\s+)?(?:ACUMULABLE|ACUMULA|CUMULATIVO|ACUMULATIVO)|SIN OFERTA",
    )
});
static STACKING: LazyLock<Regex> = LazyLock::new(|| pattern(r"ACUMULABLE|ACUMULATIVO|ACUMULA CON"));
static EXCLUSIONS: LazyLock<Regex> =
    LazyLock::new(|| pattern(r"NO INCLUYE|EXCLUID|EXCLUYE|NO PARTICIPA"));
static PROVINCE: LazyLock<Regex> = LazyLock::new(|| pattern(r"PROVINCIAS? DE:?\s+([A-Z ]{0,20})"));
static HERE: LazyLock<Regex> =
    LazyLock::new(|| pattern(r"\bCABA\b|\bAMBA\b|CAPITAL FEDERAL|TODO EL PAIS"));
static UNTIL: LazyLock<Regex> = LazyLock::new(|| {
    pattern(r"(?:HASTA(?: EL)?|\bAL|VALIDO PARA EL|VALIDA PARA EL)\s+(\d{1,2})/(\d{1,2})/(\d{4})")
});
static FROM: LazyLock<Regex> = LazyLock::new(|| {
    pattern(r"(?:DESDE(?: EL)?|\bDEL|VALIDO PARA EL|VALIDA PARA EL)\s+(\d{1,2})/(\d{1,2})/(\d{4})")
});
static MONTH_YEAR: LazyLock<Regex> = LazyLock::new(|| {
    pattern(
        r"(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s+(?:DE\s+|DEL\s+)?(\d{4})",
    )
});

const MONTHS: [&str; 12] = [
    "ENERO",
    "FEBRERO",
    "MARZO",
    "ABRIL",
    "MAYO",
    "JUNIO",
    "JULIO",
    "AGOSTO",
    "SEPTIEMBRE",
    "OCTUBRE",
    "NOVIEMBRE",
    "DICIEMBRE",
];

/// `s` in capitals without accents, its line breaks as spaces, so a pattern reads it whatever the
/// chain wrote.
pub fn fold(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            'á' | 'à' | 'ä' | 'â' | 'Á' | 'À' | 'Ä' | 'Â' => 'A',
            'é' | 'è' | 'ë' | 'ê' | 'É' | 'È' | 'Ë' | 'Ê' => 'E',
            'í' | 'ì' | 'ï' | 'î' | 'Í' | 'Ì' | 'Ï' | 'Î' => 'I',
            'ó' | 'ò' | 'ö' | 'ô' | 'Ó' | 'Ò' | 'Ö' | 'Ô' => 'O',
            'ú' | 'ù' | 'ü' | 'û' | 'Ú' | 'Ù' | 'Ü' | 'Û' => 'U',
            'ñ' | 'Ñ' => 'N',
            '\r' | '\n' | '\t' => ' ',
            c => c.to_ascii_uppercase(),
        })
        .collect()
}

/// The names a way to pay goes by across the chains, by its letters without "banco" or "de". A
/// name not here is kept as the chain wrote it, with spaces for underscores.
const NAMES: [(&str, &str); 37] = [
    ("COLUMBIA", "Banco Columbia"),
    ("NARANJA", "Naranja X"),
    ("NARANJAX", "Naranja X"),
    ("TARJETANARANJA", "Naranja X"),
    ("CUENTADNI", "Cuenta DNI"),
    ("MERCADOPAGO", "Mercado Pago"),
    ("MODO", "MODO"),
    ("ICBC", "ICBC"),
    ("CIUDAD", "Banco Ciudad"),
    ("NACION", "Banco Nación"),
    ("BNA", "Banco Nación"),
    ("GALICIA", "Banco Galicia"),
    ("MACRO", "Banco Macro"),
    ("PATAGONIA", "Banco Patagonia"),
    ("PROVINCIA", "Banco Provincia"),
    ("SANTANDER", "Santander"),
    ("SANTANDERRIO", "Santander"),
    ("BBVA", "BBVA"),
    ("FRANCES", "BBVA"),
    ("CREDICOOP", "Banco Credicoop"),
    ("SUPERVIELLE", "Supervielle"),
    ("SUPERVILLE", "Supervielle"),
    ("COMAFI", "Comafi"),
    ("ENTRERIOS", "Banco Entre Ríos"),
    ("ANSES", "ANSES"),
    ("PERSONALPAY", "Personal Pay"),
    ("MASTERCARD", "Mastercard"),
    ("AMERICANEXPRESS", "American Express"),
    ("AMEX", "American Express"),
    ("TARJETABA", "Ciudadanía Porteña"),
    ("CIUDADANIAPORTENA", "Ciudadanía Porteña"),
    ("CLUBLANACION", "Club La Nación"),
    ("MICARREFOUR", "Mi Carrefour"),
    ("CUENTADIGITAL", "Cuenta Digital Carrefour"),
    ("TARJETASTANDARDMASTERCARREFOUR", "Tarjeta Carrefour"),
    ("COMUNIDADCOTO", "Comunidad Coto"),
    ("CLUBDIA", "ClubDía"),
];

/// The name a way to pay goes by in every chain.
pub fn canonical(name: &str) -> String {
    let clean = name.replace('_', " ");
    let written = clean.split_whitespace().collect::<Vec<_>>().join(" ");
    let key: String = fold(&written)
        .split_whitespace()
        .filter(|w| !matches!(*w, "BANCO" | "DE" | "DEL"))
        .flat_map(str::chars)
        .filter(char::is_ascii_alphanumeric)
        .collect();
    NAMES
        .iter()
        .find(|(k, _)| *k == key)
        .map_or(written, |(_, n)| (*n).to_owned())
}

/// The digits of an amount written "20.000" or "20000", as pesos.
fn pesos(digits: &str) -> Option<f64> {
    digits.replace('.', "").parse().ok()
}

/// The first percent off in a text: a number from 1 to 99 before "%", with a word of discount
/// near it when `near` is true. A rate of 0 %, as of instalments, is none.
fn percent_in(text: &str, near: bool) -> Option<f64> {
    PERCENT.captures_iter(text).find_map(|c| {
        let n: f64 = c.get(1)?.as_str().parse().ok()?;
        let whole = c.get(0)?;
        let around =
            &text[floor(text, whole.start().saturating_sub(40))..ceil(text, whole.end() + 40)];
        (n > 0.0 && (!near || OFF_WORDS.is_match(around))).then_some(n)
    })
}

/// The nearest char boundary at or before `i`.
fn floor(s: &str, i: usize) -> usize {
    let mut i = i.min(s.len());
    while !s.is_char_boundary(i) {
        i -= 1;
    }
    i
}

/// The nearest char boundary at or after `i`, at most the end.
fn ceil(s: &str, i: usize) -> usize {
    let mut i = i.min(s.len());
    while !s.is_char_boundary(i) {
        i += 1;
    }
    i
}

/// What a cap is counted over, by the words of `text`.
fn period(text: &str) -> Option<Per> {
    if WEEK.is_match(text) {
        Some(Per::Week)
    } else if MONTH.is_match(text) {
        Some(Per::Month)
    } else if PURCHASE.is_match(text) {
        Some(Per::Purchase)
    } else {
        None
    }
}

/// The amount of a cap whose word starts at `at` and ends at `end`: the first after it, else a
/// bare number right after it, else the last in the few words before it. With where it ends.
fn cap_amount(text: &str, at: usize, end: usize) -> Option<(f64, usize)> {
    let after = &text[end..ceil(text, end + 90)];
    if let Some(c) = AMOUNT.captures(after) {
        return Some((pesos(c.get(1)?.as_str())?, end + c.get(0)?.end()));
    }
    if let Some(c) = BARE_AMOUNT.captures(after) {
        return Some((pesos(c.get(1)?.as_str())?, end + c.get(0)?.end()));
    }
    let before = &text[floor(text, at.saturating_sub(60))..at];
    let c = AMOUNT.captures_iter(before).last()?;
    Some((pesos(c.get(1)?.as_str())?, at))
}

/// The end of the sentence after `i`, or at most 120 bytes on.
fn sentence_end(text: &str, i: usize) -> usize {
    let limit = ceil(text, i + 120);
    text[i..limit].find(". ").map_or(limit, |k| i + k)
}

/// The cap a discount's texts say, folded, the short ones first. "Sin tope" in the title or the
/// short text is none. In the long text the search starts at the discount's own percent, so a text
/// listing a cap for each tier reads the tier's. A cap whose period the text does not say is by
/// the month, which promises the least.
fn cap_of(title: &str, short: &str, long: &str, percent: f64) -> Option<Cap> {
    if NO_CAP.is_match(title) || NO_CAP.is_match(short) {
        return None;
    }
    let mut amount = None;
    let mut per = None;
    for (text, own) in [(short, false), (long, true)] {
        let start = if own {
            text.find(&format!("{percent}%")).unwrap_or_default()
        } else {
            0
        };
        let Some(m) = CAP.find_at(text, start) else {
            continue;
        };
        if text[..m.start()].ends_with("SIN ") {
            return None;
        }
        let window_end;
        if amount.is_none() {
            let Some((pesos, end)) = cap_amount(text, m.start(), m.end()) else {
                continue;
            };
            amount = Some(pesos);
            window_end = sentence_end(text, end);
        } else {
            window_end = sentence_end(text, m.end());
        }
        per = per.or_else(|| period(&text[m.start()..window_end]));
        if per.is_some() {
            break;
        }
    }
    amount.map(|pesos| Cap {
        pesos,
        per: per.unwrap_or(Per::Month),
    })
}

fn min_of(text: &str) -> Option<f64> {
    MIN.captures(text).and_then(|c| pesos(c.get(1)?.as_str()))
}

/// Whether the text says the discount adds to the shelf promos. Silence is no.
fn stacks(text: &str) -> bool {
    !NOT_STACKING.is_match(text) && STACKING.is_match(text)
}

/// The sections the text leaves out, from the first word that starts a list of exclusions.
fn except(text: &str) -> Vec<Section> {
    let Some(m) = EXCLUSIONS.find(text) else {
        return Vec::new();
    };
    let rest = &text[m.start()..];
    let mut out = Vec::new();
    for (words, s) in [
        (&["CARNICERIA"][..], Section::Meat),
        (&["FRUTAS", "VERDURAS", "VERDULERIA"][..], Section::Produce),
        (&["HUEVOS"][..], Section::Egg),
        (&["FIAMBRERIA"][..], Section::Deli),
        (&["PESCADERIA"][..], Section::Fish),
    ] {
        if words.iter().any(|w| rest.contains(w)) {
            out.push(s);
        }
    }
    out
}

/// Whether the text holds only in a province other than Buenos Aires, and not in the city.
fn elsewhere(text: &str) -> bool {
    let regional = PROVINCE
        .captures_iter(text)
        .any(|c| c.get(1).is_some_and(|p| !p.as_str().starts_with("BUENOS")));
    regional && !HERE.is_match(text)
}

/// `YYYY-MM-DD` from a date written day, month and year.
fn ymd(c: &Captures<'_>) -> Option<String> {
    let d: u32 = c.get(1)?.as_str().parse().ok()?;
    let m: u32 = c.get(2)?.as_str().parse().ok()?;
    let y: u32 = c.get(3)?.as_str().parse().ok()?;
    ((1..=31).contains(&d) && (1..=12).contains(&m)).then(|| format!("{y:04}-{m:02}-{d:02}"))
}

fn leap(y: i64) -> bool {
    (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
}

fn month_days(y: i64, m: u32) -> u32 {
    match m {
        2 if leap(y) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

/// The last day a text says a discount holds: a date after "hasta" or "al", else the end of the
/// last month and year it names.
fn until_in(text: &str) -> Option<String> {
    if let Some(day) = UNTIL.captures(text).and_then(|c| ymd(&c)) {
        return Some(day);
    }
    let c = MONTH_YEAR.captures_iter(text).last()?;
    let name = c.get(1)?.as_str();
    let m = u32::try_from(MONTHS.iter().position(|x| *x == name)? + 1).ok()?;
    let y: i64 = c.get(2)?.as_str().parse().ok()?;
    Some(format!("{y:04}-{m:02}-{:02}", month_days(y, m)))
}

/// The first day a text says a discount holds, after "desde" or "del".
fn from_in(text: &str) -> Option<String> {
    FROM.captures(text).and_then(|c| ymd(&c))
}

/// The day before `YYYY-MM-DD`.
fn day_before(day: &str) -> Option<String> {
    let y: i64 = day.get(0..4)?.parse().ok()?;
    let m: u32 = day.get(5..7)?.parse().ok()?;
    let d: u32 = day.get(8..10)?.parse().ok()?;
    Some(match (m, d) {
        (1, 1) => format!("{:04}-12-31", y - 1),
        (m, 1) => format!("{y:04}-{:02}-{:02}", m - 1, month_days(y, m - 1)),
        (m, d) => format!("{y:04}-{m:02}-{:02}", d - 1),
    })
}

/// How many hours Buenos Aires runs behind UTC, all year.
const BUENOS_AIRES_BEHIND_H: u64 = 3;

/// The day it is in Buenos Aires at `now`, as `YYYY-MM-DD`.
pub fn day_of(now: Millis) -> String {
    let days = (now.0 / 1000).saturating_sub(BUENOS_AIRES_BEHIND_H * 3600) / 86_400;
    // Howard Hinnant's days-to-civil, for days since 1970-01-01.
    let z = i64::try_from(days).unwrap_or(i64::MAX / 2) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}")
}

/// The weekdays of an object with `monday` to `sunday` true or false, or "true" and "false".
fn weekdays_of(o: &Value) -> Vec<u8> {
    [
        ("sunday", 0),
        ("monday", 1),
        ("tuesday", 2),
        ("wednesday", 3),
        ("thursday", 4),
        ("friday", 5),
        ("saturday", 6),
    ]
    .into_iter()
    .filter(|(k, _)| {
        matches!(o.get(k), Some(Value::Bool(true)))
            || o.get(k).and_then(Value::as_str) == Some("true")
    })
    .map(|(_, d)| d)
    .collect()
}

/// The texts a discount is read from, folded: its title, its short conditions and its legal text.
struct Texts {
    title: String,
    short: String,
    long: String,
}

impl Texts {
    fn new(title: &str, short: &str, long: &str) -> Self {
        Self {
            title: fold(title),
            short: fold(short),
            long: fold(long),
        }
    }

    fn all(&self) -> String {
        format!("{} {} {}", self.title, self.short, self.long)
    }
}

/// The parts every chain reads the same way from its texts.
struct Read {
    cap: Option<Cap>,
    min: Option<f64>,
    stacks: bool,
    except: Vec<Section>,
}

fn read(t: &Texts, percent: f64) -> Read {
    let all = t.all();
    Read {
        cap: cap_of(&t.title, &t.short, &t.long, percent),
        min: min_of(&all),
        stacks: stacks(&all),
        except: except(&format!("{} {}", t.short, t.long)),
    }
}

/// Whether a discount still holds on `today` or later.
fn current(until: Option<&String>, today: &str) -> bool {
    until.is_none_or(|u| u.as_str() >= today)
}

/// The names of a Carrefour list of cards or banks, by id.
fn carrefour_names(body: &[u8]) -> Vec<(String, String)> {
    let Ok(v) = serde_json::from_slice::<Value>(body) else {
        return Vec::new();
    };
    let docs = v.pointer("/data/documents").and_then(Value::as_array);
    docs.into_iter()
        .flatten()
        .filter_map(|d| {
            let fields = fields_of(d);
            Some((
                field(&fields, "id")?.to_owned(),
                field(&fields, "name")?.to_owned(),
            ))
        })
        .collect()
}

/// A Carrefour record's fields, each a key and a value written as text.
fn fields_of(d: &Value) -> Vec<(&str, &str)> {
    d.get("fields")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(|f| Some((f.get("key")?.as_str()?, f.get("value")?.as_str()?)))
        .collect()
}

/// A field's value, none when Carrefour wrote "null".
fn field<'a>(fields: &[(&str, &'a str)], key: &str) -> Option<&'a str> {
    fields
        .iter()
        .find(|(k, _)| *k == key)
        .map(|(_, v)| *v)
        .filter(|v| *v != "null" && !v.is_empty())
}

/// Carrefour's discounts that hold today or later in its stores, from the answers to
/// `GetPromotions`, `GetCards` and `GetBanks`. A discount names a bank, or a card when it names
/// no bank: a bank's discount for some of its cards is the bank's.
pub fn carrefour(promotions: &[u8], cards: &[u8], banks: &[u8], today: &str) -> Vec<ChainDiscount> {
    let Ok(v) = serde_json::from_slice::<Value>(promotions) else {
        return Vec::new();
    };
    let cards = carrefour_names(cards);
    let banks = carrefour_names(banks);
    let name = |list: &[(String, String)], id: Option<&str>| {
        id.and_then(|id| {
            list.iter()
                .find(|(k, _)| k == id)
                .map(|(_, n)| canonical(n))
        })
    };
    let promos = v.pointer("/data/bankPromotions").and_then(Value::as_array);
    promos
        .into_iter()
        .flatten()
        .filter_map(|p| {
            let f = fields_of(p);
            if field(&f, "active") != Some("true") {
                return None;
            }
            let percent: f64 = field(&f, "discount_percentage")?.parse().ok()?;
            let formats: Vec<Format> = [
                ("hyper", Format::Hyper),
                ("market", Format::Market),
                ("express", Format::Express),
                ("maxi", Format::Maxi),
            ]
            .into_iter()
            .filter(|(k, _)| field(&f, k) == Some("true"))
            .map(|(_, x)| x)
            .collect();
            let payment =
                name(&banks, field(&f, "idBank")).or_else(|| name(&cards, field(&f, "idCard")))?;
            let title = field(&f, "title")?;
            let note = field(&f, "sub_title");
            let t = Texts::new(
                title,
                note.unwrap_or_default(),
                field(&f, "legal").unwrap_or_default(),
            );
            let until = field(&f, "active_to").and_then(|d| day_before(d.get(0..10)?));
            let weekdays = weekdays_of(&Value::Object(
                f.iter()
                    .map(|(k, v)| ((*k).to_owned(), Value::String((*v).to_owned())))
                    .collect(),
            ));
            if percent <= 0.0
                || formats.is_empty()
                || weekdays.is_empty()
                || elsewhere(&t.long)
                || !current(until.as_ref(), today)
            {
                return None;
            }
            let r = read(&t, percent);
            Some(ChainDiscount {
                id: format!("carrefour:{}", field(&f, "id")?),
                chain: Chain::Carrefour,
                title: title.trim().to_owned(),
                note: note.map(|n| n.trim().to_owned()),
                payments: vec![payment],
                weekdays,
                percent,
                cap: r.cap,
                min: r.min,
                from: field(&f, "active_from")
                    .and_then(|d| d.get(0..10))
                    .map(str::to_owned),
                until,
                stacks: r.stacks,
                except: r.except,
                formats: Some(formats),
            })
        })
        .collect()
}

/// Words of a name too common to tell whose terms a text is.
const COMMON: [&str; 7] = ["BANCO", "TARJETA", "CARD", "NUEVA", "PLAN", "CLUB", "DEL"];

/// Whether the terms name the promo or one of its banks: Día sometimes shows a promo with another
/// promo's terms.
fn terms_fit(terms: &str, names: &[&str]) -> bool {
    names.iter().any(|n| {
        fold(n)
            .split(|c: char| !c.is_ascii_alphanumeric())
            .filter(|w| {
                w.len() >= 3 && !w.bytes().all(|b| b.is_ascii_digit()) && !COMMON.contains(w)
            })
            .any(|w| {
                terms
                    .split(|c: char| !c.is_ascii_alphanumeric())
                    .any(|t| t == w)
            })
    })
}

/// A slug of a title, for an id.
fn slug(s: &str) -> String {
    fold(s)
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|w| !w.is_empty())
        .collect::<Vec<_>>()
        .join("-")
        .to_lowercase()
}

/// Día's discounts that hold in its stores, from its payments page's content
/// (`?__pickRuntime=extensions`). The content block holds the promos shown, and the block's props
/// an older set, read only when there is no content. Día gives no percent as data: the title's, or
/// the first in the terms. Its terms are sometimes old or another promo's, so a promo whose terms
/// name neither it nor its banks is left out.
pub fn dia(page: &[u8], today: &str) -> Vec<ChainDiscount> {
    let Ok(v) = serde_json::from_slice::<Value>(page) else {
        return Vec::new();
    };
    let block = v
        .get("extensions")
        .and_then(Value::as_object)
        .and_then(|ext| {
            ext.iter()
                .find(|(k, _)| {
                    k.rsplit('/')
                        .next()
                        .is_some_and(|last| last.contains("landing-medios-pago"))
                })
                .map(|(_, b)| b)
        });
    let Some(block) = block else {
        return Vec::new();
    };
    let cards = block
        .pointer("/content/cards")
        .or_else(|| block.pointer("/props/cards"))
        .and_then(Value::as_array);
    let mut seen: Vec<String> = Vec::new();
    cards
        .into_iter()
        .flatten()
        .filter_map(|c| {
            if c.get("active") != Some(&Value::Bool(true))
                || c.pointer("/availableOn/store") != Some(&Value::Bool(true))
            {
                return None;
            }
            let title = c.get("__editorItemTitle")?.as_str()?.trim();
            let terms = c.get("terms").and_then(Value::as_str).unwrap_or_default();
            let banks: Vec<&str> = c
                .get("associatedBanks")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter_map(|b| b.get("__editorItemTitle")?.as_str())
                .map(str::trim)
                .filter(|b| !b.is_empty())
                .collect();
            let t = Texts::new(title, "", terms);
            let percent = percent_in(&t.title, false).or_else(|| percent_in(&t.long, true))?;
            let mut names = banks.clone();
            names.push(title);
            let weekdays = c.get("daysToShow").map(weekdays_of).unwrap_or_default();
            let until = until_in(&t.long);
            if weekdays.is_empty()
                || !terms_fit(&t.long, &names)
                || elsewhere(&t.long)
                || !current(until.as_ref(), today)
            {
                return None;
            }
            let mut payments: Vec<String> = banks.iter().map(|b| canonical(b)).collect();
            if payments.is_empty() {
                payments.push(canonical(title));
            }
            payments.dedup();
            let mut id = format!("dia:{}", slug(title));
            while seen.contains(&id) {
                id.push('+');
            }
            seen.push(id.clone());
            let r = read(&t, percent);
            Some(ChainDiscount {
                id,
                chain: Chain::Dia,
                title: title.to_owned(),
                note: None,
                payments,
                weekdays,
                percent,
                cap: r.cap,
                min: r.min,
                from: from_in(&t.long),
                until,
                stacks: r.stacks,
                except: r.except,
                formats: None,
            })
        })
        .collect()
}

/// Coto's logos, by the start of the file's name, and the way to pay each stands for.
const COTO_LOGOS: [(&str, &str); 19] = [
    ("columbia", "Banco Columbia"),
    ("icbc", "ICBC"),
    ("comunidad", "Comunidad Coto"),
    ("modo", "MODO"),
    ("ciudadania", "Ciudadanía Porteña"),
    ("ciudad", "Banco Ciudad"),
    ("mercadopago", "Mercado Pago"),
    ("visa", "Visa"),
    ("credicoop", "Banco Credicoop"),
    ("jubilados", "Jubilados y pensionados"),
    ("comafi", "Comafi"),
    ("beneficios_anses", "ANSES"),
    ("naranjax", "Naranja X"),
    ("nacion", "Banco Nación"),
    ("galicia", "Banco Galicia"),
    ("macro", "Banco Macro"),
    ("supervielle", "Supervielle"),
    ("amex", "American Express"),
    ("debito", "Tarjeta de débito"),
];

/// The way to pay a Coto logo stands for. One not in [`COTO_LOGOS`] is named by its file.
fn coto_payment(logo: &str) -> String {
    let stem = logo
        .strip_prefix("logo_")
        .unwrap_or(logo)
        .split('.')
        .next()
        .unwrap_or_default();
    COTO_LOGOS
        .iter()
        .find(|(k, _)| stem.starts_with(k))
        .map_or_else(
            || canonical(stem.trim_end_matches(|c: char| c.is_ascii_digit())),
            |(_, n)| (*n).to_owned(),
        )
}

/// The weekday a Coto day's name is.
fn coto_day(name: &str) -> Option<u8> {
    match fold(name).trim() {
        "DOMINGO" => Some(0),
        "LUNES" => Some(1),
        "MARTES" => Some(2),
        "MIERCOLES" => Some(3),
        "JUEVES" => Some(4),
        "VIERNES" => Some(5),
        "SABADO" => Some(6),
        _ => None,
    }
}

static COTO_PERCENT: LazyLock<Regex> = LazyLock::new(|| pattern(r"^(\d{1,2})% DE DESCUENTO"));

/// Coto's discounts in its stores, from `getPromocionesMulticanal`. Coto has no legal text in the
/// answer, only its short conditions.
pub fn coto(body: &[u8], today: &str) -> Vec<ChainDiscount> {
    let Ok(v) = serde_json::from_slice::<Value>(body) else {
        return Vec::new();
    };
    let promos = v
        .pointer("/result/promocionesSucursalesFisicas")
        .and_then(Value::as_array);
    promos
        .into_iter()
        .flatten()
        .filter_map(|p| {
            let text = fold(p.get("textoDescuento")?.as_str()?.trim());
            let percent: f64 = COTO_PERCENT
                .captures(&text)?
                .get(1)?
                .as_str()
                .parse()
                .ok()?;
            let mut weekdays: Vec<u8> = p
                .get("dias")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter_map(|d| coto_day(d.get("descripcion")?.as_str()?))
                .collect();
            weekdays.sort_unstable();
            weekdays.dedup();
            let said = p
                .get("descripcion")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .trim();
            let terms = p
                .get("observacion")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .trim();
            let t = Texts::new(&text, &format!("{said} {terms}"), "");
            let until = until_in(&t.short);
            if percent <= 0.0 || weekdays.is_empty() || !current(until.as_ref(), today) {
                return None;
            }
            let payment = coto_payment(p.get("icono")?.as_str()?);
            let r = read(&t, percent);
            Some(ChainDiscount {
                id: format!("coto:{}", p.get("id")?.as_str()?),
                chain: Chain::Coto,
                title: format!("{percent}% con {payment}"),
                note: Some(format!("{said} {terms}").trim().to_owned()),
                payments: vec![payment],
                weekdays,
                percent,
                cap: r.cap,
                min: r.min,
                from: from_in(&t.short),
                until,
                stacks: r.stacks,
                except: r.except,
                formats: None,
            })
        })
        .collect()
}

/// The persisted query of Carrefour's payments page that answers with `operation`.
fn carrefour_query(operation: &str, hash: &str) -> String {
    const PROVIDER: &str = "valtech.carrefourar-bank-promotions@0.x";
    // The variables are base64 of {"account":"carrefourar"}.
    let extensions = format!(
        r#"{{"persistedQuery":{{"version":1,"sha256Hash":"{hash}","sender":"{PROVIDER}","provider":"{PROVIDER}"}},"variables":"eyJhY2NvdW50IjoiY2FycmVmb3VyYXIifQ=="}}"#
    );
    format!(
        "https://www.carrefour.com.ar/_v/public/graphql/v1?workspace=master&maxAge=short&appsEtag=remove&domain=store&locale=es-AR&operationName={operation}&variables=%7B%7D&extensions={}",
        crate::chains::encoded(&extensions)
    )
}

/// The chains whose discounts the server reads.
pub const CHAINS: [Chain; 3] = [Chain::Carrefour, Chain::Dia, Chain::Coto];

/// Where each of a chain's answers is, in the order its reader takes them.
pub fn urls(chain: Chain) -> Vec<String> {
    match chain {
        Chain::Carrefour => vec![
            carrefour_query(
                "GetPromotions",
                "a0d4b1a173de19eaa40b6dc09774b09b05873b4a9a4f25bc7714130ae3207526",
            ),
            carrefour_query(
                "GetCards",
                "2d8800b71220bc96a96d80a6f0ce682e9398d5bcb95db40b276a99310ca2b9b3",
            ),
            carrefour_query(
                "GetBanks",
                "ec15e6352dbd418f300080e9f8f60fc61d90731cbcd4ff9da4501d4e6d8355f1",
            ),
        ],
        Chain::Dia => vec![
            "https://diaonline.supermercadosdia.com.ar/medios-de-pago-y-promociones?__pickRuntime=extensions"
                .to_owned(),
        ],
        Chain::Coto => vec![
            "https://www.coto.com.ar/rest/model/atg/actors/cProfileActor/getPromocionesMulticanal?enviroment=ag&pushSite=CotoDigital"
                .to_owned(),
        ],
        _ => Vec::new(),
    }
}

/// A chain's discounts from its answers, fetched from [`urls`] in order.
pub fn discounts(chain: Chain, answers: &[Vec<u8>], today: &str) -> Vec<ChainDiscount> {
    match (chain, answers) {
        (Chain::Carrefour, [promotions, cards, banks]) => {
            carrefour(promotions, cards, banks, today)
        }
        (Chain::Dia, [page]) => dia(page, today),
        (Chain::Coto, [body]) => coto(body, today),
        _ => Vec::new(),
    }
}
