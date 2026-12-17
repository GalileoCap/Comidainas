// The automatic share after the owner's edits by hand: what the owner takes out of a meal stays out,
// and a meal left empty still takes a later cooking.
import { expect, test } from "vitest"
import { batches, free, mealAt } from "./batches"
import { type Day, parseDay } from "./days"
import { addCooking, choose, removeCooking } from "./edits"
import { cookingId, emptyPlan, type Plan, plates, type Recipe, recipeId } from "./model"
import { share } from "./share"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const WED = day("2026-12-16")

const recipe = (id: string, yields: number): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking: 2,
  plates: plates(yields),
  keepsDays: 3,
  ingredients: [],
  steps: [],
})

/** What the store does after each edit. */
const act = (plan: Plan, edit: (p: Plan) => Plan): Plan => share(edit(plan))

const served = (plan: Plan, meal: "lunch" | "dinner"): readonly string[] => {
  const m = mealAt(plan, WED, meal)
  return m.where === "home" ? m.servings.map((s) => s.cooking) : []
}

test("a meal emptied by hand takes the plates of a cooking added later that day", () => {
  let plan: Plan = { ...emptyPlan("t"), recipes: [recipe("tarta", 3), recipe("guiso", 3)] }
  plan = act(plan, (p) => addCooking(p, recipeId("tarta"), WED))
  const tarta = cookingId("ct.1")
  plan = act(plan, (p) => choose(p, WED, "lunch", tarta, 0))
  plan = act(plan, (p) => choose(p, WED, "dinner", tarta, 0))
  plan = act(plan, (p) => removeCooking(p, tarta))
  plan = act(plan, (p) => addCooking(p, recipeId("guiso"), WED))
  expect(served(plan, "lunch")).toEqual(["ct.2"])
  expect(served(plan, "dinner")).toEqual(["ct.2"])
})

test("plates taken out of a meal by hand do not go to another meal", () => {
  let plan: Plan = { ...emptyPlan("t"), recipes: [recipe("tarta", 1)] }
  plan = act(plan, (p) => addCooking(p, recipeId("tarta"), WED))
  const tarta = cookingId("ct.1")
  expect(served(plan, "lunch")).toEqual([tarta])
  plan = act(plan, (p) => choose(p, WED, "lunch", tarta, 0))
  expect(served(plan, "lunch")).toEqual([])
  expect(served(plan, "dinner")).toEqual([])
  const batch = batches(plan)[0]
  expect(batch && free(plan, batch)).toBe(1)
})
