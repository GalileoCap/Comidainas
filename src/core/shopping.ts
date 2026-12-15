// The fewest trips to the shop that buy every ingredient fresh enough (A6).

import { batches, withoutProposals } from "./batches"
import { addDays, type Day, weekday } from "./days"
import { cookingDays, stepDays } from "./kitchen"
import type { CookingId, IngredientId, Plan } from "./model"

/** One ingredient for one cooking: it can be bought from `from` to `to`. */
type Window = {
  readonly ingredient: IngredientId
  readonly amount: number
  readonly from: Day
  readonly to: Day
  readonly cooking: CookingId
}

export type ShoppingItem = {
  readonly ingredient: IngredientId
  readonly amount: number
  /** The cookings it is bought for. */
  readonly for: readonly CookingId[]
}

export type Shopping = {
  /** Each trip's day with what to buy on it. */
  readonly trips: ReadonlyMap<Day, readonly ShoppingItem[]>
  /** Windows with no day the owner can go shopping in. */
  readonly unplaceable: readonly {
    readonly ingredient: IngredientId
    readonly cooking: CookingId
  }[]
}

function windows(plan: Plan, today: Day): readonly Window[] {
  const out: Window[] = []
  const cooks = cookingDays(plan)
  for (const { cooking, recipe } of batches(plan)) {
    const days = stepDays(recipe.steps, cooking.day, cooks)
    for (const { ingredient, amount } of recipe.ingredients) {
      const ing = plan.ingredients[ingredient]
      if (ing === undefined || ing.kind === "spice") continue
      // A step done ahead brings the purchase of what it uses forward.
      let to = cooking.day
      recipe.steps.forEach((s, i) => {
        const d = days[i]
        if (d !== undefined && d < to && s.ingredients.includes(ingredient)) to = d
      })
      if (to < today) continue
      const earliest = addDays(to, 1 - ing.keepsDays)
      const from = earliest < today ? today : earliest
      out.push({ ingredient, amount: amount * cooking.mult, from, to, cooking: cooking.id })
    }
  }
  return out
}

/**
 * Greedy interval cover: take the window that closes first, go on the last day in it the owner
 * can shop, and let that trip cover every window it falls in. Each item goes on the last trip
 * that covers it, so it is as fresh as it can be. Cookings whose purchase day is past are left out.
 */
export function shopping(plan: Plan, today: Day): Shopping {
  const ws = [...windows(plan, today)].toSorted((a, b) => a.to.localeCompare(b.to))
  const trips: Day[] = []
  const unplaceable: { ingredient: IngredientId; cooking: CookingId }[] = []
  for (const w of ws) {
    if (trips.some((t) => w.from <= t && t <= w.to)) continue
    let d = w.to
    while (d >= w.from && plan.noShopWeekdays.includes(weekday(d))) d = addDays(d, -1)
    if (d < w.from) unplaceable.push({ ingredient: w.ingredient, cooking: w.cooking })
    else trips.push(d)
  }
  const days = trips.toSorted()
  const byTrip = new Map<Day, Map<IngredientId, { amount: number; for: CookingId[] }>>(
    days.map((t) => [t, new Map()]),
  )
  for (const w of ws) {
    const trip = days.findLast((t) => w.from <= t && t <= w.to)
    if (trip === undefined) continue
    const items = byTrip.get(trip)
    if (!items) continue
    const item = items.get(w.ingredient)
    if (item) {
      item.amount += w.amount
      item.for.push(w.cooking)
    } else items.set(w.ingredient, { amount: w.amount, for: [w.cooking] })
  }
  return {
    trips: new Map(
      [...byTrip].map(([t, items]) => [
        t,
        [...items].map(([ingredient, it]) => ({ ingredient, amount: it.amount, for: it.for })),
      ]),
    ),
    unplaceable,
  }
}

export const boughtKey = (day: Day, ingredient: IngredientId): string => `${day}|${ingredient}`

const NO_ITEMS: readonly ShoppingItem[] = []

/** What to buy on `day` for the cookings decided so far, none when it is not a trip. */
export const tripOn = (plan: Plan, day: Day, today: Day): readonly ShoppingItem[] =>
  shopping(withoutProposals(plan), today).trips.get(day) ?? NO_ITEMS

/** How many of a trip's items are ticked. */
export const boughtCount = (plan: Plan, day: Day, items: readonly ShoppingItem[]): number =>
  items.filter((i) => plan.bought.includes(boughtKey(day, i.ingredient))).length
