// A meal that orders a dish counts toward the week's goals like a cooking does (A25).
import { expect, test } from "vitest"
import { type Day, parseDay, weekOf } from "./days"
import { weekGoals } from "./goals"
import { type Eaters, emptyPlan, type Plan, plates, recipeId, withMeal } from "./model"

const BOTH: Eaters = { owner: "home", partner: "home", guests: 0 }

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}

test("an ordered meal counts toward the goal of its category", () => {
  const thursday = day("2026-12-17")
  const plan: Plan = withMeal(
    {
      ...emptyPlan("t"),
      recipes: [
        {
          id: recipeId("tequenos"),
          name: "Tequeños",
          kind: "order",
          category: "Para picar",
          liking: 3,
          plates: plates(1),
          keepsDays: 1,
          ingredients: [],
          steps: [],
        },
      ],
      goals: [{ counts: "category", which: "Para picar", min: 1, source: "owner" }],
    },
    thursday,
    "dinner",
    { where: "order", eaters: BOTH, recipe: recipeId("tequenos") },
  )
  expect(weekGoals(plan, weekOf(thursday)).map((g) => g.count)).toEqual([1])
})
