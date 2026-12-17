// What the plan uses of each food and on which day: the cookings and what is eaten between meals.
// The shopping list buys it, and the stock subtracts it (A43).

import { batches, withoutProposals } from "./batches"
import { addDays, type Day, diffDays } from "./days"
import { cookingDays, stepDays } from "./kitchen"
import { type CookingId, type IngredientId, PEOPLE, type Plan } from "./model"
import { snacksOn } from "./snacks"
import { ownAmount } from "./units"

/** An amount of a food, in its own unit, used on `day` by a cooking or between meals (null). */
export type Use = {
  readonly ingredient: IngredientId
  readonly amount: number
  readonly day: Day
  readonly cooking: CookingId | null
}

/** Whether what the plan uses of an ingredient is counted: a food that does not last (A44). */
const counts = (plan: Plan, id: IngredientId): boolean => {
  const ing = plan.ingredients[id]
  return ing?.kind === "food" && ing.lasts === undefined
}

/**
 * What every cooking uses, on the day of its first step that uses each food: a step done ahead
 * uses it earlier. Spices and what lasts are not counted.
 */
export function cookingUses(plan: Plan): readonly Use[] {
  const out: Use[] = []
  const cooks = cookingDays(plan)
  for (const { cooking, recipe } of batches(plan)) {
    const days = stepDays(recipe.steps, cooking.day, cooks)
    for (const ri of recipe.ingredients) {
      const { ingredient } = ri
      if (!counts(plan, ingredient)) continue
      let day = cooking.day
      recipe.steps.forEach((s, i) => {
        const d = days[i]
        if (d !== undefined && d < day && s.ingredients.includes(ingredient)) day = d
      })
      out.push({ ingredient, amount: ownAmount(plan, ri) * cooking.mult, day, cooking: cooking.id })
    }
  }
  return out
}

/**
 * The foods both people eat between meals on `days` days from `from` (A38). A snack recipe uses
 * its ingredients through its cooking.
 */
export function snackUses(plan: Plan, from: Day, days: number): readonly Use[] {
  const out: Use[] = []
  for (let n = 0; n < days; n++) {
    const day = addDays(from, n)
    for (const person of PEOPLE)
      for (const s of snacksOn(plan, day, person))
        if ("ingredient" in s && counts(plan, s.ingredient))
          out.push({ ingredient: s.ingredient, amount: s.amount, day, cooking: null })
  }
  return out
}

/** What the cookings decided so far and the snacks use, from `from` through `to`. */
export function usesBetween(plan: Plan, from: Day, to: Day): readonly Use[] {
  const decided = withoutProposals(plan)
  return [
    ...cookingUses(decided).filter((u) => from <= u.day && u.day <= to),
    ...snackUses(decided, from, diffDays(to, from) + 1),
  ]
}
