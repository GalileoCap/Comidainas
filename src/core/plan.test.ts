// The calculations of docs/design.md, each from the behaviour it describes.
import { describe, expect, test } from "vitest"
import { batches, holes, lost, mealAt } from "./batches"
import { goTo, startSession } from "./cooking-session"
import { type Day, parseDay, weekOf } from "./days"
import { addCooking, eatOut, movePlates, skipCooking } from "./edits"
import { schedule, stepsOfDay } from "./kitchen"
import {
  cookingId,
  diners,
  emptyPlan,
  type Ingredient,
  ingredientId,
  type Plan,
  plates,
  type Recipe,
  recipeId,
  type Step,
} from "./model"
import { readRecipe } from "./recipe-text"
import { reorderSteps } from "./recipes"
import { propose } from "./recommend"
import { share } from "./share"
import { shopping } from "./shopping"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const TUE = day("2026-12-15")
const WED = day("2026-12-16")
const THU = day("2026-12-17")
const SUN = day("2026-12-13")

const step = (text: string, minutes: number, more: Partial<Step> = {}): Step => ({
  text,
  minutes,
  passive: false,
  after: "previous",
  utensils: [],
  aheadDays: 0,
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

const withRecipes = (...rs: Recipe[]): Plan => ({ ...emptyPlan(), recipes: rs })

const cookOn = (plan: Plan, id: string, d: Day): Plan => addCooking(plan, recipeId(id), d)

describe("sharing plates out", () => {
  test("the tart of the design: 1 at lunch, 2 at dinner, and 3 lost when it expires", () => {
    let p = cookOn(withRecipes(recipe("tarta", 6, 3)), "tarta", MON)
    for (const d of [TUE, WED]) p = eatOut(eatOut(p, d, "lunch"), d, "dinner")
    p = share(p)
    const lunch = mealAt(p, MON, "lunch")
    const dinner = mealAt(p, MON, "dinner")
    expect(lunch.where === "home" && lunch.servings.map((s) => s.plates)).toEqual([1])
    expect(dinner.where === "home" && dinner.servings.map((s) => s.plates)).toEqual([2])
    const [tart] = batches(p)
    expect(tart && lost(p, tart)).toBe(3)
  })

  test("a meal takes the batch that expires first, and the smaller one on a tie", () => {
    let p = withRecipes(recipe("larga", 6, 5), recipe("corta", 6, 2), recipe("chica", 2, 2))
    p = cookOn(cookOn(cookOn(p, "larga", MON), "corta", MON), "chica", MON)
    const served = (meal: "lunch" | "dinner"): string[] => {
      const m = mealAt(share(p), MON, meal)
      return m.where === "home"
        ? m.servings.map((s) => String(p.cookings.find((c) => c.id === s.cooking)?.recipe))
        : []
    }
    expect(served("lunch")).toEqual(["chica"])
    expect(served("dinner")).toEqual(["chica", "corta"])
  })

  test("snacks are not shared out", () => {
    const p = share(cookOn(withRecipes(recipe("torta", 10, 5, { kind: "snack" })), "torta", MON))
    expect(holes(p, [MON])).toHaveLength(2)
  })
})

const ing = (keepsDays: number): Ingredient => ({ name: "x", unit: "u", keepsDays })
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
    const soak = step("remojar", 1, { aheadDays: 1, ingredients: [ingredientId("lenteja")] })
    let p: Plan = {
      ...withRecipes(
        recipe("guiso", 8, 4, { ingredients: uses("lenteja"), steps: [soak, step("cocinar", 50)] }),
      ),
      ingredients: { [ingredientId("lenteja")]: ing(1) },
    }
    p = cookOn(p, "guiso", WED)
    expect([...shopping(p, SUN).trips.keys()]).toEqual([TUE])
  })
})

describe("the kitchen", () => {
  test("a passive step runs while the cook does an active one", () => {
    const boil = step("hervir", 10, { passive: true, after: [] })
    const chop = step("picar", 6, { after: [] })
    const p = cookOn(withRecipes(recipe("r", 2, 1, { steps: [boil, chop] })), "r", MON)
    expect(schedule(stepsOfDay(p, MON), p.utensils).total).toBe(10)
  })

  test("a step done ahead falls on its own day, and one cook does one active step at a time", () => {
    const steps = [
      step("cortar", 10, { aheadDays: 1, after: [] }),
      step("picar", 5, { after: [] }),
      step("rehogar", 5),
    ]
    const p = cookOn(withRecipes(recipe("r", 2, 1, { steps })), "r", TUE)
    expect(stepsOfDay(p, MON).map((t) => t.text)).toEqual(["cortar"])
    expect(schedule(stepsOfDay(p, TUE), p.utensils).total).toBe(10)
  })

  test("a utensil with one unit makes two steps wait for each other", () => {
    const pan = { passive: true, after: [] as number[], utensils: ["sartén"] }
    const p = cookOn(
      withRecipes(recipe("r", 2, 1, { steps: [step("a", 10, pan), step("b", 10, pan)] })),
      "r",
      MON,
    )
    expect(schedule(stepsOfDay(p, MON), p.utensils).total).toBe(20)
  })
})

describe("editing the plan", () => {
  test("not cooking on a day moves its cookings to the next day the owner can cook", () => {
    let p = cookOn(withRecipes(recipe("r", 2, 3)), "r", MON)
    p = { ...p, noCookDays: [TUE] }
    const { plan, movedTo } = skipCooking(p, MON)
    expect(movedTo).toBe(WED)
    expect(plan.cookings.map((c) => c.day)).toEqual([WED])
    expect(plan.noCookDays).toEqual([MON, TUE])
  })

  test("moving plates fills the target up to its diners and sends back what it displaced", () => {
    let p = withRecipes(recipe("a", 2, 3), recipe("b", 2, 3))
    p = share(cookOn(cookOn(p, "a", MON), "b", MON))
    const a = cookingId("c1")
    const moved = movePlates(p, { day: MON, meal: "lunch" }, { day: MON, meal: "dinner" }, a)
    expect(moved.ok).toBe(true)
    if (!moved.ok) return
    const lunch = mealAt(moved.value, MON, "lunch")
    const dinner = mealAt(moved.value, MON, "dinner")
    expect(dinner.where === "home" && dinner.servings).toEqual([{ cooking: a, plates: 2 }])
    expect(lunch.where === "home" && lunch.servings).toEqual([
      { cooking: cookingId("c2"), plates: 1 },
    ])
  })

  test("a step removed hands its dependencies on, and none points at a later step", () => {
    const steps = [step("1", 1), step("2", 1), step("3", 1)]
    expect(reorderSteps(steps, [0, 2]).map((s) => s.after)).toEqual([[], [0]])
    expect(reorderSteps(steps, [2, 0, 1]).map((s) => s.after)).toEqual([[], [], [1]])
  })
})

describe("the recommender", () => {
  test("it fills the week's holes after today and gives its reasons", () => {
    const p = withRecipes(recipe("tarta", 6, 3, { liking: 3 }), recipe("guiso", 8, 4))
    const out = propose(p, weekOf(MON), MON)
    expect(out.cookings.length).toBeGreaterThan(0)
    expect(out.cookings.every((c) => c.day > MON && c.proposal !== undefined)).toBe(true)
    expect(out.cookings[0]?.proposal?.reasons[0]).toMatch(/^cubre \d+ platos?$/)
  })

  test("a meal out is not a hole", () => {
    const p = eatOut(
      { ...emptyPlan(), diners: { lunch: diners(1), dinner: diners(2) } },
      MON,
      "lunch",
    )
    expect(holes(p, [MON]).map((h) => h.meal)).toEqual(["dinner"])
  })
})

describe("reading a recipe from text", () => {
  test("name, ingredients by catalog name, new ones, and steps with their data", () => {
    const p: Plan = {
      ...emptyPlan(),
      ingredients: {
        [ingredientId("espinaca")]: { name: "Espinaca", unit: "atado", keepsDays: 3 },
      },
    }
    const { draft, warnings } = readRecipe(
      "Tarta\n- 2 atados de espinaca\n- 200 g queso\n1. Hervir el agua | 10 min | solo | olla grande\n2. Picar, en paralelo",
      p,
    )
    expect(draft.name).toBe("Tarta")
    expect(draft.ingredients).toEqual([
      { ingredient: "espinaca", amount: 2 },
      { ingredient: null, amount: 200, proposed: { name: "Queso", unit: "g", keepsDays: 7 } },
    ])
    expect(draft.steps.map((s) => [s.minutes, s.passive, s.utensils, s.after])).toEqual([
      [10, true, ["olla grande"], "previous"],
      [5, false, [], []],
    ])
    expect(warnings).toEqual(['"queso" es nuevo'])
  })
})

describe("cooking mode", () => {
  test("going back and forth over a passive step keeps one alarm", () => {
    const p = cookOn(
      withRecipes(recipe("r", 2, 1, { steps: [step("hornear", 40, { passive: true })] })),
      "r",
      MON,
    )
    const order = schedule(stepsOfDay(p, MON), p.utensils).placed
    let s = goTo(startSession(), order, 2, 0)
    s = goTo(s, order, 1, 5)
    expect(s.alarms).toHaveLength(0)
    s = goTo(goTo(s, order, 2, 10), order, 2, 20)
    expect(s.alarms).toEqual([{ id: order[0]?.id, text: "hornear", at: 10 + 40 * 60 }])
  })
})
