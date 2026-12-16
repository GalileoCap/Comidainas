// What fixes a metric off its goal (A35): the recipes to add when the week is short of it, and the
// week's recipes that bring the most when it goes past its maximum.

import { recipeById } from "./batches"
import type { Metric } from "./metrics"
import type { Person, Plan, Recipe, RecipeId } from "./model"
import { plateValues, type WeekNutrition } from "./nutrition"
import { hasMeat } from "./people"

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
type Ranked = { readonly recipe: Recipe; readonly brings: number }

const top = (ranked: readonly Ranked[]): readonly RecipeId[] =>
  ranked
    .filter((r) => r.brings > 0)
    .toSorted((a, b) => b.brings - a.brings || b.recipe.liking - a.recipe.liking)
    .slice(0, FIX_RECIPES)
    .map((r) => r.recipe.id)

/**
 * The recipes that fix a person's metric. Short of it, the recipes of the book whose plate brings
 * the most, with no meat for someone who does not eat it. Past it, the week's recipes that brought
 * the most, a plate's worth times the meals it was on. Nothing for a metric on its goal.
 */
export function fixesFor(
  plan: Plan,
  week: WeekNutrition,
  m: Metric,
  person: Person,
): readonly RecipeId[] {
  const s = standing(m)
  if (s === "short") {
    const vegetarian = plan.people[person].vegetarian === true
    return top(
      plan.recipes
        .filter((r) => r.kind === "meal" && !(vegetarian && hasMeat(plan, r)))
        .map((recipe) => ({ recipe, brings: plateValues(plan, recipe)[m.key] ?? BRINGS_NOTHING })),
    )
  }
  if (s === "over") {
    return top(
      [...week.recipes].flatMap(([id, meals]) => {
        const recipe = recipeById(plan, id)
        return recipe
          ? [{ recipe, brings: (plateValues(plan, recipe)[m.key] ?? BRINGS_NOTHING) * meals }]
          : []
      }),
    )
  }
  return []
}
