// Shopping trips: an ingredient missing from a trip goes unnoticed until the cooking day, so the
// windows of docs/design.md stay proven.
import { describe, expect, test } from "vitest"
import { type Day, parseDay } from "./days"
import { addCooking } from "./edits"
import {
  emptyPlan,
  type Ingredient,
  ingredientId,
  NOT_AHEAD,
  type Plan,
  plates,
  type Recipe,
  recipeId,
  type Step,
} from "./model"
import { shopping } from "./shopping"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const SUN = day("2026-12-13")
const MON = day("2026-12-14")
const TUE = day("2026-12-15")
const WED = day("2026-12-16")
const THU = day("2026-12-17")

const step = (text: string, minutes: number, more: Partial<Step> = {}): Step => ({
  text,
  minutes,
  passive: false,
  after: "previous",
  utensils: [],
  ahead: NOT_AHEAD,
  ingredients: [],
  ...more,
})

const recipe = (
  id: string,
  yields: number,
  keepsDays: number,
  more: Partial<Recipe> = {},
): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking: 2,
  plates: plates(yields),
  keepsDays,
  ingredients: [],
  steps: [step("hacer", 10)],
  ...more,
})

const withRecipes = (...rs: Recipe[]): Plan => ({ ...emptyPlan("t"), recipes: rs })

const cookOn = (plan: Plan, id: string, d: Day): Plan => addCooking(plan, recipeId(id), d)

const ing = (keepsDays: number): Ingredient => ({ kind: "food", name: "x", unit: "u", keepsDays })
const uses = (id: string): Recipe["ingredients"] => [{ ingredient: ingredientId(id), amount: 1 }]

describe("shopping trips", () => {
  test("one trip covers every window it falls in, on the last day it can", () => {
    let p: Plan = {
      ...withRecipes(
        recipe("a", 2, 1, { ingredients: uses("huevo") }),
        recipe("b", 2, 1, { ingredients: uses("acelga") }),
      ),
      ingredients: { [ingredientId("huevo")]: ing(21), [ingredientId("acelga")]: ing(4) },
    }
    p = cookOn(cookOn(p, "a", MON), "b", THU)
    const trips = shopping(p, SUN).trips
    expect([...trips.keys()]).toEqual([MON])
    expect(trips.get(MON)?.map((i) => i.ingredient)).toEqual(["huevo", "acelga"])
  })

  test("a weekday the owner cannot shop moves the trip earlier, and no day left is reported", () => {
    let p: Plan = {
      ...withRecipes(recipe("a", 2, 1, { ingredients: uses("carne") })),
      ingredients: { [ingredientId("carne")]: ing(1) },
      noShopWeekdays: [2],
    }
    p = cookOn(p, "a", TUE)
    const s = shopping(p, SUN)
    expect(s.trips.size).toBe(0)
    expect(s.unplaceable.map((u) => u.ingredient)).toEqual(["carne"])
  })

  test("a step done ahead brings its ingredient's purchase forward", () => {
    const soak = step("remojar", 1, {
      ahead: { min: 1, max: 1 },
      ingredients: [ingredientId("lenteja")],
    })
    let p: Plan = {
      ...withRecipes(
        recipe("guiso", 8, 4, { ingredients: uses("lenteja"), steps: [soak, step("cocinar", 50)] }),
      ),
      ingredients: { [ingredientId("lenteja")]: ing(1) },
    }
    p = cookOn(p, "guiso", WED)
    expect([...shopping(p, SUN).trips.keys()]).toEqual([TUE])
  })

  test("a step that can go ahead joins the latest earlier cooking in its window, or its own day", () => {
    const boil = step("hervir huevos", 15, {
      ahead: { min: 0, max: 7 },
      ingredients: [ingredientId("huevo")],
    })
    const base: Plan = {
      ...withRecipes(
        recipe("tarta", 6, 3, { ingredients: uses("huevo"), steps: [boil, step("armar", 10)] }),
        recipe("arroz", 2, 1),
      ),
      ingredients: { [ingredientId("huevo")]: ing(1) },
    }
    const alone = cookOn(base, "tarta", THU)
    expect([...shopping(alone, SUN).trips.keys()]).toEqual([THU])
    const joined = cookOn(cookOn(base, "arroz", MON), "tarta", THU)
    expect([...shopping(joined, SUN).trips.keys()]).toEqual([MON])
  })

  test("a spice is never on a trip", () => {
    let p: Plan = {
      ...withRecipes(recipe("a", 2, 1, { ingredients: uses("comino") })),
      ingredients: { [ingredientId("comino")]: { kind: "spice", name: "Comino" } },
    }
    p = cookOn(p, "a", MON)
    expect(shopping(p, SUN).trips.size).toBe(0)
  })
})

test("the list buys the ingredients eaten between meals, a part of a unit as a whole one", () => {
  const banana: Ingredient = { kind: "food", name: "Banana", unit: "u", keepsDays: 5 }
  const half = [{ ingredient: ingredientId("banana"), amount: 0.5 }]
  const plan: Plan = {
    ...emptyPlan("t"),
    ingredients: { [ingredientId("banana")]: banana },
    daySnacks: { [`${TUE}|owner`]: half, [`${WED}|partner`]: half },
  }
  const trips = [...shopping(plan, MON).trips.values()].flat()
  expect(trips).toEqual([
    {
      ingredient: ingredientId("banana"),
      amount: 1,
      have: 0,
      for: [],
      snacks: true,
      lasting: null,
    },
  ])
})

test("a snack recipe eaten between meals buys through its cooking, and nothing without one", () => {
  const licuado = recipe("licuado", 2, 1, { kind: "snack", ingredients: uses("banana") })
  const plan: Plan = {
    ...withRecipes(licuado),
    ingredients: { [ingredientId("banana")]: ing(5) },
    daySnacks: { [`${TUE}|owner`]: [{ recipe: licuado.id, portions: 1 }] },
  }
  expect(shopping(plan, MON).trips.size).toBe(0)
  const cooked = cookOn(plan, "licuado", TUE)
  const trips = [...shopping(cooked, MON).trips.values()].flat()
  expect(trips.map((i) => [i.ingredient, i.amount, i.snacks])).toEqual([["banana", 1, false]])
})
