// Weekly goals: how many of the week's cookings and ordered meals count toward each, and the
// changes Configuración makes to them.

import { batches, recipeById } from "./batches"
import type { Day } from "./days"
import { dayOfKey, type Goal, type Plan, type Recipe, recipeId } from "./model"
import { err, ok, type Result } from "./result"

export type GoalState = Goal & { readonly count: number; readonly met: boolean }

export const countsToward = (goal: Goal, recipe: Recipe): boolean =>
  goal.counts === "category" ? recipe.category === goal.which : recipe.id === goal.which

/** The recipes the week eats: one per cooking, and one per meal that orders (A25). */
function eaten(plan: Plan, week: readonly Day[]): readonly Recipe[] {
  const cooked = batches(plan)
    .filter((b) => week.includes(b.cooking.day))
    .map((b) => b.recipe)
  const ordered = Object.entries(plan.meals).flatMap(([key, m]) => {
    if (m.where !== "order" || !week.includes(dayOfKey(key))) return []
    const r = recipeById(plan, m.recipe)
    return r ? [r] : []
  })
  return [...cooked, ...ordered]
}

export function weekGoals(plan: Plan, week: readonly Day[]): readonly GoalState[] {
  const recipes = eaten(plan, week)
  return plan.goals.map((goal) => {
    const count = recipes.filter((r) => countsToward(goal, r)).length
    const met =
      (goal.min === undefined || count >= goal.min) && (goal.max === undefined || count <= goal.max)
    return { ...goal, count, met }
  })
}

/**
 * What a goal is shown as: its category, or its recipe's name. A goal over a recipe the plan does
 * not have, which only an imported file can bring, shows the recipe's id.
 */
export const goalName = (plan: Plan, goal: Goal): string =>
  goal.counts === "category"
    ? goal.which
    : (recipeById(plan, recipeId(goal.which))?.name ?? goal.which)

export type GoalTarget = Pick<Goal, "counts" | "which"> & { readonly name: string }

/** What a goal can count: every category of the recipe book, then every recipe, by name. */
export function goalTargets(plan: Plan): readonly GoalTarget[] {
  const byName = (a: GoalTarget, b: GoalTarget): number => a.name.localeCompare(b.name, "es")
  const categories = [...new Set(plan.recipes.map((r) => r.category))].map(
    (c): GoalTarget => ({ counts: "category", which: c, name: c }),
  )
  const recipes = plan.recipes.map(
    (r): GoalTarget => ({ counts: "recipe", which: r.id, name: r.name }),
  )
  return [...categories.toSorted(byName), ...recipes.toSorted(byName)]
}

const same = (a: Pick<Goal, "counts" | "which">, b: Pick<Goal, "counts" | "which">): boolean =>
  a.counts === b.counts && a.which === b.which

/** The times a week a new goal or a new bound starts at. */
export const NEW_GOAL_TIMES = 1

/** The least a goal's maximum can be: its minimum, and zero for a goal with none. */
export const lowestMax = (g: Goal): number => (g.min === undefined ? 0 : g.min)

/** Add the owner's goal of at least once a week. One already there for the same thing is refused. */
export function addGoal(plan: Plan, target: Pick<Goal, "counts" | "which">): Result<Plan, "taken"> {
  if (plan.goals.some((g) => same(g, target))) return err("taken")
  const goal: Goal = {
    counts: target.counts,
    which: target.which,
    min: NEW_GOAL_TIMES,
    source: "owner",
  }
  return ok({ ...plan, goals: [...plan.goals, goal] })
}

export const setGoal = (plan: Plan, at: number, goal: Goal): Plan => ({
  ...plan,
  goals: plan.goals.map((g, i) => (i === at ? goal : g)),
})

export const removeGoal = (plan: Plan, at: number): Plan => ({
  ...plan,
  goals: plan.goals.filter((_, i) => i !== at),
})

/** Which bounds a goal has: a minimum, a maximum or both. */
export type Bounds = "min" | "max" | "both"

export const boundsOf = (g: Goal): Bounds =>
  g.min !== undefined && g.max !== undefined ? "both" : g.max !== undefined ? "max" : "min"

/** The goal with other bounds, keeping the numbers it had: a new bound starts at the other one. */
export function withBounds(g: Goal, bounds: Bounds): Goal {
  const { min, max, ...rest } = g
  const lo = min === undefined ? (max === undefined ? NEW_GOAL_TIMES : max) : min
  const hi = max === undefined ? lo : max
  if (bounds === "min") return { ...rest, min: lo }
  if (bounds === "max") return { ...rest, max: hi }
  return { ...rest, min: lo, max: Math.max(lo, hi) }
}
