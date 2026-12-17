// The fewest trips to the shop that buy every ingredient fresh enough (A6), less the stock (A43).

import { withoutProposals } from "./batches"
import { addDays, type Day, weekday } from "./days"
import type { CookingId, IngredientId, Plan } from "./model"
import { available, boughtKey, draw, goodThrough, ROUNDING } from "./stock"
import { packOf, weighsItself } from "./units"
import { cookingUses, snackUses } from "./uses"

/** One ingredient for one cooking, or for a day between meals (null): bought from `from` to `to`. */
type Window = {
  readonly ingredient: IngredientId
  /** What the stock lacks for it. */
  readonly amount: number
  /** What the stock has for it. */
  readonly have: number
  readonly from: Day
  readonly to: Day
  readonly cooking: CookingId | null
}

export type ShoppingItem = {
  readonly ingredient: IngredientId
  readonly amount: number
  /** What is already there for what it is bought for: stock, or left over from an earlier trip (A43). */
  readonly have: number
  /** The cookings it is bought for. */
  readonly for: readonly CookingId[]
  /** Bought for eating between meals too (A38). */
  readonly snacks: boolean
}

export type Shopping = {
  /** Each trip's day with what to buy on it. */
  readonly trips: ReadonlyMap<Day, readonly ShoppingItem[]>
  /** Windows with no day the owner can go shopping in. */
  readonly unplaceable: readonly {
    readonly ingredient: IngredientId
    readonly cooking: CookingId | null
  }[]
}

/** How far ahead of today the list buys what is eaten between meals. */
const SNACK_DAYS = 14

/**
 * What the cookings from today on and the snacks of the next days use, each bought fresh enough
 * by the day it is used (A38), less what the stock has good on that day (A43), the earliest use
 * first. A use the stock covers needs no window.
 */
function windows(plan: Plan, today: Day): readonly Window[] {
  const stock = available(plan, today)
  const uses = [
    ...cookingUses(plan).filter((u) => u.day >= today),
    ...snackUses(plan, today, SNACK_DAYS),
  ].toSorted((a, b) => a.day.localeCompare(b.day))
  return uses.flatMap((u) => {
    const ing = plan.ingredients[u.ingredient]
    if (ing?.kind !== "food") return []
    const lots = stock.get(u.ingredient)
    const amount = lots === undefined ? u.amount : draw(lots, u.amount, u.day)
    if (amount <= ROUNDING) return []
    const earliest = addDays(u.day, 1 - ing.keepsDays)
    return [
      {
        ingredient: u.ingredient,
        amount,
        have: u.amount - amount,
        from: earliest < today ? today : earliest,
        to: u.day,
        cooking: u.cooking,
      },
    ]
  })
}

/**
 * Greedy interval cover: take the window that closes first, go on the last day in it the owner
 * can shop, and let that trip cover every window it falls in. Each item goes on the last trip
 * that covers it, so it is as fresh as it can be. Cookings whose purchase day is past are left out.
 */
export function shopping(plan: Plan, today: Day): Shopping {
  const ws = [...windows(plan, today)].toSorted((a, b) => a.to.localeCompare(b.to))
  const trips: Day[] = []
  const unplaceable: { ingredient: IngredientId; cooking: CookingId | null }[] = []
  for (const w of ws) {
    if (trips.some((t) => w.from <= t && t <= w.to)) continue
    let d = w.to
    while (d >= w.from && plan.noShopWeekdays.includes(weekday(d))) d = addDays(d, -1)
    if (d < w.from) unplaceable.push({ ingredient: w.ingredient, cooking: w.cooking })
    else trips.push(d)
  }
  const days = trips.toSorted()
  // Each window goes on the last trip that covers it, so it is as fresh as it can be.
  const onTrip = (t: Day) => (w: Window) => days.findLast((d) => w.from <= d && d <= w.to) === t
  const leftovers = new Map<IngredientId, { amount: number; until: Day }[]>()
  const out = new Map<Day, readonly ShoppingItem[]>()
  for (const t of days) {
    const items = new Map<IngredientId, Item>()
    for (const w of ws.filter(onTrip(t))) {
      const item = items.get(w.ingredient) ?? emptyItem()
      const lots = leftovers.get(w.ingredient)
      const missing = lots === undefined ? w.amount : draw(lots, w.amount, w.to)
      item.amount += missing
      item.have += w.have + w.amount - missing
      if (w.cooking === null) item.snacks = true
      else item.for.push(w.cooking)
      items.set(w.ingredient, item)
    }
    const bought = [...items].flatMap(([ingredient, it]) => {
      if (it.amount <= ROUNDING) return []
      const amount = asBought(plan, ingredient, it.amount)
      keepLeftover(plan, leftovers, ingredient, amount - it.amount, t)
      return [{ ingredient, amount, have: it.have, for: it.for, snacks: it.snacks }]
    })
    if (bought.length > 0) out.set(t, bought)
  }
  return { trips: out, unplaceable }
}

/** What rounding up to whole units of what a food is sold in leaves, for the trips after `day`. */
function keepLeftover(
  plan: Plan,
  leftovers: Map<IngredientId, { amount: number; until: Day }[]>,
  id: IngredientId,
  amount: number,
  day: Day,
): void {
  const food = plan.ingredients[id]
  if (food?.kind !== "food" || amount <= ROUNDING) return
  const lots = leftovers.get(id)
  const lot = { amount, until: goodThrough(food, day) }
  if (lots === undefined) leftovers.set(id, [lot])
  else lots.push(lot)
}

/** An ingredient on a trip while its windows are summed. */
type Item = { amount: number; have: number; for: CookingId[]; snacks: boolean }

/** Nothing yet of an ingredient on a trip. */
const NONE = 0

/** An ingredient a trip does not buy yet. */
const emptyItem = (): Item => ({
  amount: NONE,
  have: NONE,
  for: [],
  snacks: false,
})

/**
 * An amount as bought: whole units of what it is sold in (A42), and otherwise a part of a unit
 * that is not a weight, as half an apple, is a whole one.
 */
function asBought(plan: Plan, id: IngredientId, amount: number): number {
  const ing = plan.ingredients[id]
  if (ing?.kind !== "food") return amount
  const pack = packOf(ing)
  if (pack !== null) return Math.ceil(amount / pack - ROUNDING) * pack
  return weighsItself(ing.unit) ? amount : Math.ceil(amount - ROUNDING)
}

const NO_ITEMS: readonly ShoppingItem[] = []

/** What to buy on `day` for the cookings decided so far, none when it is not a trip. */
export const tripOn = (plan: Plan, day: Day, today: Day): readonly ShoppingItem[] =>
  shopping(withoutProposals(plan), today).trips.get(day) ?? NO_ITEMS

/** How many of a trip's items are ticked. */
export const boughtCount = (plan: Plan, day: Day, items: readonly ShoppingItem[]): number =>
  items.filter((i) => plan.bought.includes(boughtKey(day, i.ingredient))).length
