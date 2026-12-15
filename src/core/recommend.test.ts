// "Otra" offers another recipe: the same recipe at another multiplier is not another.
import { expect, test } from "vitest"
import { type Day, parseDay, weekOf } from "./days"
import { emptyPlan, type Liking, type Plan, plates, type Recipe, recipeId } from "./model"
import { another, proposalKey, propose } from "./recommend"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}

const recipe = (id: string, liking: Liking): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking,
  plates: plates(2),
  keepsDays: 1,
  ingredients: [],
  steps: [],
})

test("Otra offers another recipe, not the same one at another multiplier", () => {
  const monday = day("2026-12-14")
  const week = weekOf(monday)
  const plan: Plan = { ...emptyPlan(), recipes: [recipe("tacos", 3), recipe("ensalada", 1)] }
  const proposed = propose(plan, week, day("2026-12-13"))
  const first = proposed.cookings.find((c) => c.proposal && c.day === monday)
  if (!first) return expect.unreachable("no proposal on monday")
  const next = another(proposed, week, first.id, [proposalKey(first)])
  const offered = next.plan.cookings.at(-1)
  expect(next.replaced).not.toBeNull()
  expect(offered?.recipe).not.toBe(first.recipe)
})
