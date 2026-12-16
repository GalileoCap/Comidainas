// Weekly goals: how many of the week's cookings count toward each.

import { batches, recipeById } from "./batches"
import type { Day } from "./days"
import { type Goal, type Plan, type Recipe, recipeId } from "./model"

export type GoalState = Goal & { readonly count: number; readonly met: boolean }

export const countsToward = (goal: Goal, recipe: Recipe): boolean =>
  goal.counts === "category" ? recipe.category === goal.which : recipe.id === goal.which

export function weekGoals(plan: Plan, week: readonly Day[]): readonly GoalState[] {
  const inWeek = batches(plan).filter((b) => week.includes(b.cooking.day))
  return plan.goals.map((goal) => {
    const count = inWeek.filter((b) => countsToward(goal, b.recipe)).length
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
