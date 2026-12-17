// The fewest trips to the shop that buy every ingredient fresh enough (A6).

import { batches, withoutProposals } from "./batches"
import { addDays, type Day, weekday } from "./days"
import { cookingDays, stepDays } from "./kitchen"
import { type CookingId, type IngredientId, PEOPLE, type Plan } from "./model"
import { snacksOn } from "./snacks"
import { ownAmount, packOf, weighsItself } from "./units"

/** One ingredient for one cooking, or for a day between meals (null): bought from `from` to `to`. */
type Window = {
  readonly ingredient: IngredientId
  readonly amount: number
  readonly from: Day
  readonly to: Day
  readonly cooking: CookingId | null
}

export type ShoppingItem = {
  readonly ingredient: IngredientId
  readonly amount: number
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

function windows(plan: Plan, today: Day): readonly Window[] {
  const out: Window[] = []
  const cooks = cookingDays(plan)
  for (const { cooking, recipe } of batches(plan)) {
    const days = stepDays(recipe.steps, cooking.day, cooks)
    for (const ri of recipe.ingredients) {
      const { ingredient } = ri
      const amount = ownAmount(plan, ri)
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
  return [...out, ...snackWindows(plan, today)]
}

/** How far ahead of today the list buys what is eaten between meals. */
const SNACK_DAYS = 14

/**
 * The ingredients eaten between meals from today on: bought, fresh enough, by the day they are
 * eaten (A38). A snack recipe buys through its cooking.
 */
function snackWindows(plan: Plan, today: Day): readonly Window[] {
  const out: Window[] = []
  for (let n = 0; n < SNACK_DAYS; n++) {
    const day = addDays(today, n)
    for (const person of PEOPLE) {
      for (const s of snacksOn(plan, day, person)) {
        if (!("ingredient" in s)) continue
        const { ingredient, amount } = s
        const ing = plan.ingredients[ingredient]
        if (ing === undefined || ing.kind === "spice") continue
        const earliest = addDays(day, 1 - ing.keepsDays)
        out.push({
          ingredient,
          amount,
          from: earliest < today ? today : earliest,
          to: day,
          cooking: null,
        })
      }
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
  const unplaceable: { ingredient: IngredientId; cooking: CookingId | null }[] = []
  for (const w of ws) {
    if (trips.some((t) => w.from <= t && t <= w.to)) continue
    let d = w.to
    while (d >= w.from && plan.noShopWeekdays.includes(weekday(d))) d = addDays(d, -1)
    if (d < w.from) unplaceable.push({ ingredient: w.ingredient, cooking: w.cooking })
    else trips.push(d)
  }
  const days = trips.toSorted()
  type Item = { amount: number; for: CookingId[]; snacks: boolean }
  const byTrip = new Map<Day, Map<IngredientId, Item>>(days.map((t) => [t, new Map()]))
  for (const w of ws) {
    const trip = days.findLast((t) => w.from <= t && t <= w.to)
    if (trip === undefined) continue
    const items = byTrip.get(trip)
    if (!items) continue
    const item = items.get(w.ingredient) ?? emptyItem()
    item.amount += w.amount
    if (w.cooking === null) item.snacks = true
    else item.for.push(w.cooking)
    items.set(w.ingredient, item)
  }
  return {
    trips: new Map(
      [...byTrip].map(([t, items]) => [
        t,
        [...items].map(([ingredient, it]) => ({
          ingredient,
          amount: asBought(plan, ingredient, it.amount),
          for: it.for,
          snacks: it.snacks,
        })),
      ]),
    ),
    unplaceable,
  }
}

/** Nothing yet of an ingredient on a trip. */
const NONE = 0

/** An ingredient a trip does not buy yet. */
const emptyItem = (): { amount: number; for: CookingId[]; snacks: boolean } => ({
  amount: NONE,
  for: [],
  snacks: false,
})

/** What a sum of thirds may miss a whole unit by. */
const ROUNDING = 1e-9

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

export const boughtKey = (day: Day, ingredient: IngredientId): string => `${day}|${ingredient}`

const NO_ITEMS: readonly ShoppingItem[] = []

/** What to buy on `day` for the cookings decided so far, none when it is not a trip. */
export const tripOn = (plan: Plan, day: Day, today: Day): readonly ShoppingItem[] =>
  shopping(withoutProposals(plan), today).trips.get(day) ?? NO_ITEMS

/** How many of a trip's items are ticked. */
export const boughtCount = (plan: Plan, day: Day, items: readonly ShoppingItem[]): number =>
  items.filter((i) => plan.bought.includes(boughtKey(day, i.ingredient))).length
