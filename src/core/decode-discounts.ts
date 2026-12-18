// The file decoder's part for the ways to pay and the discounts (A49). A file written before them
// has none.
import { Bad, day, list, obj, oneOf, optional, positive, record, str, weekdayOf } from "./decode"
import {
  CAP_PERIODS,
  CHAINS,
  DISCOUNT_GROUPS,
  type Discount,
  type DiscountGroup,
  NO_DISCOUNTS,
  NO_PAYMENTS,
  type Payment,
  type Plan,
  paymentId,
  storeId,
} from "./model"

function payment(v: unknown, at: string): Payment | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  return name instanceof Bad ? name : { name }
}

export const paymentsOf = (v: unknown): Plan["payments"] | Bad =>
  v === undefined ? NO_PAYMENTS : record(v, "payments", payment)

const GROUPS = Object.keys(DISCOUNT_GROUPS) as readonly DiscountGroup[]

function where(v: unknown, at: string): Discount["where"] | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  if (typeof o["store"] === "string") return { store: storeId(o["store"]) }
  const chain = oneOf(CHAINS)(o["chain"], `${at}.chain`)
  return chain instanceof Bad ? chain : { chain }
}

function cap(v: unknown, at: string): NonNullable<Discount["cap"]> | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const pesos = positive(o["pesos"], `${at}.pesos`)
  const per = oneOf(CAP_PERIODS)(o["per"], `${at}.per`)
  if (pesos instanceof Bad) return pesos
  if (per instanceof Bad) return per
  return { pesos, per }
}

function discount(v: unknown, at: string): Discount | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const w = where(o["where"], `${at}.where`)
  const weekdays = list(o["weekdays"], `${at}.weekdays`, weekdayOf)
  const pay = str(o["payment"], `${at}.payment`)
  const percent = positive(o["percent"], `${at}.percent`)
  const c = optional(o["cap"], `${at}.cap`, cap)
  const until = optional(o["until"], `${at}.until`, day)
  const only = optional(o["only"], `${at}.only`, oneOf(GROUPS))
  if (w instanceof Bad) return w
  if (weekdays instanceof Bad) return weekdays
  if (pay instanceof Bad) return pay
  if (percent instanceof Bad) return percent
  if (percent > FULL) return new Bad(`${at}.percent`)
  if (c instanceof Bad) return c
  if (until instanceof Bad) return until
  if (only instanceof Bad) return only
  return {
    where: w,
    weekdays,
    payment: paymentId(pay),
    percent,
    ...(c === undefined ? {} : { cap: c }),
    ...(until === undefined ? {} : { until }),
    ...(only === undefined ? {} : { only }),
  }
}

/** A discount takes at most all of the price. */
const FULL = 100

export const discountsOf = (v: unknown): Plan["discounts"] | Bad =>
  v === undefined ? NO_DISCOUNTS : record(v, "discounts", discount)
