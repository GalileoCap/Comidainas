// The file decoder's part for the ways to pay and the discounts (A49), and the chains' discounts
// the server reads (A52). A file written before them has none.
import {
  Bad,
  bool,
  day,
  list,
  obj,
  oneOf,
  optional,
  positive,
  record,
  str,
  weekdayOf,
} from "./decode"
import {
  CAP_PERIODS,
  CHAINS,
  type ChainDiscount,
  DISCOUNT_GROUPS,
  type Discount,
  type DiscountGroup,
  NO_CHAIN_DISCOUNTS,
  NO_DISCOUNTS,
  NO_DISCOUNTS_OFF,
  NO_PAYMENTS,
  type Payment,
  type Plan,
  paymentId,
  STORE_FORMATS,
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

function chainDiscount(v: unknown, at: string): ChainDiscount | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const chain = oneOf(CHAINS)(o["chain"], `${at}.chain`)
  const title = str(o["title"], `${at}.title`)
  const note = optional(o["note"], `${at}.note`, str)
  const payments = list(o["payments"], `${at}.payments`, str)
  const weekdays = list(o["weekdays"], `${at}.weekdays`, weekdayOf)
  const percent = positive(o["percent"], `${at}.percent`)
  const c = optional(o["cap"], `${at}.cap`, cap)
  const min = optional(o["min"], `${at}.min`, positive)
  const from = optional(o["from"], `${at}.from`, day)
  const until = optional(o["until"], `${at}.until`, day)
  const stacks = bool(o["stacks"], `${at}.stacks`)
  const except = optional(o["except"], `${at}.except`, (x, a) => list(x, a, oneOf(GROUPS)))
  const formats = optional(o["formats"], `${at}.formats`, (x, a) =>
    list(x, a, oneOf(STORE_FORMATS)),
  )
  if (chain instanceof Bad) return chain
  if (title instanceof Bad) return title
  if (note instanceof Bad) return note
  if (payments instanceof Bad) return payments
  if (weekdays instanceof Bad) return weekdays
  if (percent instanceof Bad) return percent
  if (percent > FULL) return new Bad(`${at}.percent`)
  if (c instanceof Bad) return c
  if (min instanceof Bad) return min
  if (from instanceof Bad) return from
  if (until instanceof Bad) return until
  if (stacks instanceof Bad) return stacks
  if (except instanceof Bad) return except
  if (formats instanceof Bad) return formats
  return {
    chain,
    title,
    ...(note === undefined ? {} : { note }),
    payments,
    weekdays,
    percent,
    ...(c === undefined ? {} : { cap: c }),
    ...(min === undefined ? {} : { min }),
    ...(from === undefined ? {} : { from }),
    ...(until === undefined ? {} : { until }),
    stacks,
    except: except === undefined ? NO_GROUPS : except,
    ...(formats === undefined ? {} : { formats }),
  }
}

/** What a discount that leaves out no food says it leaves out. */
const NO_GROUPS: readonly DiscountGroup[] = []

export const chainDiscountsOf = (v: unknown): Plan["chainDiscounts"] | Bad =>
  v === undefined ? NO_CHAIN_DISCOUNTS : record(v, "chainDiscounts", chainDiscount)

function off(v: unknown, at: string): true | Bad {
  return v === true ? true : new Bad(at)
}

export const discountsOffOf = (v: unknown): Plan["discountsOff"] | Bad =>
  v === undefined ? NO_DISCOUNTS_OFF : record(v, "discountsOff", off)

function answered(v: unknown, at: string): readonly [string, ChainDiscount] | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const id = str(o["id"], `${at}.id`)
  const d = chainDiscount(v, at)
  if (id instanceof Bad) return id
  return d instanceof Bad ? d : [id, d]
}

/**
 * The discounts in the server's answer to `/chain/discounts`, by id. One the app cannot read, as
 * one that leaves out a section the app has no group for, leaves all of the answer unread.
 */
export function decodeChainDiscounts(v: unknown): Plan["chainDiscounts"] | Bad {
  const o = obj(v, "")
  const read = o instanceof Bad ? o : list(o["discounts"], "discounts", answered)
  return read instanceof Bad ? read : Object.fromEntries(read)
}
