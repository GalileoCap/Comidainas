// The counted stock (A43): a wrong count buys what is already in the fridge, or leaves a cooking
// without what it needs, and nothing on the screen shows it.
import { expect, test } from "vitest"
import { addDays, type Day, parseDay } from "./days"
import { addCooking } from "./edits"
import {
  boughtKey,
  emptyPlan,
  type Food,
  ingredientId,
  NOT_AHEAD,
  type Plan,
  plates,
  type Recipe,
  recipeId,
} from "./model"
import { shopping } from "./shopping"
import { available, pantry } from "./stock"
import { setStock, toggleBought } from "./stock-edits"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const TUE = addDays(MON, 1)
const WED = addDays(MON, 2)
const THU = addDays(MON, 3)
const FRI = addDays(MON, 4)
const SAT = addDays(MON, 5)

const cebolla = ingredientId("cebolla")
const lenteja = ingredientId("lenteja")
const acelga = ingredientId("acelga")

const food = (name: string, keepsDays: number, more: Partial<Food> = {}): Food => ({
  kind: "food",
  name,
  unit: "u",
  keepsDays,
  ...more,
})

const recipe = (id: string, ingredients: Recipe["ingredients"]): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking: 2,
  plates: plates(2),
  keepsDays: 1,
  ingredients,
  steps: [
    {
      text: "hacer",
      minutes: 10,
      passive: false,
      after: "previous",
      utensils: [],
      ahead: NOT_AHEAD,
      ingredients: [],
    },
  ],
})

function plan(): Plan {
  return {
    ...emptyPlan("t"),
    ingredients: {
      [cebolla]: food("Cebolla", 30),
      [lenteja]: food("Lentejas", 5, {
        unit: "g",
        units: [{ name: "paq", grams: 500 }],
        buyIn: "paq",
      }),
      [acelga]: food("Acelga", 1, { unit: "atado" }),
    },
    recipes: [
      recipe("una", [{ ingredient: cebolla, amount: 1 }]),
      recipe("tres", [{ ingredient: cebolla, amount: 3 }]),
      recipe("guiso", [{ ingredient: lenteja, amount: 300 }]),
      recipe("sopa", [{ ingredient: lenteja, amount: 150 }]),
      recipe("tarta", [{ ingredient: acelga, amount: 1 }]),
    ],
  }
}

const cook = (p: Plan, id: string, ...days: Day[]): Plan =>
  days.reduce((q, d) => addCooking(q, recipeId(id), d), p)

function total(p: Plan, id: typeof cebolla, through: Day): number {
  const lots = pantry(p, through).get(id)
  return lots === undefined ? 0 : lots.reduce((n, l) => n + l.amount, 0)
}

test("ten onions ticked, and three cookings that use one each, leave seven", () => {
  const p = cook(toggleBought(plan(), boughtKey(MON, cebolla), 10), "una", TUE, WED, THU)
  expect(total(p, cebolla, THU)).toBe(7)
})

test("what was bought is not counted once it has gone off", () => {
  const p = toggleBought(plan(), boughtKey(MON, acelga), 3)
  expect(total(p, acelga, MON)).toBe(3)
  expect(pantry(p, TUE).get(acelga)).toEqual([])
})

test("the list buys only what the stock lacks on the day it is used", () => {
  const counted = setStock(plan(), cebolla, MON, 7)
  const covered = cook(counted, "una", TUE, WED, THU, FRI, SAT)
  expect(shopping(covered, TUE).trips.size).toBe(0)
  const short = cook(covered, "tres", addDays(SAT, 1))
  const items = [...shopping(short, TUE).trips.values()].flat()
  expect(items.map((i) => [i.amount, i.have])).toEqual([[1, 2]])
})

test("what rounding up to a whole pack leaves covers a later trip while it keeps", () => {
  // Acelga, which keeps one day, makes a trip on Friday. Saturday's lentils go on it.
  const p = cook(cook(cook(plan(), "guiso", TUE), "tarta", FRI), "sopa", SAT)
  const trips = shopping(p, MON).trips
  expect(trips.get(TUE)?.map((i) => [i.ingredient, i.amount])).toEqual([[lenteja, 500]])
  expect(trips.get(FRI)?.map((i) => [i.ingredient, i.amount, i.have])).toEqual([[acelga, 1, 0]])
})

test("a count made today is what is left at its end: the list starts from it plus today's uses", () => {
  const p = setStock(cook(plan(), "una", MON, MON), cebolla, MON, 3)
  expect(
    available(p, MON)
      .get(cebolla)
      ?.map((l) => l.amount),
  ).toEqual([5])
  const ticked = toggleBought(p, boughtKey(MON, cebolla), 2)
  expect(
    available(ticked, MON)
      .get(cebolla)
      ?.map((l) => l.amount),
  ).toEqual([3])
})
