// The file decoder's part for the stores and the prices (A46). A file written before them has none.
import { amountOf, Bad, day, obj, oneOf, optional, positive, record, str } from "./decode"
import {
  CHAINS,
  EXTRA_TRIP,
  NO_PRICES,
  NO_STORES,
  type Plan,
  type Price,
  type Store,
} from "./model"

function store(v: unknown, at: string): Store | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  const chain = optional(o["chain"], `${at}.chain`, oneOf(CHAINS))
  if (name instanceof Bad) return name
  if (chain instanceof Bad) return chain
  if (o["main"] !== undefined && o["main"] !== true) return new Bad(`${at}.main`)
  return {
    name,
    ...(chain === undefined ? {} : { chain }),
    ...(o["main"] === true ? { main: true as const } : {}),
  }
}

export const storesOf = (v: unknown): Plan["stores"] | Bad =>
  v === undefined ? NO_STORES : record(v, "stores", store)

function price(v: unknown, at: string): Price | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const perUnit = positive(o["perUnit"], `${at}.perUnit`)
  const d = day(o["day"], `${at}.day`)
  if (perUnit instanceof Bad) return perUnit
  if (d instanceof Bad) return d
  return { perUnit, day: d }
}

export const pricesOf = (v: unknown): Plan["prices"] | Bad =>
  v === undefined ? NO_PRICES : record(v, "prices", price)

export const extraTripOf = (v: unknown): number | Bad =>
  v === undefined ? EXTRA_TRIP : amountOf(v, "extraTrip")
