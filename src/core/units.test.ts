// An ingredient's units (A42): an amount written in one unit and counted in another must not be
// read as the wrong one, which buys a hundred times too much or too little without a warning.
import { expect, test } from "vitest"
import { parseDay } from "./days"
import { addCooking } from "./edits"
import { emptyPlan, ingredientId, NO_SNACKS, type Plan, plates, recipeId } from "./model"
import { readRecipe } from "./recipe-text"
import { shopping } from "./shopping"
import { setOwnUnit, setUnits } from "./unit-edits"

const MON = parseDay("2026-12-14")
const acelga = ingredientId("acelga")
const lenteja = ingredientId("lenteja")
const cebolla = ingredientId("cebolla")

function plan(): Plan {
  return {
    ...emptyPlan("t"),
    ingredients: {
      [acelga]: { kind: "food", name: "Acelga", unit: "atado", keepsDays: 4 },
      [lenteja]: {
        kind: "food",
        name: "Lentejas",
        unit: "g",
        units: [{ name: "paq", grams: 500 }],
        buyIn: "paq",
        keepsDays: 180,
      },
      [cebolla]: { kind: "food", name: "Cebolla", unit: "u", grams: 150, keepsDays: 30 },
    },
    recipes: [
      {
        id: recipeId("guiso"),
        name: "Guiso",
        kind: "meal",
        category: "Guisos",
        liking: 2,
        plates: plates(4),
        keepsDays: 3,
        ingredients: [
          { ingredient: lenteja, amount: 0.7, unit: "kg" },
          { ingredient: cebolla, amount: 2 },
        ],
        steps: [],
      },
    ],
    snacks: {
      ...NO_SNACKS,
      owner: { ...NO_SNACKS.owner, 1: [{ ingredient: cebolla, amount: 1 }] },
    },
  }
}

test("text that writes grams of a food counted by the bunch keeps the grams, and says the bunch is not weighed", () => {
  const r = readRecipe("Tarta\n200 g acelga", plan())
  expect(r.draft.ingredients).toEqual([{ ingredient: acelga, amount: 200, unit: "g" }])
  expect(r.warnings).toEqual(["falta cuánto pesa 1 atado de acelga"])
})

test("the list buys what a recipe writes in another unit, in whole packs of what it is sold in", () => {
  if (!MON.ok) return expect.unreachable()
  const p = addCooking(plan(), recipeId("guiso"), MON.value)
  const items = shopping(p, MON.value).trips.get(MON.value)
  expect(items?.find((i) => i.ingredient === lenteja)?.amount).toBe(1000)
})

test("a food counted in another unit carries over what recipes and snacks wrote in the old one", () => {
  const r = setOwnUnit(plan(), cebolla, "g")
  if (!r.ok) return expect.unreachable(r.error.join())
  expect(r.value.ingredients[cebolla]).toMatchObject({
    unit: "g",
    units: [{ name: "u", grams: 150 }],
  })
  expect(r.value.recipes[0]?.ingredients[1]).toEqual({ ingredient: cebolla, amount: 300 })
  expect(r.value.snacks.owner[1]).toEqual([{ ingredient: cebolla, amount: 150 }])
})

test("a unit a recipe writes cannot lose its grams", () => {
  const p = plan()
  const food = p.ingredients[lenteja]
  if (food?.kind !== "food") return expect.unreachable()
  const bare = setUnits(p, lenteja, { ...food, unit: "paq", units: [] })
  expect(bare).toEqual({ ok: false, error: ["Guiso"] })
})
