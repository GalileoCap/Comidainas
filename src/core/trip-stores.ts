// Which stores a day's trip goes to, and what it buys at each (A46, docs/plan-precios.md, 6b).
//
// A store sells what it has a price for, and the main one sells everything. Each item goes to the
// cheapest store of the day's set, and the set is the one that costs least, counting each store
// past the first at the plan's `extraTrip`. With few stores every set is tried.
import { withoutProposals } from "./batches"
import type { Day } from "./days"
import { type IngredientId, type Plan, type StoreId, storeId } from "./model"
import { mainStore, priceKey } from "./prices"
import { type ShoppingItem, shopping } from "./shopping"

/** What a trip buys at one store, and what that costs with the prices there are. */
export type StoreStop = {
  /** The store, or none when the plan has no stores. */
  readonly store: StoreId | undefined
  readonly items: readonly ShoppingItem[]
  readonly total: number
  /** How many of its items have no price. */
  readonly unpriced: number
}

export type TripPlan = {
  readonly stops: readonly StoreStop[]
  /** What the stops cost, priced items only. */
  readonly total: number
  readonly unpriced: number
  /** What buying everything at the main store would cost more, with the same days. */
  readonly saves: number
}

/** More stores than this and only sets of up to two are tried. */
const EVERY_SET_UP_TO = 8

/** What one of an item's unit costs at a store, if the store sells it. */
type Offer = (ing: IngredientId, store: StoreId) => number | undefined

/**
 * What one of an item's unit costs at each store. The main store, with no price of it, sells it at
 * the cheapest price anywhere: it neither wins nor loses by it, and the trip's total still counts
 * it. An item with no price anywhere costs nothing, and only the main store sells it.
 */
function offers(plan: Plan, main: StoreId): Offer {
  return (ing, store) => {
    const p = plan.prices[priceKey(ing, store)]
    if (p !== undefined) return p.perUnit
    if (store !== main) return undefined
    const known = Object.keys(plan.stores)
      .map((s) => plan.prices[priceKey(ing, storeId(s))])
      .flatMap((x) => (x === undefined ? [] : [x.perUnit]))
    return known.length === 0 ? FREE : Math.min(...known)
  }
}

const FREE = 0

/** The cheapest store of `set` for an item, the main one first on a tie, and what it costs there. */
function cheapest(
  offer: Offer,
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

/** The stores a day's items go to, and what each buys there. */
export function tripPlan(plan: Plan, items: readonly ShoppingItem[]): TripPlan {
  const main = mainStore(plan)
  const priced = items.filter((it) => it.lasting !== "look")
  if (main === undefined) {
    const stop = { store: undefined, items, total: 0, unpriced: priced.length }
    return { stops: [stop], total: 0, unpriced: priced.length, saves: 0 }
  }
  const offer = offers(plan, main)
  const others = Object.keys(plan.stores)
    .map(storeId)
    .filter((s) => s !== main)
    .toSorted()
  let best: { cost: number; at: Map<IngredientId, StoreId> } | undefined
  for (const set of [...sets(main, others), ...withoutMain(others)]) {
    const at = new Map<IngredientId, StoreId>()
    let cost = plan.extraTrip * (set.length - 1)
    let sold = true
    for (const it of items) {
      const hit = cheapest(offer, set, it)
      if (hit === undefined) {
        sold = false
        break
      }
      at.set(it.ingredient, hit[0])
      if (it.lasting !== "look") cost += hit[1]
    }
    if (sold && (best === undefined || cost < best.cost)) best = { cost, at }
  }
  const at = best === undefined ? new Map<IngredientId, StoreId>() : best.at
  const order = [main, ...others]
  const stops = order.flatMap((store): StoreStop[] => {
    const here = items.filter((it) => (at.get(it.ingredient) ?? main) === store)
    if (here.length === 0) return []
    const counted = here.filter((it) => it.lasting !== "look")
    const total = counted.reduce(
      (sum, it) => sum + (offer(it.ingredient, store) ?? FREE) * it.amount,
      0,
    )
    const unpriced = counted.filter((it) => !pricedAnywhere(plan, it.ingredient))
    return [{ store, items: here, total, unpriced: unpriced.length }]
  })
  const total = stops.reduce((sum, s) => sum + s.total, 0)
  const atMain = priced.reduce(
    (sum, it) => sum + (offer(it.ingredient, main) ?? FREE) * it.amount,
    0,
  )
  return {
    stops,
    total,
    unpriced: stops.reduce((sum, s) => sum + s.unpriced, 0),
    saves: Math.max(0, atMain - total),
  }
}

const pricedAnywhere = (plan: Plan, ing: IngredientId): boolean =>
  Object.keys(plan.stores).some((s) => plan.prices[priceKey(ing, storeId(s))] !== undefined)

/** What the trips from `from` through `to` cost, and how many of their things have no price. */
export function tripsCost(
  plan: Plan,
  today: Day,
  from: Day,
  to: Day,
): { readonly total: number; readonly unpriced: number } {
  let total = 0
  let unpriced = 0
  for (const [d, items] of shopping(withoutProposals(plan), today).trips) {
    if (d < from || d > to) continue
    const trip = tripPlan(plan, items)
    total += trip.total
    unpriced += trip.unpriced
  }
  return { total, unpriced }
}
