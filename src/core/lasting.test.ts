// What lasts a while (A44): a reminder that does not come leaves the kitchen without oil, and
// nothing on the screen shows it.
import { expect, test } from "vitest"
import { addDays, type Day, parseDay } from "./days"
import { addCooking } from "./edits"
import { sayLasting } from "./lasting"
import { emptyPlan, ingredientId, type Plan, plates, recipeId } from "./model"
import { shopping } from "./shopping"
import { boughtKey } from "./stock"
import { toggleBought } from "./stock-edits"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const aceite = ingredientId("aceite")
const lechuga = ingredientId("lechuga")

function plan(bought: Day): Plan {
  return {
    ...emptyPlan("t"),
    ingredients: {
      [aceite]: { kind: "food", name: "Aceite", unit: "ml", keepsDays: 365, lasts: 90 },
      [lechuga]: { kind: "food", name: "Lechuga", unit: "u", keepsDays: 1 },
    },
    bought: [boughtKey(bought, aceite)],
    recipes: [
      {
        id: recipeId("fritas"),
        name: "Fritas",
        kind: "meal",
        category: "Fritas",
        liking: 2,
        plates: plates(2),
        keepsDays: 1,
        ingredients: [{ ingredient: aceite, amount: 500 }],
        steps: [],
      },
      {
        id: recipeId("ensalada"),
        name: "Ensalada",
        kind: "meal",
        category: "Ensaladas",
        liking: 2,
        plates: plates(2),
        keepsDays: 1,
        ingredients: [{ ingredient: lechuga, amount: 1 }],
        steps: [],
      },
    ],
  }
}

/** Each trip's day with how the list asks for the oil. */
const asks = (p: Plan, today: Day): readonly (readonly [Day, string | null])[] =>
  [...shopping(p, today).trips].flatMap(([d, items]) =>
    items.filter((i) => i.ingredient === aceite).map((i) => [d, i.lasting] as const),
  )

test("what lasts is asked for on the last trip before it runs out, from a week before", () => {
  const p = plan(addDays(MON, -85))
  expect(asks(p, MON)).toEqual([[addDays(MON, 5), "look"]])
  expect(asks(plan(addDays(MON, -60)), MON)).toEqual([])
})

test("Todavía hay takes it off the list for a week, and a tick today leaves today's list as it was", () => {
  const p = plan(addDays(MON, -85))
  expect(asks(sayLasting(p, aceite, "still", MON), MON)).toEqual([[addDays(MON, 7), "look"]])
  const ticked = toggleBought(p, boughtKey(MON, aceite), 1)
  expect(asks(ticked, MON).map(([, a]) => a)).toEqual(["look"])
  expect(asks(ticked, addDays(MON, 1))).toEqual([])
})

test("Me quedé sin puts it on the next trip, until it is bought again", () => {
  const out = sayLasting(plan(addDays(MON, -10)), aceite, "out", MON)
  expect(asks(out, MON)).toEqual([[addDays(MON, 6), "out"]])
  const salads = addCooking(out, recipeId("ensalada"), addDays(MON, 2))
  const cooked = addCooking(salads, recipeId("ensalada"), addDays(MON, 4))
  expect(asks(cooked, MON)).toEqual([[addDays(MON, 2), "out"]])
  const bought = toggleBought(out, boughtKey(MON, aceite), 1)
  expect(asks(bought, addDays(MON, 1))).toEqual([])
})

test("a cooking does not buy what lasts", () => {
  const p = addCooking(plan(addDays(MON, -10)), recipeId("fritas"), addDays(MON, 1))
  expect(asks(p, MON)).toEqual([])
})
