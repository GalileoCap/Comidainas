// The list's trips: which days (A6), and on each which stores (A46), with the discounts (A49).
// docs/plan-precios.md, 6c.
//
// The fewest days come first. With discounts, buying something on another day of its window can
// cost less, and so can one trip more. The sets of days tried are the fewest, each of those with
// one of its days swapped for another, and each with one day more. In each set every item goes on
// the day of its window where it costs least after discounts, the latest on a tie. The set that
// costs least wins, each trip past the fewest at the plan's `extraTrip`, and the fewest win a tie.
import { withoutProposals } from "./batches"
import { addDays, type Day, weekday } from "./days"
import { anyDiscount } from "./discounts"
import type { Plan } from "./model"
import {
  buy,
  covers,
  type DayPick,
  fewestDays,
  freshest,
  type Shopping,
  type ShoppingItem,
  shoppingWindows,
  type Window,
} from "./shopping"
import { type CapsUsed, NO_CAPS_USED, type TripPlan, tripPlan, unitCost } from "./trip-stores"

export type Trips = Shopping & {
  /** Each trip's stores, with the caps counted from the first trip on. */
  readonly plans: ReadonlyMap<Day, TripPlan>
}

/** How many days from today a trip may be moved to or added on. */
const DAYS_TRIED = 14

/** Each trip's stores, in order of days, each with the caps the trips before it left. */
function plansOf(
  plan: Plan,
  bought: ReadonlyMap<Day, readonly ShoppingItem[]>,
): { readonly plans: ReadonlyMap<Day, TripPlan>; readonly total: number } {
  const plans = new Map<Day, TripPlan>()
  let used: CapsUsed = NO_CAPS_USED
  let total = 0
  for (const [d, items] of bought) {
    const trip = tripPlan(plan, d, items, used)
    plans.set(d, trip)
    used = trip.used
    total += trip.total
  }
  return { plans, total }
}

/** The day of its window an item costs least on, the latest on a tie. What ran out goes first. */
const cheapestDay =
  (plan: Plan): DayPick =>
  (w, on) => {
    if (w.lasting === "out" || on.length < 2) return freshest(w, on)
    return on.reduceRight<Day | undefined>(
      (best, d) =>
        best === undefined || unitCost(plan, d, w.ingredient) < unitCost(plan, best, w.ingredient)
          ? d
          : best,
      undefined,
    )
  }

/** The sets of days tried: the fewest, each with one day swapped, and each with one day more. */
function daySets(
  plan: Plan,
  ws: readonly Window[],
  fewest: readonly Day[],
  today: Day,
): readonly (readonly Day[])[] {
  const placed = ws.filter((w) => fewest.some(covers(w)))
  const open = Array.from({ length: DAYS_TRIED }, (_, i) => addDays(today, i)).filter(
    (d) => !fewest.includes(d) && !plan.noShopWeekdays.includes(weekday(d)),
  )
  const swapped = fewest.flatMap((gone) =>
    open.map((d) => [...fewest.filter((x) => x !== gone), d].toSorted()),
  )
  const covering = swapped.filter((set) => placed.every((w) => set.some(covers(w))))
  return [fewest, ...covering, ...open.map((d) => [...fewest, d].toSorted())]
}

/**
 * The trips already worked out for a plan, by today. A plan is never changed in place, so one
 * worked out stays right, and the Semana asks for each of its days without searching again.
 */
const known = new WeakMap<Plan, Map<Day, Trips>>()

/** The list's trips from `today` on, with the cookings decided so far. */
export function trips(plan: Plan, today: Day): Trips {
  const byDay = known.get(plan)
  const hit = byDay?.get(today)
  if (hit !== undefined) return hit
  const out = search(plan, today)
  if (byDay === undefined) known.set(plan, new Map([[today, out]]))
  else byDay.set(today, out)
  return out
}

function search(plan: Plan, today: Day): Trips {
  const p = withoutProposals(plan)
  const ws = shoppingWindows(p, today)
  const { days, unplaceable } = fewestDays(p, ws)
  if (!anyDiscount(p)) {
    const bought = buy(p, ws, days, freshest)
    return { trips: bought, unplaceable, plans: plansOf(p, bought).plans }
  }
  const pick = cheapestDay(p)
  let best: { cost: number; bought: ReadonlyMap<Day, readonly ShoppingItem[]> } | undefined
  let fewestTrips = 0
  for (const set of daySets(p, ws, days, today)) {
    const bought = buy(p, ws, set, pick)
    if (best === undefined) fewestTrips = bought.size
    const extra = Math.max(0, bought.size - fewestTrips)
    const cost = plansOf(p, bought).total + p.extraTrip * extra
    if (best === undefined || cost < best.cost) best = { cost, bought }
  }
  const bought = best === undefined ? buy(p, ws, days, pick) : best.bought
  return { trips: bought, unplaceable, plans: plansOf(p, bought).plans }
}

const NO_ITEMS: readonly ShoppingItem[] = []

/** What to buy on `day` for the cookings decided so far, none when it is not a trip. */
export const tripOn = (plan: Plan, day: Day, today: Day): readonly ShoppingItem[] =>
  trips(plan, today).trips.get(day) ?? NO_ITEMS

/** The stores of the trip on `day`, none when it is not a trip. */
export const tripPlanOn = (plan: Plan, day: Day, today: Day): TripPlan =>
  trips(plan, today).plans.get(day) ?? tripPlan(plan, day, NO_ITEMS)

/** What the trips from `from` through `to` cost, and how many of their things have no price. */
export function tripsCost(
  plan: Plan,
  today: Day,
  from: Day,
  to: Day,
): { readonly total: number; readonly unpriced: number } {
  let total = 0
  let unpriced = 0
  for (const [d, trip] of trips(plan, today).plans) {
    if (d < from || d > to) continue
    total += trip.total
    unpriced += trip.unpriced
  }
  return { total, unpriced }
}
