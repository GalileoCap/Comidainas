//! The supermarket chains' online stores, with no I/O: where to ask for a search or for one
//! product, and what their answers say (A50, docs/plan-precios.md, 6d). Six chains run VTEX and
//! answer the same search. Coto runs its own.

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::deals::{
    Deal, MI_CARREFOUR, Terms, at_each, better, carrefour_code, carrefour_words, deal,
    needs_mi_carrefour, written_deal,
};

/// A chain whose prices the server fetches, as the app names it in `CHAINS`.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Chain {
    Coto,
    Carrefour,
    Jumbo,
    Disco,
    Vea,
    Dia,
    Changomas,
}

impl Chain {
    pub fn name(self) -> &'static str {
        match self {
            Self::Coto => "coto",
            Self::Carrefour => "carrefour",
            Self::Jumbo => "jumbo",
            Self::Disco => "disco",
            Self::Vea => "vea",
            Self::Dia => "dia",
            Self::Changomas => "changomas",
        }
    }

    /// The chain the store keeps under `name`.
    pub fn named(name: &str) -> Option<Self> {
        ALL.into_iter().find(|c| c.name() == name)
    }

    /// The host of a VTEX store, or none for Coto.
    fn vtex_host(self) -> Option<&'static str> {
        match self {
            Self::Coto => None,
            Self::Carrefour => Some("www.carrefour.com.ar"),
            Self::Jumbo => Some("www.jumbo.com.ar"),
            Self::Disco => Some("www.disco.com.ar"),
            Self::Vea => Some("www.vea.com.ar"),
            Self::Dia => Some("diaonline.supermercadosdia.com.ar"),
            Self::Changomas => Some("www.masonline.com.ar"),
        }
    }
}

const ALL: [Chain; 7] = [
    Chain::Coto,
    Chain::Carrefour,
    Chain::Jumbo,
    Chain::Disco,
    Chain::Vea,
    Chain::Dia,
    Chain::Changomas,
];

/// How a product is sold: by the kilo, its price being the kilo's, or by the piece.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Unit {
    Kg,
    Un,
}

impl Unit {
    pub fn name(self) -> &'static str {
        match self {
            Self::Kg => "kg",
            Self::Un => "un",
        }
    }

    pub fn named(name: &str) -> Option<Self> {
        match name {
            "kg" => Some(Self::Kg),
            "un" => Some(Self::Un),
            _ => None,
        }
    }
}

/// A product as a chain's store shows it today.
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub unit: Unit,
    /// What one of its unit costs, with the shelf discount that needs no condition.
    pub price: f64,
    /// What one of its unit costs before any shelf discount, which a discount that does not stack
    /// with the shelf's takes its percent of. The same as `price` when the shelf has none.
    pub list: f64,
    /// The shelf promos as the store writes them, such as "2do al 70% Max 8 unidades".
    #[serde(skip_serializing_if = "Option::is_none")]
    pub promo: Option<String>,
    /// What the promos ask: a card, a quantity, and whether they add to a payment's discount (A53).
    #[serde(flatten)]
    pub terms: Terms,
}

/// The longest search, in characters.
pub const MAX_QUERY: usize = 60;
/// The longest product id, in digits.
const MAX_ID: usize = 20;
/// How many products a search answers with.
pub const SEARCH_RESULTS: usize = 20;

/// A product id the stores could have made: digits only, so it goes into an address as it is.
pub fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= MAX_ID && id.bytes().all(|b| b.is_ascii_digit())
}

/// A search's words, trimmed, if there are any and they are not too many.
pub fn query(q: &str) -> Option<&str> {
    let q = q.trim();
    (!q.is_empty() && q.chars().count() <= MAX_QUERY).then_some(q)
}

/// `s` written so it goes in an address's query as one value.
pub(crate) fn encoded(s: &str) -> String {
    s.bytes()
        .map(|b| {
            if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'.' | b'_' | b'~') {
                char::from(b).to_string()
            } else {
                format!("%{b:02X}")
            }
        })
        .collect()
}

const COTO: &str = "https://www.coto.com.ar/sitios/cdigi";
const VTEX_SEARCH: &str = "/api/catalog_system/pub/products/search";

/// Where the chain's store searches for `q`, a query that passed [`query`].
pub fn search_url(chain: Chain, q: &str) -> String {
    let q = encoded(q);
    match chain.vtex_host() {
        None => format!("{COTO}/categoria?Ntt={q}&format=json"),
        Some(host) => format!(
            "https://{host}{VTEX_SEARCH}?ft={q}&_from=0&_to={}",
            SEARCH_RESULTS - 1
        ),
    }
}

/// Where the chain's store shows the product `id`, an id that passed [`valid_id`].
pub fn product_url(chain: Chain, id: &str) -> String {
    match chain.vtex_host() {
        None => format!("{COTO}/productos/_/R-{id}-{id}-200?format=json"),
        Some(host) => format!("https://{host}{VTEX_SEARCH}?fq=productId:{id}"),
    }
}

/// The products in an answer of the chain's store, to a search or to one product. A product with
/// no price, as one the store has run out of, is left out.
pub fn products(chain: Chain, body: &[u8]) -> Vec<Product> {
    let Ok(value) = serde_json::from_slice::<Value>(body) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    if chain.vtex_host().is_none() {
        coto_products(&value, &mut out);
    } else if let Some(list) = value.as_array() {
        out.extend(list.iter().filter_map(vtex_product));
    }
    out.dedup_by(|a, b| a.id == b.id);
    out.truncate(SEARCH_RESULTS);
    out
}

/// A VTEX promo's name.
fn teaser_name(t: &Value) -> Option<&str> {
    t.get("<Name>k__BackingField")
        .or_else(|| t.get("Name"))
        .and_then(Value::as_str)
}

/// Whether a VTEX promo asks for a way to pay, as a bank's cards by their first digits. The
/// chains' discounts (A52) count those, by the chain's page of discounts.
fn asks_payment(t: &Value) -> bool {
    t.get("<Conditions>k__BackingField")
        .or_else(|| t.get("Conditions"))
        .and_then(|c| {
            c.get("<Parameters>k__BackingField")
                .or_else(|| c.get("Parameters"))
        })
        .and_then(Value::as_array)
        .is_some_and(|ps| !ps.is_empty())
}

/// A VTEX promo by quantity, read from Carrefour's code or from the words. One that asks for a way
/// to pay or holds only online is left out.
fn vtex_deal(t: &Value, price: f64) -> Option<Deal> {
    let name = teaser_name(t)?;
    if asks_payment(t) || name.to_lowercase().contains("online") {
        return None;
    }
    let (units, percent) =
        carrefour_code(name).or_else(|| written_deal(carrefour_words(name), price))?;
    deal(
        units,
        percent,
        needs_mi_carrefour(name).then_some(MI_CARREFOUR),
    )
}

/// A VTEX product: its first item, sold by its first seller. `Price` already has the shelf
/// discount, which in Carrefour may need its card ("Mi CRF … Doble Precio"). The teasers are
/// promos with conditions, such as a card or a second unit. One out of stock has a price that
/// means nothing, as $332 for a kilo of chicken, and is left out.
fn vtex_product(p: &Value) -> Option<Product> {
    let item = p.get("items")?.get(0)?;
    let offer = item.get("sellers")?.get(0)?.get("commertialOffer")?;
    offer
        .get("AvailableQuantity")?
        .as_u64()
        .filter(|q| *q > 0)?;
    let price = offer.get("Price")?.as_f64().filter(|p| *p > 0.0)?;
    let list = offer
        .get("ListPrice")
        .and_then(Value::as_f64)
        .map_or(price, |l| l.max(price));
    let listed = |key: &str| -> Vec<&Value> {
        offer
            .get(key)
            .and_then(Value::as_array)
            .map(|ts| ts.iter().collect())
            .unwrap_or_default()
    };
    let teasers = listed("Teasers");
    let highlights = listed("DiscountHighLight");
    let card = (price < list
        && highlights
            .iter()
            .filter_map(|t| teaser_name(t))
            .any(needs_mi_carrefour))
    .then(|| MI_CARREFOUR.to_owned());
    let best = teasers
        .iter()
        .fold(None, |best, t| better(best, vtex_deal(t, price)));
    let card_words = card
        .as_ref()
        .map(|c| format!("{:.0}% con {c}", (1.0 - price / list) * 100.0));
    let words: Vec<&str> = card_words
        .as_deref()
        .into_iter()
        .chain(
            highlights
                .iter()
                .chain(teasers.iter())
                .filter(|t| !asks_payment(t))
                .filter_map(|t| teaser_name(t))
                .filter(|n| !(card_words.is_some() && n.contains("-mfl-")))
                .map(carrefour_words),
        )
        .collect();
    Some(Product {
        id: p.get("productId")?.as_str()?.to_owned(),
        name: p.get("productName")?.as_str()?.trim().to_owned(),
        unit: if item.get("measurementUnit").and_then(Value::as_str) == Some("kg") {
            Unit::Kg
        } else {
            Unit::Un
        },
        price,
        list,
        promo: promo_text(words.into_iter()),
        terms: Terms {
            card,
            deal: best,
            alone: false,
        },
    })
}

/// The promos joined, each once, or none when there is none.
fn promo_text<'a>(texts: impl Iterator<Item = &'a str>) -> Option<String> {
    let mut joined: Vec<&str> = Vec::new();
    for t in texts.map(str::trim).filter(|t| !t.is_empty()) {
        if !joined.contains(&t) {
            joined.push(t);
        }
    }
    (!joined.is_empty()).then(|| joined.join(" · "))
}

/// Every Coto product in `v`: a search nests its records a few levels down, a product's page
/// holds one, and both carry the same attributes.
fn coto_products(v: &Value, out: &mut Vec<Product>) {
    match v {
        Value::Object(o) => {
            if let Some(p) = o.get("attributes").and_then(coto_product) {
                out.push(p);
                return;
            }
            for child in o.values() {
                coto_products(child, out);
            }
        }
        Value::Array(a) => {
            for child in a {
                coto_products(child, out);
            }
        }
        _ => {}
    }
}

/// The first value of a Coto attribute: each one is a list of strings.
fn attribute<'a>(a: &'a Value, key: &str) -> Option<&'a str> {
    a.get(key)?.get(0)?.as_str()
}

/// How many units a Coto discount asks to take, from "Llevando 3": one when it does not say.
fn coto_units(d: &Value) -> u32 {
    d.get("textoLlevando")
        .and_then(Value::as_str)
        .and_then(|t| t.trim().strip_prefix("Llevando"))
        .and_then(|n| n.trim().parse().ok())
        .unwrap_or(1)
}

/// A Coto product from a record's attributes. A discount written "N%Dto" of one unit needs no
/// condition, and its price is what is paid. One that asks to take more units, such as "70% 2da"
/// or "10%Dto" taking 2, is a deal, at the price per unit it writes. Coto writes that its promos
/// do not add to others. A record with no discounts, or with ones that do not read, has none.
fn coto_product(a: &Value) -> Option<Product> {
    let id = attribute(a, "product.repositoryId")?.strip_prefix("prod")?;
    let list: f64 = attribute(a, "sku.activePrice")?.parse().ok()?;
    let discounts: Vec<Value> = attribute(a, "product.dtoDescuentos")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let mut price = list;
    let mut promos = Vec::new();
    let mut sets: Vec<(u32, f64)> = Vec::new();
    let mut alone = false;
    for d in &discounts {
        let Some(text) = d
            .get("textoDescuento")
            .and_then(Value::as_str)
            .map(str::trim)
        else {
            continue;
        };
        if text.is_empty() {
            continue;
        }
        promos.push(text);
        alone |= d
            .get("comentarios")
            .and_then(Value::as_str)
            .is_some_and(|c| c.to_lowercase().contains("no acumulable"));
        let paid = d
            .get("precioDesc")
            .and_then(Value::as_str)
            .and_then(|s| s.parse::<f64>().ok());
        let units = coto_units(d);
        match paid {
            Some(paid) if units > 1 => sets.push((units, paid)),
            Some(paid) if unconditional(text) => price = price.min(paid),
            _ => {}
        }
    }
    let best = sets.into_iter().fold(None, |best, (units, each)| {
        better(
            best,
            at_each(units, each, price).and_then(|(u, p)| deal(u, p, None)),
        )
    });
    let weighed = attribute(a, "product.unidades.esPesable") == Some("1");
    Some(Product {
        id: id.to_owned(),
        name: attribute(a, "product.displayName")?.trim().to_owned(),
        unit: if weighed { Unit::Kg } else { Unit::Un },
        price: Some(price).filter(|p| *p > 0.0)?,
        list,
        promo: promo_text(promos.into_iter()),
        terms: Terms {
            card: None,
            deal: best,
            alone,
        },
    })
}

/// Whether a Coto discount is a plain percent off, "15%Dto", with no condition to meet.
fn unconditional(text: &str) -> bool {
    text.strip_suffix("Dto")
        .and_then(|t| t.trim_end().strip_suffix('%'))
        .is_some_and(|n| !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit()))
}

/// A product an app asks the price of.
#[derive(Clone, Debug, Deserialize, PartialEq, Eq)]
pub struct Wanted {
    pub chain: Chain,
    pub id: String,
}

/// The most products one `/chain/prices` asks for.
pub const MAX_WANTED: usize = 500;

#[derive(Deserialize)]
struct PricesIn {
    products: Vec<Wanted>,
}

#[derive(Deserialize)]
struct SearchIn {
    chain: Chain,
    q: String,
}

/// The products a `/chain/prices` body asks for, each with an id a store could have made.
pub fn prices_request(body: &[u8]) -> Option<Vec<Wanted>> {
    let read: PricesIn = serde_json::from_slice(body).ok()?;
    (read.products.len() <= MAX_WANTED && read.products.iter().all(|w| valid_id(&w.id)))
        .then_some(read.products)
}

/// The chain and the words a `/chain/search` body asks for, the words trimmed.
pub fn search_request(body: &[u8]) -> Option<(Chain, String)> {
    let read: SearchIn = serde_json::from_slice(body).ok()?;
    query(&read.q).map(|q| (read.chain, q.to_owned()))
}

/// A product's price as the server last fetched it, and when, in milliseconds since the epoch.
#[derive(Debug, Serialize)]
pub struct Priced {
    pub chain: Chain,
    #[serde(flatten)]
    pub product: Product,
    pub fetched: u64,
}

/// The answer to `/chain/search`.
#[derive(Debug, Serialize)]
pub struct Found {
    pub products: Vec<Product>,
}

/// The answer to `/chain/prices`: the products asked for that have a price, the rest left out.
#[derive(Debug, Serialize)]
pub struct Prices {
    pub prices: Vec<Priced>,
}
