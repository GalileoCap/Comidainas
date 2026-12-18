// Which stores a day's trip goes to, and what it buys at each (A46), with the discounts of that
// day (A49). docs/plan-precios.md, 6b and 6c.
//
// A store sells what it has a price for, and the main one sells everything. Each item goes to the
// store of the day's set where it costs least after that store's best discount for it. The set is
// the one that costs least in all, each stop with its best discount up to what the cap has left,
// and each store past the first at the plan's `extraTrip`. With few stores every set is tried.
//
// A discount that stacks takes its percent of the shelf price. One that does not takes it of the
// list price, and saves only where that comes under the shelf's (A52, 6f). A stop under a
// discount's least purchase gets none of it.
import type { Day } from "./days"
import { capCount, discountsAt, type HeldDiscount, takesOff } from "./discounts"
import { type IngredientId, type Plan, type StoreId, storeId } from "./model"
import { mainStore, priceKey } from "./prices"
import type { ShoppingItem } from "./shopping"

/** The discount a stop pays with, and what it gives back. */
export type StopDiscount = {
  readonly id: string
  /** The way to pay, by the owner's name for it. */
  readonly payment: string
  readonly saves: number
}

/** What a trip buys at one store, and what that costs with the prices there are. */
export type StoreStop = {
  /** The store, or none when the plan has no stores. */
  readonly store: StoreId | undefined
  readonly items: readonly ShoppingItem[]
  /** What its priced items cost, less the discount. */
  readonly total: number
  /** How many of its items have no price. */
  readonly unpriced: number
  readonly discount?: StopDiscount
}

/** What the caps counted by week or by month have given back, by `capCount`. */
export type CapsUsed = ReadonlyMap<string, number>

/** No cap used yet. */
export const NO_CAPS_USED: CapsUsed = new Map()

export type TripPlan = {
  readonly stops: readonly StoreStop[]
  /** What the stops cost, priced items only, less their discounts. */
  readonly total: number
  readonly unpriced: number
  /** What buying everything at the main store would cost more, with the same days and no discount. */
  readonly saves: number
  /** The caps as they stand after this trip. */
  readonly used: CapsUsed
}

/** More stores than this and only sets of up to two are tried. */
const EVERY_SET_UP_TO = 8

/** What one of an item's unit costs on the shelf, and before the shelf's discount. */
type Cost = { readonly shelf: number; readonly list: number }

/** What one of an item's unit costs at a store, if the store sells it. */
type Offer = (ing: IngredientId, store: StoreId) => Cost | undefined

/** What a price says one of the unit costs. Without a list price, the list price is the shelf's. */
const costOf = (p: { readonly perUnit: number; readonly list?: number }): Cost => ({
  shelf: p.perUnit,
  list: p.list === undefined ? p.perUnit : p.list,
})

/**
 * What one of an item's unit costs at each store. The main store, with no price of it, sells it at
 * the cheapest price anywhere: it neither wins nor loses by it, and the trip's total still counts
 * it. An item with no price anywhere costs nothing, and only the main store sells it.
 */
function offers(plan: Plan, main: StoreId): Offer {
  return (ing, store) => {
    const p = plan.prices[priceKey(ing, store)]
    if (p !== undefined) return costOf(p)
    if (store !== main) return undefined
    const known = Object.keys(plan.stores)
      .map((s) => plan.prices[priceKey(ing, storeId(s))])
      .flatMap((x) => (x === undefined ? [] : [costOf(x)]))
    return known.length === 0 ? FREE : known.reduce((min, c) => (c.shelf < min.shelf ? c : min))
  }
}

const FREE: Cost = { shelf: 0, list: 0 }

/** Nothing given back. */
const NONE = 0

const PERCENT = 100

/** What a cost comes to paying with a discount: the shelf's less it, or the larger of the two. */
function paid(c: Cost, d: HeldDiscount): number {
  const off = 1 - d.percent / PERCENT
  return d.stacks ? c.shelf * off : Math.min(c.shelf, c.list * off)
}

/** What one of an item's unit costs at a store, if the store sells it, after discounts. */
type Net = (ing: IngredientId, store: StoreId) => number | undefined

/**
 * One of an item's unit at the store with the discount of the day that takes most off it, with no
 * cap and no least purchase: what chooses the store and the day of each item.
 */
function discounted(plan: Plan, day: Day, offer: Offer): Net {
  return (ing, store) => {
    const c = offer(ing, store)
    if (c === undefined) return undefined
    return discountsAt(plan, day, store)
      .filter((d) => takesOff(plan, d, ing))
      .reduce((best, d) => Math.min(best, paid(c, d)), c.shelf)
  }
}

const times = (c: Cost, n: number): Cost => ({ shelf: c.shelf * n, list: c.list * n })

/** What a cap's count has given back so far: nothing for a cap per purchase. */
const usedOf = (used: CapsUsed, count: string | null): number =>
  count === null ? NONE : (used.get(count) ?? NONE)

/**
 * The discount of the day that gives back most at a stop, up to what its cap has left, and the
 * cap's count it adds to. A discount whose least purchase the stop does not reach gives nothing.
 */
function bestDiscount(
  plan: Plan,
  day: Day,
  store: StoreId,
  costs: readonly (readonly [ShoppingItem, Cost])[],
  used: CapsUsed,
): { readonly discount: StopDiscount; readonly count: string | null } | undefined {
  const shelf = costs.reduce((sum, [, c]) => sum + c.shelf, NONE)
  let best: { readonly discount: StopDiscount; readonly count: string | null } | undefined
  for (const d of discountsAt(plan, day, store)) {
    if (d.min !== undefined && shelf < d.min) continue
    const off = costs.reduce(
      (sum, [it, c]) => (takesOff(plan, d, it.ingredient) ? sum + c.shelf - paid(c, d) : sum),
      NONE,
    )
    const count = capCount(d, day)
    const left = d.cap === undefined ? off : d.cap.pesos - usedOf(used, count)
    const saves = Math.max(NONE, Math.min(off, left))
    if (saves > NONE && (best === undefined || saves > best.discount.saves))
      best = { discount: { id: d.id, payment: d.payment, saves }, count }
  }
  return best
}

/** The cheapest store of `set` for an item, the main one first on a tie, and what it costs there. */
function cheapest(
  offer: Net,
  set: readonly StoreId[],
  item: ShoppingItem,
): readonly [StoreId, number] | undefined {
  let best: readonly [StoreId, number] | undefined
  for (const s of set) {
    const per = offer(item.ingredient, s)
    if (per === undefined) continue
    const cost = per * item.amount
    if (best === undefined || cost < best[1]) best = [s, cost]
  }
  return best
}

/** Every set of stores with the main one, or with up to two stores when there are many. */
function sets(main: StoreId, others: readonly StoreId[]): readonly (readonly StoreId[])[] {
  if (others.length > EVERY_SET_UP_TO) return [[main], ...others.map((o) => [main, o])]
  const out: StoreId[][] = []
  for (let mask = 0; mask < 1 << others.length; mask++)
    out.push([main, ...others.filter((_, i) => (mask & (1 << i)) !== 0)])
  return out
}

/** Sets without the main store, when every item has a price somewhere in them. */
function withoutMain(others: readonly StoreId[]): readonly (readonly StoreId[])[] {
  if (others.length > EVERY_SET_UP_TO) return others.map((o) => [o])
  const out: StoreId[][] = []
  for (let mask = 1; mask < 1 << others.length; mask++)
    out.push(others.filter((_, i) => (mask & (1 << i)) !== 0))
  return out
}

const pricedAnywhere = (plan: Plan, ing: IngredientId): boolean =>
  Object.keys(plan.stores).some((s) => plan.prices[priceKey(ing, storeId(s))] !== undefined)

/** The stops of a trip whose items go to the stores `at` says, and the caps after them. */
function stopsOf(
  plan: Plan,
  day: Day,
  items: readonly ShoppingItem[],
  at: (it: ShoppingItem) => StoreId,
  order: readonly StoreId[],
  offer: Offer,
  used: CapsUsed,
): { readonly stops: readonly StoreStop[]; readonly used: CapsUsed } {
  const after = new Map(used)
  const stops = order.flatMap((store): StoreStop[] => {
    const here = items.filter((it) => at(it) === store)
    if (here.length === 0) return []
    const counted = here.filter((it) => it.lasting !== "look")
    const costs = counted.map(
      (it) => [it, times(offer(it.ingredient, store) ?? FREE, it.amount)] as const,
    )
    const list = costs.reduce((sum, [, c]) => sum + c.shelf, NONE)
    const best = bestDiscount(plan, day, store, costs, after)
    const discount = best?.discount
    if (best !== undefined && best.count !== null)
      after.set(best.count, usedOf(after, best.count) + best.discount.saves)
    const unpriced = counted.filter((it) => !pricedAnywhere(plan, it.ingredient)).length
    const total = list - (discount === undefined ? NONE : discount.saves)
    return [
      { store, items: here, total, unpriced, ...(discount === undefined ? {} : { discount }) },
    ]
  })
  return { stops, used: after }
}

/** Where an item goes: the store chosen for it, else the main one. */
const storeOf =
  (at: ReadonlyMap<IngredientId, StoreId>, main: StoreId) =>
  (it: ShoppingItem): StoreId =>
    at.get(it.ingredient) ?? main

/** The stores a day's items go to, what each buys there, and what the trip uses of each cap. */
export function tripPlan(
  plan: Plan,
  day: Day,
  items: readonly ShoppingItem[],
  used: CapsUsed = NO_CAPS_USED,
): TripPlan {
  const main = mainStore(plan)
  const priced = items.filter((it) => it.lasting !== "look")
  if (main === undefined) {
    const stop = { store: undefined, items, total: 0, unpriced: priced.length }
    return { stops: [stop], total: 0, unpriced: priced.length, saves: 0, used }
  }
  const offer = offers(plan, main)
  const less = discounted(plan, day, offer)
  const others = Object.keys(plan.stores)
    .map(storeId)
    .filter((s) => s !== main)
    .toSorted()
  const order = [main, ...others]
  const wanted = new Set(items.map((it) => it.ingredient)).size
  let best: { cost: number; at: Map<IngredientId, StoreId> } | undefined
  for (const set of [...sets(main, others), ...withoutMain(others)]) {
    const at = new Map<IngredientId, StoreId>()
    for (const it of items) {
      const hit = cheapest(less, set, it)
      if (hit !== undefined) at.set(it.ingredient, hit[0])
    }
    if (at.size < wanted) continue
    const { stops } = stopsOf(plan, day, items, storeOf(at, main), order, offer, used)
    const cost = stops.reduce((sum, s) => sum + s.total, plan.extraTrip * (set.length - 1))
    if (best === undefined || cost < best.cost) best = { cost, at }
  }
  const at = best === undefined ? new Map<IngredientId, StoreId>() : best.at
  const trip = stopsOf(plan, day, items, storeOf(at, main), order, offer, used)
  const total = trip.stops.reduce((sum, s) => sum + s.total, NONE)
  const atMain = priced.reduce(
    (sum, it) => sum + (offer(it.ingredient, main) ?? FREE).shelf * it.amount,
    NONE,
  )
  return {
    stops: trip.stops,
    total,
    unpriced: trip.stops.reduce((sum, s) => sum + s.unpriced, 0),
    saves: Math.max(NONE, atMain - total),
    used: trip.used,
  }
}

/**
 * What one of a food's unit costs on `day` at the store where it costs least, after that store's
 * best discount for it: what decides which day of its window it is bought on.
 */
export function unitCost(plan: Plan, day: Day, ing: IngredientId): number {
  const main = mainStore(plan)
  if (main === undefined) return FREE.shelf
  const less = discounted(plan, day, offers(plan, main))
  return Object.keys(plan.stores)
    .map((s) => less(ing, storeId(s)))
    .reduce<number>((min, x) => (x === undefined || x >= min ? min : x), Number.POSITIVE_INFINITY)
}
