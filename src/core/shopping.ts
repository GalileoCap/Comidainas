// The fewest trips to the shop that buy every ingredient fresh enough (A6), less the stock (A43).

import { addDays, type Day, weekday } from "./days"
import { LOOK_DAYS, lastingOn } from "./lasting"
import {
  boughtKey,
  type CookingId,
  type Ingredient,
  type IngredientId,
  ingredientId,
  type Plan,
} from "./model"
import { available, draw, goodThrough, ROUNDING } from "./stock"
import { packOf, weighsItself } from "./units"
import { cookingUses, snackUses } from "./uses"

/** One ingredient for one cooking, or for a day between meals (null): bought from `from` to `to`. */
export type Window = {
  readonly ingredient: IngredientId
  /** What the stock lacks for it. */
  readonly amount: number
  /** What the stock has for it. */
  readonly have: number
  readonly from: Day
  readonly to: Day
  readonly cooking: CookingId | null
  readonly lasting: LastingAsk
}

/** How the list asks for something that lasts (A44): to look whether it is running out, or because it ran out. */
export type LastingAsk = "look" | "out" | null

export type ShoppingItem = {
  readonly ingredient: IngredientId
  readonly amount: number
  /** What is already there for what it is bought for: stock, or left over from an earlier trip (A43). */
  readonly have: number
  /** The cookings it is bought for. */
  readonly for: readonly CookingId[]
  /** Bought for eating between meals too (A38). */
  readonly snacks: boolean
  readonly lasting: LastingAsk
  /**
   * What the trip takes past what is needed, to complete a store's promo by quantity (A53). It is
   * in `amount`, and goes to the stock when ticked.
   */
  readonly extra?: number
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
        lasting: null,
      },
    ]
  })
}

/**
 * What lasts and the list asks for (A44): what ran out, on a trip within a week, and what runs
 * out soon, on the last trip before it does, from the day the list asks to look. The list looks
 * as far ahead as it buys snacks.
 */
function lastingWindows(plan: Plan, today: Day): readonly Window[] {
  const horizon = addDays(today, SNACK_DAYS)
  return Object.entries(plan.ingredients).flatMap(([k, ing]): Window[] => {
    if (ing.lasts === undefined) return []
    const ingredient = ingredientId(k)
    const at = lastingOn(plan, ingredient, ing.lasts, today)
    const one = { ingredient, amount: oneOf(ing), have: NONE, cooking: null }
    if (at.kind === "out")
      return [{ ...one, from: today, to: addDays(today, LOOK_DAYS - 1), lasting: "out" }]
    if (at.kind === "unknown" || at.look > horizon) return []
    const from = at.look < today ? today : at.look
    return [{ ...one, from, to: at.runsOut > from ? at.runsOut : from, lasting: "look" }]
  })
}

/** One of what an ingredient that lasts is sold in, in its own unit: a pack, or one of its unit. */
const oneOf = (ing: Ingredient): number => (ing.kind === "food" ? (packOf(ing) ?? ONE) : ONE)

/** One unit of an ingredient. */
const ONE = 1

/** Every window of what to buy from `today` on, the one that closes first first. */
export const shoppingWindows = (plan: Plan, today: Day): readonly Window[] =>
  [...windows(plan, today), ...lastingWindows(plan, today)].toSorted((a, b) =>
    a.to.localeCompare(b.to),
  )

/**
 * Greedy interval cover: take the window that closes first, go on the last day in it the owner
 * can shop, and let that trip cover every window it falls in. The fewest trips, each as late as
 * it can be. A window with no day the owner shops in is left out.
 */
export function fewestDays(
  plan: Plan,
  ws: readonly Window[],
): Pick<Shopping, "unplaceable"> & { readonly days: readonly Day[] } {
  const trips: Day[] = []
  const unplaceable: { ingredient: IngredientId; cooking: CookingId | null }[] = []
  for (const w of ws) {
    if (trips.some(covers(w))) continue
    let d = w.to
    while (d >= w.from && plan.noShopWeekdays.includes(weekday(d))) d = addDays(d, -1)
    if (d < w.from) unplaceable.push({ ingredient: w.ingredient, cooking: w.cooking })
    else trips.push(d)
  }
  return { days: trips.toSorted(), unplaceable }
}

/** The trip a window is bought on, of the trips in it, sorted. */
export type DayPick = (w: Window, on: readonly Day[]) => Day | undefined

/**
 * The last trip in the window, so it is as fresh as it can be. What ran out goes on the first,
 * since it is missing now (A44).
 */
export const freshest: DayPick = (w, on) => (w.lasting === "out" ? on[0] : on.at(-1))

/**
 * What each of `days` buys: every window on the trip `pick` gives it, less what an earlier trip
 * left over from rounding up. A window with no trip in it is not bought.
 */
export function buy(
  plan: Plan,
  ws: readonly Window[],
  days: readonly Day[],
  pick: DayPick,
): ReadonlyMap<Day, readonly ShoppingItem[]> {
  const picked = new Map(ws.map((w) => [w, pick(w, days.filter(covers(w)))]))
  const leftovers = new Map<IngredientId, { amount: number; until: Day }[]>()
  const out = new Map<Day, readonly ShoppingItem[]>()
  for (const t of days) {
    const items = new Map<IngredientId, Item>()
    for (const w of ws.filter((x) => picked.get(x) === t)) {
      const item = items.get(w.ingredient) ?? emptyItem()
      const lots = leftovers.get(w.ingredient)
      const missing = lots === undefined ? w.amount : draw(lots, w.amount, w.to)
      item.amount += missing
      item.have += w.have + w.amount - missing
      if (w.lasting !== null) item.lasting = w.lasting
      else if (w.cooking === null) item.snacks = true
      else item.for.push(w.cooking)
      items.set(w.ingredient, item)
    }
    const bought = [...items].flatMap(([ingredient, it]) => {
      if (it.amount <= ROUNDING) return []
      const amount = asBought(plan, ingredient, it.amount)
      keepLeftover(plan, leftovers, ingredient, amount - it.amount, t)
      return [
        { ingredient, amount, have: it.have, for: it.for, snacks: it.snacks, lasting: it.lasting },
      ]
    })
    if (bought.length > 0) out.set(t, bought)
  }
  return out
}

/**
 * The fewest trips, each item on the last one in its window, as when no price says otherwise.
 * Cookings whose purchase day is past are left out.
 */
export function shopping(plan: Plan, today: Day): Shopping {
  const ws = shoppingWindows(plan, today)
  const { days, unplaceable } = fewestDays(plan, ws)
  return { trips: buy(plan, ws, days, freshest), unplaceable }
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

/** Whether a trip on `d` buys within a window. */
export const covers = (w: Window) => (d: Day) => w.from <= d && d <= w.to

/** An ingredient on a trip while its windows are summed. */
type Item = {
  amount: number
  have: number
  for: CookingId[]
  snacks: boolean
  lasting: LastingAsk
}

/** Nothing yet of an ingredient on a trip. */
const NONE = 0

/** An ingredient a trip does not buy yet. */
const emptyItem = (): Item => ({
  amount: NONE,
  have: NONE,
  for: [],
  snacks: false,
  lasting: null,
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

/** How many of a trip's items are ticked. */
export const boughtCount = (plan: Plan, day: Day, items: readonly ShoppingItem[]): number =>
  items.filter((i) => plan.bought.includes(boughtKey(day, i.ingredient))).length
