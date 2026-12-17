// "Otra" offers another recipe, and Completar fills every meal it can without throwing plates away.
import { expect, test } from "vitest"
import { batches, holes, lost } from "./batches"
import { type Day, parseDay, weekOf } from "./days"
import { emptyPlan, type Liking, type Plan, plates, type Recipe, recipeId } from "./model"
import { another, proposalKey, propose } from "./recommend"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}

const recipe = (id: string, liking: Liking, yields = 2, keepsDays = 1): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking,
  plates: plates(yields),
  keepsDays,
  ingredients: [],
  steps: [],
})

test("Otra offers another recipe, not the same one at another multiplier", () => {
  const monday = day("2026-12-14")
  const week = weekOf(monday)
  const plan: Plan = { ...emptyPlan("t"), recipes: [recipe("tacos", 3), recipe("ensalada", 1)] }
  const proposed = propose(plan, week, day("2026-12-13"))
  const first = proposed.cookings.find((c) => c.proposal && c.day === monday)
  if (!first) return expect.unreachable("no proposal on monday")
  const next = another(proposed, week, first.id, [proposalKey(first)])
  const offered = next.plan.cookings.at(-1)
  expect(next.replaced).not.toBeNull()
  expect(offered?.recipe).not.toBe(first.recipe)
})

// Big batches: no mix of them fills the week to the plate, and the last meal left short scores below zero.
const bigBatches = (): Plan => ({
  ...emptyPlan("t"),
  recipes: [recipe("guiso", 2, 8, 4), recipe("pollo", 3, 5, 3), recipe("pescado", 2, 3, 1)],
})

test("Completar fills a meal left short even when every recipe that covers it scores low", () => {
  const week = weekOf(day("2026-12-14"))
  const proposed = propose(bigBatches(), week, day("2026-12-13"))
  expect(holes(proposed, week)).toEqual([])
})

test("Completar cooks a batch that wastes nothing over a bigger one that throws plates away", () => {
  const week = weekOf(day("2026-12-14"))
  const proposed = propose(bigBatches(), week, day("2026-12-13"))
  expect(batches(proposed).map((b) => lost(proposed, b))).toEqual(batches(proposed).map(() => 0))
})

const snack = (id: string, yields: number, keepsDays: number): Recipe => ({
  ...recipe(id, 2, yields, keepsDays),
  kind: "snack",
})

test("Completar cooks a smoothie the day it is drunk, and a salad that keeps once for the days it covers", () => {
  const monday = day("2026-12-14")
  const week = weekOf(monday)
  const licuado = snack("licuado", 1, 1)
  const ensalada = snack("ensalada", 4, 3)
  const daily = [
    { recipe: licuado.id, portions: 1 },
    { recipe: ensalada.id, portions: 1 },
  ]
  const plan: Plan = {
    ...emptyPlan("t"),
    recipes: [licuado, ensalada],
    snacks: {
      ...emptyPlan("t").snacks,
      owner: { 0: [], 1: daily, 2: daily, 3: daily, 4: [], 5: [], 6: [] },
      partner: {
        0: [],
        1: [],
        2: [{ recipe: licuado.id, portions: 1 }],
        3: [],
        4: [],
        5: [],
        6: [],
      },
    },
  }
  const proposed = propose(plan, week, day("2026-12-13")).cookings.map((c) => [
    c.recipe,
    c.day,
    c.mult,
  ])
  expect(proposed).toEqual([
    ["licuado", "2026-12-14", 1],
    ["ensalada", "2026-12-14", 1],
    ["licuado", "2026-12-15", 2],
    ["licuado", "2026-12-16", 1],
  ])
})
