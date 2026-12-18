// The chains' products the foods are bought as, and the prices the server fetches for them (A50,
// docs/plan-precios.md, 6d). A food is tied to one product per chain, and the product's price
// goes to every store of that chain, by the food's own unit.

import type { Day } from "./days"
import { Bad, bool, list, obj, oneOf, optional, positive, str } from "./decode"
import {
  CHAINS,
  type Chain,
  type Food,
  type IngredientId,
  type Plan,
  type Price,
  type ProductTie,
  storeId,
} from "./model"
import { priceKey, priceParts, productKey, productParts } from "./prices"
import { err, ok, type Result } from "./result"
import { inOwnUnit, weighsItself } from "./units"

/** How a chain's store sells a product: by the kilo, its price the kilo's, or by the piece. */
export const SOLD_BY = ["kg", "un"] as const
export type SoldBy = (typeof SOLD_BY)[number]

/** A product as a chain's store shows it. */
export type ChainItem = {
  readonly id: string
  readonly name: string
  readonly unit: SoldBy
  /** What one of its unit costs, with the shelf discount that needs no condition. */
  readonly price: number
  /**
   * What one of its unit costs before the shelf's discount. A server from before it kept list
   * prices gives none, and the list price is the shelf's.
   */
  readonly list?: number
  /** The store's promos, which have conditions: a card, a second unit. */
  readonly promo?: string
  /** The chain's card the shelf price needs (A53). */
  readonly card?: string
  /** The store's promo by quantity: `units` of the product cost `percent` less together (A53). */
  readonly deal?: { readonly units: number; readonly percent: number; readonly card?: string }
  /** The store's promos do not add to a payment's discount (A53). */
  readonly alone?: boolean
}

function chainDeal(v: unknown, at: string): NonNullable<ChainItem["deal"]> | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const units = positive(o["units"], `${at}.units`)
  const percent = positive(o["percent"], `${at}.percent`)
  const card = optional(o["card"], `${at}.card`, str)
  if (units instanceof Bad) return units
  if (percent instanceof Bad) return percent
  if (card instanceof Bad) return card
  return { units, percent, ...(card === undefined ? {} : { card }) }
}

/** A product's price as the server last fetched it, at `fetched` milliseconds since the epoch. */
export type ChainPrice = ChainItem & { readonly chain: Chain; readonly fetched: number }

/** A product the app asks the server the price of. */
export type WantedProduct = { readonly chain: Chain; readonly id: string }

function item(v: unknown, at: string): ChainItem | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const id = str(o["id"], `${at}.id`)
  const name = str(o["name"], `${at}.name`)
  const unit = oneOf(SOLD_BY)(o["unit"], `${at}.unit`)
  const price = positive(o["price"], `${at}.price`)
  const promo = optional(o["promo"], `${at}.promo`, str)
  const listed = optional(o["list"], `${at}.list`, positive)
  const card = optional(o["card"], `${at}.card`, str)
  const deal = optional(o["deal"], `${at}.deal`, chainDeal)
  const alone = optional(o["alone"], `${at}.alone`, bool)
  if (id instanceof Bad) return id
  if (name instanceof Bad) return name
  if (unit instanceof Bad) return unit
  if (price instanceof Bad) return price
  if (promo instanceof Bad) return promo
  if (listed instanceof Bad) return listed
  if (card instanceof Bad) return card
  if (deal instanceof Bad) return deal
  if (alone instanceof Bad) return alone
  return {
    id,
    name,
    unit,
    price,
    ...(listed === undefined ? {} : { list: listed }),
    ...(promo === undefined ? {} : { promo }),
    ...(card === undefined ? {} : { card }),
    ...(deal === undefined ? {} : { deal }),
    ...(alone === true ? { alone } : {}),
  }
}

function priced(v: unknown, at: string): ChainPrice | Bad {
  const read = item(v, at)
  if (read instanceof Bad) return read
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const chain = oneOf(CHAINS)(o["chain"], `${at}.chain`)
  const fetched = positive(o["fetched"], `${at}.fetched`)
  if (chain instanceof Bad) return chain
  if (fetched instanceof Bad) return fetched
  return { ...read, chain, fetched }
}

/** The products in the server's answer to a search. */
export function decodeFound(v: unknown): Result<readonly ChainItem[], "malformed"> {
  const o = obj(v, "")
  const found = o instanceof Bad ? o : list(o["products"], "products", item)
  return found instanceof Bad ? err("malformed") : ok(found)
}

/** The prices in the server's answer to a request for them. */
export function decodeChainPrices(v: unknown): Result<readonly ChainPrice[], "malformed"> {
  const o = obj(v, "")
  const prices = o instanceof Bad ? o : list(o["prices"], "prices", priced)
  return prices instanceof Bad ? err("malformed") : ok(prices)
}

/** A weight or a volume written in a product's name, as "x 500 Gr" or "1,5 L". */
const WRITTEN_SIZE = /(\d+(?:[.,]\d+)?)\s*(kgs?|kilos?|grs?|gramos|g|ml|cc|lts?|litros?|l)\b/i

/** The unit of `units.ts` each way of writing one in a name stands for. */
function writtenUnit(w: string): string {
  const u = w.toLowerCase()
  if (u.startsWith("k")) return "kg"
  if (u.startsWith("g")) return "g"
  if (u === "ml" || u === "cc") return "ml"
  return "l"
}

/**
 * How many of the food's own unit one of the product's unit holds, when that can be told: a kilo
 * in the food's unit, the weight or the volume the name writes, or for a food counted in pieces
 * the pieces the name writes, else one, to two decimals. Undefined when it cannot, and the owner says it.
 */
export function guessSize(
  food: Food,
  product: Pick<ChainItem, "name" | "unit">,
): number | undefined {
  if (product.unit === "kg") {
    const kilo = inOwnUnit(food, 1, "kg")
    return kilo === null ? undefined : rounded(kilo)
  }
  const written = WRITTEN_SIZE.exec(product.name)
  const n = written?.[1]
  const unit = written?.[2]
  const own =
    n === undefined || unit === undefined
      ? null
      : inOwnUnit(food, Number(n.replace(",", ".")), writtenUnit(unit))
  if (own !== null) return rounded(own)
  if (weighsItself(food.unit)) return undefined
  const count = WRITTEN_COUNT.exec(product.name)?.[1] ?? WRITTEN_PIECES.exec(product.name)?.[1]
  return count === undefined ? 1 : Number(count)
}

/** How many pieces a pack holds, written as "x 12" or "x12". */
const WRITTEN_COUNT =
  /\bx\s*(\d+)\b(?!\s*[.,]?\d*\s*(?:kgs?|kilos?|grs?|gramos|g|ml|cc|lts?|litros?|l)\b)/i

/** How many pieces a pack holds, written as "6 un" or "12 unidades". */
const WRITTEN_PIECES = /\b(\d+)\s*(?:u|un|uni|unid|unidades)\b/i

const HUNDREDTHS = 100

/** A size to two decimals, as the owner would write it. */
const rounded = (n: number): number => Math.round(n * HUNDREDTHS) / HUNDREDTHS

/** The stores of a chain. */
const storesOf = (plan: Plan, chain: Chain) =>
  Object.entries(plan.stores)
    .filter(([, s]) => s.chain === chain)
    .map(([k]) => storeId(k))

/**
 * A price fetched on `day`, put at each store of its chain for the food, unless the store has a
 * price put by hand on that day or later: what the owner paid is newer than the shelf.
 */
function putChainPrice(
  plan: Plan,
  ing: IngredientId,
  chain: Chain,
  price: Omit<Price, "chain">,
): Plan {
  let prices = plan.prices
  for (const store of storesOf(plan, chain)) {
    const key = priceKey(ing, store)
    const held = prices[key]
    if (held !== undefined && held.chain === undefined && held.day >= price.day) continue
    const next: Price = { ...price, chain: true }
    if (held !== undefined && JSON.stringify(held) === JSON.stringify(next)) continue
    prices = { ...prices, [key]: next }
  }
  return prices === plan.prices ? plan : { ...plan, prices }
}

const NO_PRODUCT: ProductTie = { none: true }

/**
 * A product's price by the food's unit, with its list price when the shelf took something off, and
 * what its promos ask, a deal's units as the food's amount they hold.
 */
const chainPrice = (
  p: Pick<ChainItem, "price" | "list" | "promo" | "card" | "deal" | "alone">,
  size: number,
  day: Day,
): Omit<Price, "chain"> => ({
  perUnit: p.price / size,
  day,
  ...(p.promo === undefined ? {} : { promo: p.promo }),
  ...(p.list === undefined || p.list <= p.price ? {} : { list: p.list / size }),
  ...(p.card === undefined ? {} : { card: p.card }),
  ...(p.deal === undefined
    ? {}
    : {
        deal: {
          amount: p.deal.units * size,
          percent: p.deal.percent,
          ...(p.deal.card === undefined ? {} : { card: p.deal.card }),
        },
      }),
  ...(p.alone === true ? { alone: true as const } : {}),
})

/** The food bought as the product at the chain, `size` of its unit in one, with today's price. */
export function linkProduct(
  plan: Plan,
  ing: IngredientId,
  chain: Chain,
  product: ChainItem,
  size: number,
  day: Day,
): Plan {
  const products = {
    ...plan.products,
    [productKey(ing, chain)]: { id: product.id, name: product.name, size },
  }
  return putChainPrice({ ...plan, products }, ing, chain, chainPrice(product, size, day))
}

/**
 * The food tied to no product of the chain, and its prices from the chain gone. The app does not
 * tie it again by itself (A51): the owner said that product was not it.
 */
export function unlinkProduct(plan: Plan, ing: IngredientId, chain: Chain): Plan {
  const products = { ...plan.products, [productKey(ing, chain)]: NO_PRODUCT }
  const stores = new Set<string>(storesOf(plan, chain))
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k, p]) => {
      const [i, s] = priceParts(k)
      return !(i === ing && stores.has(s) && p.chain === true)
    }),
  )
  return { ...plan, products, prices }
}

/** The products whose prices the plan needs: those of a chain it has a store of, each once. */
export function wantedProducts(plan: Plan): readonly WantedProduct[] {
  const chains = new Set(
    Object.values(plan.stores).flatMap((s) => (s.chain === undefined ? [] : [s.chain])),
  )
  const seen = new Map<string, WantedProduct>()
  for (const [k, p] of Object.entries(plan.products)) {
    const parts = productParts(k)
    if (parts === undefined || !chains.has(parts[1]) || "none" in p) continue
    seen.set(`${parts[1]}|${p.id}`, { chain: parts[1], id: p.id })
  }
  return [...seen.values()]
}

/**
 * The fetched prices put at the stores of their chains, for every food tied to their products.
 * `dayOf` is the day a moment falls on where the owner is.
 */
export function takeChainPrices(
  plan: Plan,
  prices: readonly ChainPrice[],
  dayOf: (ms: number) => Day,
): Plan {
  const byProduct = new Map(prices.map((p) => [`${p.chain}|${p.id}`, p]))
  let out = plan
  for (const [k, product] of Object.entries(plan.products)) {
    const parts = productParts(k)
    if (parts === undefined || "none" in product) continue
    const [ing, chain] = parts
    const p = byProduct.get(`${chain}|${product.id}`)
    if (p === undefined) continue
    out = putChainPrice(out, ing, chain, chainPrice(p, product.size, dayOf(p.fetched)))
  }
  return out
}
