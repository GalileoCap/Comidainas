// The file decoder's part for the stores, the prices (A46) and the chains' products (A50). A file
// written before them has none.
import { amountOf, Bad, day, obj, oneOf, optional, positive, record, str } from "./decode"
import {
  CHAINS,
  EXTRA_TRIP,
  NO_PRICES,
  NO_PRODUCTS,
  NO_STORES,
  type Plan,
  type Price,
  type PriceDeal,
  type ProductTie,
  STORE_FORMATS,
  type Store,
} from "./model"

function store(v: unknown, at: string): Store | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  const chain = optional(o["chain"], `${at}.chain`, oneOf(CHAINS))
  const format = optional(o["format"], `${at}.format`, oneOf(STORE_FORMATS))
  if (name instanceof Bad) return name
  if (chain instanceof Bad) return chain
  if (format instanceof Bad) return format
  if (o["main"] !== undefined && o["main"] !== true) return new Bad(`${at}.main`)
  return {
    name,
    ...(chain === undefined ? {} : { chain }),
    ...(o["main"] === true ? { main: true as const } : {}),
    ...(format === undefined ? {} : { format }),
  }
}

export const storesOf = (v: unknown): Plan["stores"] | Bad =>
  v === undefined ? NO_STORES : record(v, "stores", store)

function deal(v: unknown, at: string): PriceDeal | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const amount = positive(o["amount"], `${at}.amount`)
  const percent = positive(o["percent"], `${at}.percent`)
  const card = optional(o["card"], `${at}.card`, str)
  if (amount instanceof Bad) return amount
  if (percent instanceof Bad) return percent
  if (card instanceof Bad) return card
  return { amount, percent, ...(card === undefined ? {} : { card }) }
}

function price(v: unknown, at: string): Price | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const perUnit = positive(o["perUnit"], `${at}.perUnit`)
  const d = day(o["day"], `${at}.day`)
  const promo = optional(o["promo"], `${at}.promo`, str)
  const listed = optional(o["list"], `${at}.list`, positive)
  const card = optional(o["card"], `${at}.card`, str)
  const promoDeal = optional(o["deal"], `${at}.deal`, deal)
  if (perUnit instanceof Bad) return perUnit
  if (listed instanceof Bad) return listed
  if (d instanceof Bad) return d
  if (promo instanceof Bad) return promo
  if (card instanceof Bad) return card
  if (promoDeal instanceof Bad) return promoDeal
  if (o["chain"] !== undefined && o["chain"] !== true) return new Bad(`${at}.chain`)
  if (o["alone"] !== undefined && o["alone"] !== true) return new Bad(`${at}.alone`)
  return {
    perUnit,
    day: d,
    ...(o["chain"] === true ? { chain: true as const } : {}),
    ...(promo === undefined ? {} : { promo }),
    ...(listed === undefined ? {} : { list: listed }),
    ...(card === undefined ? {} : { card }),
    ...(promoDeal === undefined ? {} : { deal: promoDeal }),
    ...(o["alone"] === true ? { alone: true as const } : {}),
  }
}

export const pricesOf = (v: unknown): Plan["prices"] | Bad =>
  v === undefined ? NO_PRICES : record(v, "prices", price)

function product(v: unknown, at: string): ProductTie | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  if (o["none"] !== undefined) return o["none"] === true ? NONE : new Bad(`${at}.none`)
  const id = str(o["id"], `${at}.id`)
  const name = str(o["name"], `${at}.name`)
  const size = positive(o["size"], `${at}.size`)
  if (id instanceof Bad) return id
  if (name instanceof Bad) return name
  if (size instanceof Bad) return size
  return { id, name, size }
}

const NONE: ProductTie = { none: true }

export const productsOf = (v: unknown): Plan["products"] | Bad =>
  v === undefined ? NO_PRODUCTS : record(v, "products", product)

export const extraTripOf = (v: unknown): number | Bad =>
  v === undefined ? EXTRA_TRIP : amountOf(v, "extraTrip")
