//! The shelf promos a chain's store writes on a product, read as what they take off (A53,
//! docs/plan-precios.md, 6g). A promo by quantity is a set of units and the percent off all of the
//! set: "2do al 70%" is 2 units at 35 % off, "3x2" is 3 at a third off, "2x$2400" is 2 at that
//! price. A promo may need the chain's card, and may say it does not add to a payment's discount.

use serde::{Deserialize, Serialize};

/// The name the app gives Carrefour's card, which its store writes "Mi Crf".
pub const MI_CARREFOUR: &str = "Mi Carrefour";

/// A promo by quantity: `units` of the product together cost `percent` less than the shelf price.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Deal {
    pub units: u32,
    pub percent: f64,
    /// The chain's card it needs, by the name the app gives it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub card: Option<String>,
}

/// What a product's promos ask of the buyer.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Terms {
    /// The chain's card the shelf price needs, when it is under the list price only with one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub card: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deal: Option<Deal>,
    /// The shelf's promos do not add to a payment's discount: the larger of the two counts.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub alone: bool,
}

const HUNDRED: f64 = 100.0;

/// The leading whole number of `s`, and what follows it.
fn leading(s: &str) -> Option<(u32, &str)> {
    let end = s.find(|c: char| !c.is_ascii_digit()).unwrap_or(s.len());
    Some((s[..end].parse().ok()?, &s[end..]))
}

/// An amount of pesos as a store writes it: "$2400", "$1.899" or "$1899,50".
fn pesos(s: &str) -> Option<f64> {
    let s = s.trim_start().strip_prefix('$')?.trim_start();
    let end = s
        .find(|c: char| !(c.is_ascii_digit() || c == '.' || c == ','))
        .unwrap_or(s.len());
    let written = s[..end].trim_end_matches(['.', ',']);
    let plain = if written.contains(',') {
        written.replace('.', "").replace(',', ".")
    } else if written
        .rsplit_once('.')
        .is_some_and(|(_, tail)| tail.len() == 3)
    {
        written.replace('.', "")
    } else {
        written.to_owned()
    };
    plain.parse().ok().filter(|n: &f64| *n > 0.0)
}

/// A deal of `units` whose set comes to `each` pesos a unit, against a shelf price of `price`.
pub fn at_each(units: u32, each: f64, price: f64) -> Option<(u32, f64)> {
    Some((units, (1.0 - each / price) * HUNDRED))
}

/// A promo by quantity as a store writes it in words, with the percent off the set against a shelf
/// price of `price`: "2do al 70%", "3x2", "2x$2400", "Llevando 2 a $1899 c/u".
pub fn written_deal(text: &str, price: f64) -> Option<(u32, f64)> {
    let t = text.trim().to_lowercase();
    if let Some(rest) = t.strip_prefix("llevando ") {
        let (units, rest) = leading(rest)?;
        return at_each(units, pesos(rest.trim_start().strip_prefix('a')?)?, price);
    }
    let (units, rest) = leading(&t)?;
    if let Some(rest) = rest
        .strip_prefix("do al ")
        .or_else(|| rest.strip_prefix("da al "))
    {
        let (off, rest) = leading(rest)?;
        rest.starts_with('%')
            .then(|| (units, f64::from(off) / f64::from(units)))
    } else if let Some(rest) = rest.strip_prefix('x') {
        if let Some(total) = pesos(rest) {
            return at_each(units, total / f64::from(units), price);
        }
        let (paid, rest) = leading(rest)?;
        (rest.is_empty() || rest.starts_with(' ')).then(|| {
            (
                units,
                f64::from(units - paid.min(units)) / f64::from(units) * HUNDRED,
            )
        })
    } else {
        None
    }
}

/// Carrefour's code for a promo by quantity, "…-Reg-2-70-…": 2 units, the last at 70 % off.
pub fn carrefour_code(name: &str) -> Option<(u32, f64)> {
    let (_, rest) = name.split_once("-Reg-")?;
    let mut parts = rest.split('-');
    let units: u32 = parts.next()?.parse().ok()?;
    let last: u32 = parts.next()?.parse().ok()?;
    (units > 0).then(|| (units, f64::from(last) / f64::from(units)))
}

/// A Carrefour promo's name without its codes: "PROMO-2do al 70% Max 8 unidades-Reg-2-70-…" is
/// "2do al 70% Max 8 unidades".
pub fn carrefour_words(name: &str) -> &str {
    let words = name.trim().strip_prefix("PROMO-").unwrap_or(name.trim());
    let end = ["-Reg-", "-mfl-"]
        .iter()
        .filter_map(|code| words.find(code))
        .min()
        .unwrap_or(words.len());
    words[..end].trim()
}

/// Whether a promo needs Carrefour's card: its name writes "Mi Crf".
pub fn needs_mi_carrefour(name: &str) -> bool {
    name.to_lowercase().contains("mi crf")
}

/// A promo by quantity that takes something off, of more than one unit.
pub fn deal(units: u32, percent: f64, card: Option<&str>) -> Option<Deal> {
    (units > 1 && percent > 0.0 && percent < HUNDRED).then(|| Deal {
        units,
        percent,
        card: card.map(str::to_owned),
    })
}

/// The deal of the two that takes more off.
pub fn better(a: Option<Deal>, b: Option<Deal>) -> Option<Deal> {
    match (a, b) {
        (Some(a), Some(b)) => Some(if b.percent > a.percent { b } else { a }),
        (a, b) => a.or(b),
    }
}
