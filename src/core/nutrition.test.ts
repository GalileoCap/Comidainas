// The week's nutrition is wrong in silence when it miscounts, so its counting rules are held here.
import { expect, test } from "vitest"
import { type Day, parseDay, weekOf } from "./days"
import {
  cookingId,
  DEFAULT_PEOPLE,
  emptyPlan,
  type Ingredient,
  ingredientId,
  type Plan,
  plates,
  type Recipe,
  recipeId,
  withMeal,
} from "./model"
import { weekNutrition } from "./nutrition"
import { cookingToDrop, dailySnack, fixesFor } from "./nutrition-fixes"
import { propose, proposeRecipe } from "./recommend"
import { addDaily } from "./snacks"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const monday = day("2026-12-14")
const week = weekOf(monday)

const recipe = (id: string, ingredients: Recipe["ingredients"]): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking: 2,
  plates: plates(4),
  keepsDays: 1,
  ingredients,
  steps: [],
})

const INGREDIENTS: Readonly<Record<string, Ingredient>> = {
  lenteja: {
    kind: "food",
    name: "Lentejas",
    unit: "g",
    keepsDays: 90,
    nutrition: { group: "legume" },
  },
  lentejaSeca: {
    kind: "food",
    name: "Lentejas secas",
    unit: "g",
    keepsDays: 90,
    nutrition: {
      group: "legume",
      state: "dry",
      per100g: { kcal: 352, protein: 24.6, fiber: 10.7, sodium: 6 },
    },
  },
  arroz: {
    kind: "food",
    name: "Arroz",
    unit: "g",
    keepsDays: 90,
    nutrition: { group: "refinedGrain" },
  },
  carne: {
    kind: "food",
    name: "Carne",
    unit: "g",
    keepsDays: 3,
    nutrition: { group: "redMeat" },
  },
  lechuga: {
    kind: "food",
    name: "Lechuga",
    unit: "g",
    keepsDays: 5,
    nutrition: { group: "veg", veg: "darkGreen" },
  },
  tapas: {
    kind: "food",
    name: "Tapas",
    unit: "paq",
    keepsDays: 9,
    nutrition: { group: "refinedGrain" },
  },
}

const base = (recipes: readonly Recipe[]): Plan => ({
  ...emptyPlan("t"),
  ingredients: Object.fromEntries(
    Object.entries(INGREDIENTS).map(([k, v]) => [ingredientId(k), v]),
  ),
  recipes,
})

/** Monday's lunch served from one cooking of `r`, one plate for one diner. */
const lunchOf = (r: Recipe): Plan => {
  const plan: Plan = {
    ...base([r]),
    cookings: [{ id: cookingId("c1"), recipe: r.id, day: monday, mult: 1 }],
  }
  return withMeal(plan, monday, "lunch", {
    where: "home",
    eaters: { owner: "home", partner: "out", guests: 0 },
    servings: [{ cooking: cookingId("c1"), plates: plates(1) }],
    manual: true,
  })
}

const valueOf = (plan: Plan, key: string): number | null | undefined =>
  weekNutrition(plan, week, { scaled: true, person: "owner" }).metrics.find((m) => m.key === key)
    ?.value

test("the owner's plate brings its share of the recipe: 240 g of lentils in 4 plates is a legume meal", () => {
  const r = recipe("guiso", [{ ingredient: ingredientId("lenteja"), amount: 240 }])
  expect(valueOf(lunchOf(r), "legume")).toBe(1)
})

test("a plate under 50 g of a group does not count as a meal of it", () => {
  const r = recipe("guiso", [{ ingredient: ingredientId("lenteja"), amount: 160 }])
  expect(valueOf(lunchOf(r), "legume")).toBe(0)
})

test("a dry legume counts at its cooked weight: 100 g of dry lentils in 4 plates is a legume meal", () => {
  const r = recipe("guiso", [{ ingredient: ingredientId("lentejaSeca"), amount: 100 }])
  expect(valueOf(lunchOf(r), "legume")).toBe(1)
})

test("the table's nutrients count the weight bought, and a food with no row is named", () => {
  const r = recipe("guiso", [
    { ingredient: ingredientId("lentejaSeca"), amount: 400 },
    { ingredient: ingredientId("arroz"), amount: 400 },
  ])
  const plan = lunchOf(r)
  expect(valueOf(plan, "fiber")).toBe(11)
  expect(valueOf(plan, "protein")).toBe(25)
  expect(weekNutrition(plan, week, { scaled: true, person: "owner" }).untabled).toEqual(["Arroz"])
})

test("a food with no grams for its unit adds nothing and is named as missing", () => {
  const r = recipe("tarta", [{ ingredient: ingredientId("tapas"), amount: 1 }])
  const n = weekNutrition(lunchOf(r), week, { scaled: true, person: "owner" })
  expect(n.metrics.find((m) => m.key === "wholeGrain")?.met).toBeNull()
  expect(n.missing).toEqual(["Tapas"])
})

test("Completar prefers the recipe that raises a nutrition goal below its minimum", () => {
  const plain = recipe("arroz", [{ ingredient: ingredientId("arroz"), amount: 400 }])
  const legume = recipe("guiso", [{ ingredient: ingredientId("lenteja"), amount: 400 }])
  const plan = base([plain, legume])
  const proposed = propose(plan, [monday], day("2026-12-13"))
  expect(proposed.cookings[0]?.recipe).toBe(legume.id)
})

test("a goal is for the meals counted: one lunch of the week's 14 asks 3/14 of the legume meals", () => {
  const plan = lunchOf(recipe("guiso", [{ ingredient: ingredientId("lenteja"), amount: 240 }]))
  const legume = (scaled: boolean) =>
    weekNutrition(plan, week, { scaled, person: "owner" }).metrics.find((m) => m.key === "legume")
  expect(legume(true)).toMatchObject({ min: 0.2, met: true })
  expect(legume(false)).toMatchObject({ min: 3, met: false })
})

const protein = (plan: Plan, scaled: boolean) =>
  weekNutrition(plan, week, { scaled, person: "owner" }).metrics.find((m) => m.key === "protein")

test("protein asks 0.8 g per kg a day once the weight is loaded, and has no goal before", () => {
  const guiso = recipe("guiso", [{ ingredient: ingredientId("lentejaSeca"), amount: 400 }])
  const plan = lunchOf(guiso)
  expect(protein(plan, false)).toMatchObject({ value: 25, met: null })
  const weighed: Plan = { ...plan, people: { ...plan.people, owner: { name: "Vos", weight: 70 } } }
  expect(protein(weighed, false)).toMatchObject({ min: 392, met: false })
  expect(protein(weighed, true)).toMatchObject({ min: 28, met: false })
})

test("a vegetarian's week asks twice the legumes, shows no meat, and Completar proposes no meat", () => {
  const meat = recipe("bife", [{ ingredient: ingredientId("carne"), amount: 800 }])
  const plain = recipe("arroz", [{ ingredient: ingredientId("arroz"), amount: 400 }])
  const plan: Plan = {
    ...base([meat, plain]),
    people: { ...DEFAULT_PEOPLE, owner: { name: "Vos", vegetarian: true } },
  }
  const n = weekNutrition(plan, week, { scaled: false, person: "owner" })
  expect(n.metrics.find((m) => m.key === "legume")?.min).toBe(6)
  expect(n.metrics.map((m) => m.key)).not.toContain("redMeat")
  const proposed = propose(plan, [monday], day("2026-12-13"))
  expect(proposed.cookings.map((c) => c.recipe)).not.toContain(meat.id)
})

test("Completar adds the side that brings vegetables while the week is short of them, and no side without them", () => {
  const plain = recipe("arroz", [{ ingredient: ingredientId("arroz"), amount: 400 }])
  const salad: Recipe = {
    ...recipe("ensalada", [{ ingredient: ingredientId("lechuga"), amount: 640 }]),
    side: true,
  }
  const bread: Recipe = {
    ...recipe("pan", [{ ingredient: ingredientId("arroz"), amount: 200 }]),
    side: true,
  }
  const proposed = propose(base([plain, salad, bread]), week, day("2026-12-13"))
  const recipes = proposed.cookings.map((c) => c.recipe)
  expect(recipes).toContain(salad.id)
  expect(recipes).not.toContain(bread.id)
})

/** What fixes the owner's metric `key`. */
const fix = (p: Plan, key: string) => {
  const n = weekNutrition(p, week, { scaled: true, person: "owner" })
  const m = n.metrics.find((x) => x.key === key)
  return m
    ? fixesFor(p, n, m, "owner", { days: week, today: day("2026-12-13") }).recipes
    : expect.unreachable(key)
}

test("a metric off its goal names its fix: the legume recipes when short, none with meat for a vegetarian, and the week's meat when over", () => {
  const meat = recipe("bife", [{ ingredient: ingredientId("carne"), amount: 800 }])
  const stew = recipe("guiso", [
    { ingredient: ingredientId("lenteja"), amount: 400 },
    { ingredient: ingredientId("carne"), amount: 400 },
  ])
  const lentils = recipe("lentejas", [{ ingredient: ingredientId("lenteja"), amount: 240 }])
  const plain = recipe("arroz", [{ ingredient: ingredientId("arroz"), amount: 400 }])
  const plan: Plan = { ...lunchOf(meat), recipes: [meat, stew, lentils, plain] }
  expect(fix(plan, "legume")).toEqual([stew.id, lentils.id])
  expect(fix(plan, "redMeat")).toEqual([meat.id])
  const vegetarian = {
    ...plan,
    people: { ...DEFAULT_PEOPLE, owner: { name: "Vos", vegetarian: true as const } },
  }
  expect(fix(vegetarian, "legume")).toEqual([lentils.id])
})

test("Sumá proposes a side on a day where it goes beside a dish, which Completar never proposes", () => {
  const meat = recipe("bife", [{ ingredient: ingredientId("carne"), amount: 800 }])
  const salad: Recipe = {
    ...recipe("ensalada", [{ ingredient: ingredientId("lenteja"), amount: 240 }]),
    side: true,
  }
  const plan: Plan = { ...lunchOf(meat), recipes: [meat, salad] }
  const next = proposeRecipe(plan, [monday], day("2026-12-13"), salad)
  const added = next?.cookings.find((c) => c.recipe === salad.id)
  expect(added).toMatchObject({ day: monday, proposal: {} })
})

test("Sacá takes out a cooking not cooked yet, never one already cooked", () => {
  const meat = recipe("bife", [{ ingredient: ingredientId("carne"), amount: 800 }])
  const plan: Plan = {
    ...lunchOf(meat),
    cookings: [
      { id: cookingId("c1"), recipe: meat.id, day: monday, mult: 1 },
      { id: cookingId("c2"), recipe: meat.id, day: day("2026-12-17"), mult: 1 },
    ],
  }
  expect(cookingToDrop(plan, week, day("2026-12-15"), meat.id)).toBe("c2")
  expect(cookingToDrop(plan, week, day("2026-12-18"), meat.id)).toBeNull()
})

test("Sumá names only recipes with room after today, those the week cooks last, and says when none has room", () => {
  const meat = recipe("bife", [{ ingredient: ingredientId("carne"), amount: 800 }])
  const lentils = recipe("lentejas", [{ ingredient: ingredientId("lenteja"), amount: 240 }])
  const chickpeas = recipe("garbanzos", [{ ingredient: ingredientId("lenteja"), amount: 240 }])
  const plan: Plan = { ...lunchOf(meat), recipes: [meat, lentils, chickpeas] }
  const legume = (p: Plan, today: Day) => {
    const n = weekNutrition(p, [monday], { scaled: true, person: "owner" })
    const m = n.metrics.find((x) => x.key === "legume")
    return m ? fixesFor(p, n, m, "owner", { days: [monday], today }) : expect.unreachable("legume")
  }
  expect(legume(plan, day("2026-12-13"))).toEqual({
    recipes: [lentils.id, chickpeas.id],
    noRoom: false,
  })
  expect(legume(plan, monday)).toEqual({ recipes: [], noRoom: true })
  const cooked: Plan = {
    ...plan,
    cookings: [...plan.cookings, { id: cookingId("c2"), recipe: lentils.id, day: monday, mult: 1 }],
  }
  expect(legume(cooked, day("2026-12-13")).recipes).toEqual([chickpeas.id, lentils.id])
})

test("between meals counts every day whatever the meals were, and blended fruit one portion a day at most", () => {
  const manzana = ingredientId("manzana")
  const licuado: Recipe = {
    ...recipe("licuado", [{ ingredient: manzana, amount: 480 }]),
    kind: "snack",
    blended: true,
  }
  const plan: Plan = {
    ...base([licuado]),
    ingredients: {
      ...base([]).ingredients,
      [manzana]: {
        kind: "food",
        name: "Manzana",
        unit: "g",
        keepsDays: 9,
        nutrition: { group: "fruit" },
      },
    },
    snacks: {
      ...emptyPlan("t").snacks,
      owner: {
        0: [],
        1: [{ ingredient: manzana, amount: 160 }],
        2: [],
        3: [],
        4: [],
        5: [],
        6: [],
      },
    },
    daySnacks: {
      [`${monday}|owner`]: [
        { ingredient: manzana, amount: 160 },
        { recipe: licuado.id, portions: 2 },
      ],
    },
  }
  // Monday: 2 portions of whole fruit and a smoothie of 3 portions that counts 1. No meal is eaten.
  expect(valueOf(plan, "fruit")).toBe(3)
})

const fruit = (name: string): Ingredient => ({
  kind: "food",
  name,
  unit: "u",
  grams: 150,
  keepsDays: 7,
  nutrition: { group: "fruit" },
})

test("Sumá of fruit adds a portion a day of the fruit the person already eats between meals", () => {
  const banana = ingredientId("banana")
  const plan: Plan = {
    ...base([]),
    ingredients: { [ingredientId("anana")]: fruit("Ananá"), [banana]: fruit("Banana") },
    snacks: {
      ...emptyPlan("t").snacks,
      owner: { ...emptyPlan("t").snacks.owner, 3: [{ ingredient: banana, amount: 1 }] },
    },
  }
  const snack = dailySnack(plan, "owner", "fruit")
  expect(snack).toEqual({ ingredient: banana, amount: 1 })
  if (!snack) return
  const next = addDaily(plan, "owner", snack, monday)
  expect(next.snacks.owner[1]).toEqual([{ ingredient: banana, amount: 1 }])
  expect(next.snacks.owner[3]).toEqual([{ ingredient: banana, amount: 2 }])
})
