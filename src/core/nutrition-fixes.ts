// What fixes a metric off its goal (A35): the recipes to add when the week is short of it, one a
// day between meals of what is eaten there (A38), the week's recipes that bring the most when it
// goes past its maximum, and which cooking to take out.

import { holes, mealAt, recipeById, sidesOf } from "./batches"
import { addDays, type Day } from "./days"
import type { Metric, MetricKey } from "./metrics"
import {
  type CookingId,
  type FoodGroup,
  ingredientId,
  MEALS,
  type Person,
  type Plan,
  type Recipe,
  type RecipeId,
  type Snack,
} from "./model"
import {
  DAIRY_GRAMS,
  HANDFUL_GRAMS,
  PORTION_GRAMS,
  plateValues,
  type WeekNutrition,
  weighsItself,
} from "./nutrition"
import { hasMeat, hasVianda, vegetarianAt } from "./people"

/** How many recipes a fix names: enough to choose from, few enough to read at a glance. */
export const FIX_RECIPES = 3

/** What a plate brings of a metric it has no value for, such as cereals' share with no cereals. */
const BRINGS_NOTHING = 0

/** Where a metric stands against its goal. */
export type Standing = "met" | "short" | "over" | "none"

export function standing(m: Metric): Standing {
  if (m.met === null || m.value === null) return "none"
  if (m.met) return "met"
  return m.min !== undefined && m.value < m.min ? "short" : "over"
}

/** What a recipe brings to a metric, by plate or over the week. */
type Ranked = {
  readonly recipe: Recipe
  readonly brings: number
  /** Ranked after the rest: a recipe the week already cooks, which would repeat. */
  readonly later?: boolean
}

const top = (ranked: readonly Ranked[]): readonly RecipeId[] =>
  ranked
    .filter((r) => r.brings > 0)
    .toSorted(
      (a, b) =>
        Number(a.later ?? false) - Number(b.later ?? false) ||
        b.brings - a.brings ||
        b.recipe.liking - a.recipe.liking,
    )
    .slice(0, FIX_RECIPES)
    .map((r) => r.recipe.id)

/**
 * What fixes a metric: the recipes, whether some that would fix it have no room this week, and for
 * what is eaten mostly between meals, one a day of an ingredient that brings it (A38).
 */
export type Fix = {
  readonly recipes: readonly RecipeId[]
  readonly noRoom: boolean
  readonly daily?: Snack
}

const NO_FIX: Fix = { recipes: [], noRoom: false }

/** The metrics fed mostly between meals, with the group that brings each and its portion in grams. */
const BETWEEN_MEALS: Partial<Readonly<Record<MetricKey, readonly [FoodGroup, number]>>> = {
  fruit: ["fruit", PORTION_GRAMS],
  nuts: ["nuts", HANDFUL_GRAMS],
  dairy: ["dairy", DAIRY_GRAMS],
}

/**
 * A portion of an ingredient that brings a metric eaten mostly between meals, to have every day:
 * one the person already eats between meals if there is one, else the first of the catalog that
 * the week can weigh. Null when the catalog has none.
 */
export function dailySnack(plan: Plan, person: Person, key: MetricKey): Snack | null {
  const between = BETWEEN_MEALS[key]
  if (!between) return null
  const [group, grams] = between
  const eaten = new Set(
    Object.values(plan.snacks[person])
      .flat()
      .flatMap((s) => ("ingredient" in s ? [s.ingredient] : [])),
  )
  const bringing = Object.entries(plan.ingredients)
    .flatMap(([k, ing]) =>
      ing.kind === "food" &&
      ing.nutrition?.group === group &&
      (weighsItself(ing.unit) || ing.nutrition.gramsPerUnit !== undefined)
        ? [{ id: ingredientId(k), ing }]
        : [],
    )
    .toSorted(
      (a, b) =>
        Number(eaten.has(b.id)) - Number(eaten.has(a.id)) || a.ing.name.localeCompare(b.ing.name),
    )
  const first = bringing[0]
  if (!first) return null
  return { ingredient: first.id, amount: weighsItself(first.ing.unit) ? grams : ONE_UNIT }
}

/** One of an ingredient counted in units. */
const ONE_UNIT = 1

/** Where in the week a fix can act: its days, and today, since what is cooked stays. */
export type WeekAt = { readonly days: readonly Day[]; readonly today: Day }

/**
 * Whether the week has a meal a recipe proposed after today could go to (A35): a hole for a dish, a
 * meal with dishes and no side for a side. A meal of someone who eats no meat takes none, and a
 * vianda wants a cooking from the day before. It predicts the proposal without simulating it.
 */
export function roomFor(plan: Plan, at: WeekAt, recipe: Recipe): boolean {
  const first = addDays(at.today, 1)
  const meat = hasMeat(plan, recipe)
  const open = recipe.side
    ? at.days.flatMap((day) =>
        MEALS.flatMap((meal) => {
          const e = mealAt(plan, day, meal)
          return e.where === "home" && e.servings.length > 0 && sidesOf(e).length === 0
            ? [{ day, meal }]
            : []
        }),
      )
    : holes(plan, at.days)
  return open.some(({ day, meal }) => {
    const e = mealAt(plan, day, meal)
    return day >= (hasVianda(e) ? addDays(first, 1) : first) && !(meat && vegetarianAt(plan, e))
  })
}

/**
 * The recipes that fix a person's metric. Short of it, the recipes of the book whose plate brings
 * the most, with no meat for someone who does not eat it, only those with room in the week, and
 * those the week already cooks last. Past it, the week's recipes that brought the most, a plate's worth
 * times the meals it was on. Nothing for a metric on its goal.
 */
export function fixesFor(
  plan: Plan,
  week: WeekNutrition,
  m: Metric,
  person: Person,
  at: WeekAt,
): Fix {
  const s = standing(m)
  if (s === "short") {
    const daily = dailySnack(plan, person, m.key)
    const vegetarian = plan.people[person].vegetarian === true
    const bringing = plan.recipes.filter(
      (r) =>
        r.kind === "meal" &&
        !(vegetarian && hasMeat(plan, r)) &&
        (plateValues(plan, r)[m.key] ?? BRINGS_NOTHING) > BRINGS_NOTHING,
    )
    const fitting = bringing.filter((r) => roomFor(plan, at, r))
    return {
      recipes: top(
        fitting.map((recipe) => ({
          recipe,
          brings: plateValues(plan, recipe)[m.key] ?? BRINGS_NOTHING,
          later: plan.cookings.some((c) => c.recipe === recipe.id && at.days.includes(c.day)),
        })),
      ),
      noRoom: fitting.length === 0 && bringing.length > 0,
      ...(daily && { daily }),
    }
  }
  if (s === "over") {
    const recipes = top(
      [...week.recipes].flatMap(([id, meals]) => {
        const recipe = recipeById(plan, id)
        return recipe
          ? [{ recipe, brings: (plateValues(plan, recipe)[m.key] ?? BRINGS_NOTHING) * meals }]
          : []
      }),
    )
    return { recipes, noRoom: false }
  }
  return NO_FIX
}

/** The plates a cooking serves in the week's meals, as a dish or alongside one. */
function platesServed(plan: Plan, week: readonly Day[], id: CookingId): number {
  let n = 0
  for (const day of week)
    for (const meal of MEALS) {
      const entry = mealAt(plan, day, meal)
      if (entry.where !== "home") continue
      for (const s of [...entry.servings, ...sidesOf(entry)]) if (s.cooking === id) n += s.plates
    }
  return n
}

/**
 * The cooking of a recipe that "Sacá" takes out (A35): one not cooked yet, from today on, the one
 * that serves the most plates of the week. Null when every cooking of it is already cooked.
 */
export function cookingToDrop(
  plan: Plan,
  week: readonly Day[],
  today: Day,
  recipe: RecipeId,
): CookingId | null {
  const ahead = plan.cookings.filter((c) => c.recipe === recipe && c.day >= today)
  const ranked = ahead.toSorted(
    (a, b) => platesServed(plan, week, b.id) - platesServed(plan, week, a.id),
  )
  return ranked[0]?.id ?? null
}
