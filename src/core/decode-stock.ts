// The file decoder's part for the stock: what ticked items bought and the owner's counts (A43),
// and what the owner said of what lasts (A44). A file written before them has none.

import { parseDay } from "./days"
import { amountOf, Bad, day, obj, record } from "./decode"
import {
  type LastingMark,
  NO_LASTING,
  NO_PURCHASES,
  NO_STOCK,
  type Plan,
  type StockCount,
} from "./model"

/** A purchase's key: the day ticked and the ingredient. */
const PURCHASE_KEY = /^\d{4}-\d{2}-\d{2}\|.+$/

export function purchasesOf(v: unknown): Plan["purchases"] | Bad {
  if (v === undefined) return NO_PURCHASES
  const r = record(v, "purchases", amountOf)
  if (r instanceof Bad) return r
  const wrong = Object.keys(r).find((k) => !PURCHASE_KEY.test(k) || !parseDay(k.slice(0, 10)).ok)
  return wrong === undefined ? r : new Bad(`purchases.${wrong}`)
}

function stockCount(v: unknown, at: string): StockCount | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const d = day(o["day"], `${at}.day`)
  const amount = amountOf(o["amount"], `${at}.amount`)
  if (d instanceof Bad) return d
  if (amount instanceof Bad) return amount
  return { day: d, amount }
}

export const stockOf = (v: unknown): Plan["stock"] | Bad =>
  v === undefined ? NO_STOCK : record(v, "stock", stockCount)

function lastingMark(v: unknown, at: string): LastingMark | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const d = day(o["day"], `${at}.day`)
  if (d instanceof Bad) return d
  const said = o["said"]
  return said === "out" || said === "still" ? { said, day: d } : new Bad(`${at}.said`)
}

export const lastingOf = (v: unknown): Plan["lasting"] | Bad =>
  v === undefined ? NO_LASTING : record(v, "lasting", lastingMark)
