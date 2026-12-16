// Batches and meals: what each cooking leaves, where its plates go, and which meals still lack them.
import { addDays, type Day, weekday } from "./days"
import {
  type Cooking,
  type CookingId,
  dayOfKey,
  MEALS,
  type Meal,
  type MealEntry,
  mealKey,
  type Plan,
  type Plates,
  plates,
  type Recipe,
  type RecipeId,
  type Serving,
} from "./model"
import { dinersOf } from "./people"

/** What one cooking leaves: its plates, edible from its day up to the day before `expires`. */
export type Batch = {
  readonly cooking: Cooking
  readonly recipe: Recipe
  readonly produced: Plates
  /** The first day it is not edible. */
  readonly expires: Day
  readonly snack: boolean
}

export const recipeById = (plan: Plan, id: RecipeId): Recipe | undefined =>
  plan.recipes.find((r) => r.id === id)

export const cookingById = (plan: Plan, id: CookingId): Cooking | undefined =>
  plan.cookings.find((c) => c.id === id)

export function batchOf(plan: Plan, cooking: Cooking): Batch | undefined {
  const recipe = recipeById(plan, cooking.recipe)
  if (!recipe) return undefined
  return {
    cooking,
    recipe,
    produced: plates(recipe.plates * cooking.mult),
    expires: addDays(cooking.day, recipe.keepsDays),
    snack: recipe.kind === "snack",
  }
}

/** Every cooking's batch. The decoder and the edits keep each cooking's recipe in the plan. */
export const batches = (plan: Plan): readonly Batch[] =>
  plan.cookings.flatMap((c) => {
    const b = batchOf(plan, c)
    return b ? [b] : []
  })

/** The plan as decided: without the recommender's proposals and the plates they serve. */
export function withoutProposals(plan: Plan): Plan {
  const proposed = new Set(plan.cookings.filter((c) => c.proposal).map((c) => c.id))
  if (proposed.size === 0) return plan
  const meals = Object.fromEntries(
    Object.entries(plan.meals).map(([k, m]) => [
      k,
      m.where === "home"
        ? {
            ...m,
            servings: m.servings.filter((s) => !proposed.has(s.cooking)),
            ...(m.sides && { sides: m.sides.filter((s) => !proposed.has(s.cooking)) }),
          }
        : m,
    ]),
  )
  return { ...plan, cookings: plan.cookings.filter((c) => !proposed.has(c.id)), meals }
}

export const lastDay = (b: Batch): Day => addDays(b.expires, -1)

export const edible = (b: Batch, day: Day): boolean => b.cooking.day <= day && day < b.expires

/** The default meal: at home with the day's usual eaters and nothing served. */
export const defaultMeal = (plan: Plan, day: Day, meal: Meal): MealEntry => ({
  where: "home",
  eaters: plan.eaters[weekday(day)][meal],
  servings: [],
})

/** The meal as planned, or the default one. */
export const mealAt = (plan: Plan, day: Day, meal: Meal): MealEntry =>
  plan.meals[mealKey(day, meal)] ?? defaultMeal(plan, day, meal)

/** A meal with nothing going along. */
const NO_SIDES: readonly Serving[] = []

/** The dishes that go along with a meal's (A31). None for a meal that is not at home. */
export const sidesOf = (entry: MealEntry): readonly Serving[] =>
  entry.where === "home" ? (entry.sides ?? NO_SIDES) : NO_SIDES

/** Every serving of a meal: the dishes that fill it, then those that go along. */
export const servedAt = (entry: MealEntry): readonly Serving[] =>
  entry.where === "home" ? [...entry.servings, ...sidesOf(entry)] : []

/** Plates that fill the meal. Sides go along and fill none. */
export const covered = (entry: MealEntry): number =>
  entry.where === "home" ? entry.servings.reduce((n, s) => n + s.plates, 0) : 0

/** Plates still missing: diners at home minus plates served. Zero for a meal out. */
export const missing = (entry: MealEntry): number =>
  entry.where === "home" ? Math.max(0, dinersOf(entry.eaters) - covered(entry)) : 0

/** Plates of a cooking served in meals, up to and including `until` when given. */
export function assigned(plan: Plan, id: CookingId, until?: Day): number {
  let n = 0
  for (const [key, entry] of Object.entries(plan.meals)) {
    if (entry.where !== "home" || (until !== undefined && dayOfKey(key) > until)) continue
    for (const s of servedAt(entry)) if (s.cooking === id) n += s.plates
  }
  return n
}

export const free = (plan: Plan, b: Batch): number => b.produced - assigned(plan, b.cooking.id)

/** Plates the batch leaves uneaten when it expires. A snack is not shared out, so it loses none. */
export const lost = (plan: Plan, b: Batch): number =>
  b.snack ? 0 : b.produced - assigned(plan, b.cooking.id, lastDay(b))

export type Hole = { readonly day: Day; readonly meal: Meal; readonly missing: number }

/** The meals at home on these days with fewer plates than diners, in order. */
export const holes = (plan: Plan, days: readonly Day[]): readonly Hole[] =>
  days.flatMap((day) =>
    MEALS.flatMap((meal) => {
      const n = missing(mealAt(plan, day, meal))
      return n > 0 ? [{ day, meal, missing: n }] : []
    }),
  )

export const missingPlates = (hs: readonly Hole[]): number => hs.reduce((n, h) => n + h.missing, 0)

/** Where a cooking's plates go, in meal order. */
export function destinations(
  plan: Plan,
  id: CookingId,
): readonly { readonly day: Day; readonly meal: Meal; readonly plates: number }[] {
  const out: { day: Day; meal: Meal; plates: number }[] = []
  for (const b of batches(plan)) {
    if (b.cooking.id !== id) continue
    for (let day = b.cooking.day; day < b.expires; day = addDays(day, 1)) {
      for (const meal of MEALS) {
        const entry = mealAt(plan, day, meal)
        if (entry.where !== "home") continue
        for (const s of servedAt(entry))
          if (s.cooking === id) out.push({ day, meal, plates: s.plates })
      }
    }
  }
  return out
}

/**
 * The batches a meal can take by hand: confirmed meal batches edible that day, with free plates
 * or already served there.
 */
export function choosable(plan: Plan, day: Day, meal: Meal): readonly Batch[] {
  const entry = mealAt(plan, day, meal)
  const has = (b: Batch): boolean => servedAt(entry).some((s) => s.cooking === b.cooking.id)
  return batches(plan).filter(
    (b) =>
      !b.snack &&
      b.cooking.proposal === undefined &&
      edible(b, day) &&
      (free(plan, b) > 0 || has(b)),
  )
}

/** A batch in the fridge at the end of a day, with the plates left (null for a snack). */
export type InFridge = { readonly batch: Batch; readonly left: number | null }

/** What is in the fridge when the day ends: confirmed batches still edible, with plates left. */
export const fridge = (plan: Plan, day: Day): readonly InFridge[] =>
  batches(plan)
    .filter((b) => b.cooking.proposal === undefined && edible(b, day))
    .map((batch) => ({
      batch,
      left: batch.snack ? null : batch.produced - assigned(plan, batch.cooking.id, day),
    }))
