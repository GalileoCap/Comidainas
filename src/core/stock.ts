// The counted stock (A43): the owner's last count of a food, plus what ticked items bought since,
// minus what the cookings and the snacks used, in lots that go off the days the food keeps.

import { addDays, type Day } from "./days"
import {
  dayOfKey,
  type Food,
  type IngredientId,
  ingredientId,
  type Plan,
  type StockCount,
} from "./model"
import { usesBetween } from "./uses"

/** An amount of a food, in its own unit, good to use through `until`. */
export type Lot = { readonly amount: number; readonly until: Day }

/** A lot being used up while the stock is replayed. */
type Open = { amount: number; readonly until: Day }

/** What an amount may miss zero by after sums of thirds. */
export const ROUNDING = 1e-9

/** The last day a food bought or counted on `day` is good. */
export const goodThrough = (food: Food, day: Day): Day => addDays(day, food.keepsDays - 1)

/** The key of what an item ticked on a day bought, and of the tick itself. */
export const boughtKey = (day: Day, ingredient: IngredientId): string => `${day}|${ingredient}`

/** Nothing used or bought of a food on a day. */
const NOTHING = 0

/** What ticked items bought, by food and by day. */
function purchasesByFood(plan: Plan): Map<IngredientId, Map<Day, number>> {
  const out = new Map<IngredientId, Map<Day, number>>()
  for (const [key, amount] of Object.entries(plan.purchases)) {
    const id = ingredientId(key.slice(11))
    let days = out.get(id)
    if (days === undefined) {
      days = new Map()
      out.set(id, days)
    }
    days.set(dayOfKey(key), amount)
  }
  return out
}

/**
 * Take `amount` from the lots still good on `day`, the one that goes off first first. Returns what
 * they lacked.
 */
export function draw(lots: Open[], amount: number, day: Day): number {
  let missing = amount
  for (const lot of lots.toSorted((a, b) => a.until.localeCompare(b.until))) {
    if (missing <= ROUNDING) break
    if (lot.until < day) continue
    const taken = Math.min(lot.amount, missing)
    lot.amount -= taken
    missing -= taken
  }
  return missing > ROUNDING ? missing : 0
}

/** The lots left that are good on `day`. */
const kept = (lots: readonly Open[], day: Day): Lot[] =>
  lots.filter((l) => l.amount > ROUNDING && l.until >= day).map((l) => ({ ...l }))

/** What the plan uses of each food each day from `from` through `to`, by `day|ingredient`. */
function usedByDay(plan: Plan, from: Day, to: Day): ReadonlyMap<string, number> {
  const out = new Map<string, number>()
  if (from > to) return out
  for (const u of usesBetween(plan, from, to)) {
    const key = boughtKey(u.day, u.ingredient)
    out.set(key, (out.get(key) ?? NOTHING) + u.amount)
  }
  return out
}

/** Where the replay of one food starts: the day after its count, or the day of its first purchase. */
type Start = { readonly first: Day; readonly lots: Open[] }

function startOf(
  food: Food,
  count: StockCount | undefined,
  bought: ReadonlyMap<Day, number> | undefined,
  through: Day,
): Start | null {
  if (count !== undefined && count.day <= through)
    return {
      first: addDays(count.day, 1),
      lots: [{ amount: count.amount, until: goodThrough(food, count.day) }],
    }
  if (bought === undefined) return null
  const first = [...bought.keys()].filter((d) => d <= through).toSorted()[0]
  return first === undefined ? null : { first, lots: [] }
}

/** The plan's counted foods with their ids: what lasts is not counted (A44). */
const foods = (plan: Plan): readonly (readonly [IngredientId, Food])[] =>
  Object.entries(plan.ingredients).flatMap(([k, ing]) =>
    ing.kind === "food" && ing.lasts === undefined ? [[ingredientId(k), ing] as const] : [],
  )

/**
 * The lots of each counted food at the end of `through`: its count, when it is not later, and
 * the purchases after it, minus what the plan used each day, the lot that goes off first first.
 * What a day uses beyond its lots was bought without ticking, and leaves the food at nothing.
 * A food never counted nor bought by ticking is not in the map.
 */
export function pantry(plan: Plan, through: Day): ReadonlyMap<IngredientId, readonly Lot[]> {
  const bought = purchasesByFood(plan)
  const starts: (readonly [IngredientId, Food, Start])[] = []
  for (const [id, food] of foods(plan)) {
    const s = startOf(food, plan.stock[id], bought.get(id), through)
    if (s !== null) starts.push([id, food, s])
  }
  const from = starts.map(([, , s]) => s.first).toSorted()[0]
  const used = from === undefined ? new Map<string, number>() : usedByDay(plan, from, through)
  const out = new Map<IngredientId, readonly Lot[]>()
  for (const [id, food, { first, lots }] of starts) {
    for (let d = first; d <= through; d = addDays(d, 1)) {
      const got = bought.get(id)?.get(d)
      if (got !== undefined) lots.push({ amount: got, until: goodThrough(food, d) })
      draw(lots, used.get(boughtKey(d, id)) ?? NOTHING, d)
    }
    out.set(id, kept(lots, through))
  }
  return out
}

/**
 * The lots the shopping list starts from on `today`: those at the end of yesterday, so ticking
 * today's trip leaves the list as it was. A count made today is what is left at its end: today's
 * uses go back to it, and today's purchases come off it.
 */
export function available(plan: Plan, today: Day): Map<IngredientId, Open[]> {
  const out = new Map<IngredientId, Open[]>()
  for (const [id, lots] of pantry(plan, addDays(today, -1)))
    out.set(
      id,
      lots.map((l) => ({ ...l })),
    )
  const counted = foods(plan).flatMap(([id, food]) => {
    const count = plan.stock[id]
    return count?.day === today ? [[id, food, count.amount] as const] : []
  })
  if (counted.length === 0) return out
  const used = usedByDay(plan, today, today)
  for (const [id, food, count] of counted) {
    const key = boughtKey(today, id)
    const amount = count + (used.get(key) ?? NOTHING) - (plan.purchases[key] ?? NOTHING)
    out.set(id, amount > ROUNDING ? [{ amount, until: goodThrough(food, today) }] : [])
  }
  return out
}

/** A food on the Despensa screen: what is left of it at the end of the day, in lots. */
export type PantryRow = {
  readonly id: IngredientId
  readonly food: Food
  readonly lots: readonly Lot[]
  readonly total: number
}

/**
 * What is left at the end of `today` of each counted food that has some, and of each counted
 * today even at nothing, so a count does not drop out of the list while it is typed. By name.
 */
export function pantryRows(plan: Plan, today: Day): readonly PantryRow[] {
  const lots = pantry(plan, today)
  return foods(plan)
    .flatMap(([id, food]) => {
      const mine = lots.get(id)
      if (mine === undefined) return []
      const total = mine.reduce((n, l) => n + l.amount, NOTHING)
      return total > ROUNDING || plan.stock[id]?.day === today
        ? [{ id, food, lots: mine, total }]
        : []
    })
    .toSorted((a, b) => a.food.name.localeCompare(b.food.name, "es"))
}
