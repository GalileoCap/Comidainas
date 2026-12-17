// The two people (A34) change what the share serves and whose week a meal counts in: a mistake
// would serve meat to a vegetarian or measure the wrong person, in silence.
import { expect, test } from "vitest"
import { mealAt } from "./batches"
import { type Day, parseDay, WEEK, weekOf } from "./days"
import { addCooking, setEaters } from "./edits"
import {
  emptyPlan,
  ingredientId,
  type Plan,
  plates,
  type Recipe,
  recipeId,
  withMeal,
} from "./model"
import { weekNutrition } from "./nutrition"
import { setUsualEaters } from "./settings"
import { share } from "./share"
import { setUsualDays, snacksOn, usualItems } from "./snacks"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const monday = day("2026-12-14")
const tuesday = day("2026-12-15")

const recipe = (id: string, ingredient: string): Recipe => ({
  id: recipeId(id),
  name: id,
  kind: "meal",
  category: id,
  liking: 2,
  plates: plates(4),
  keepsDays: 3,
  ingredients: [{ ingredient: ingredientId(ingredient), amount: 400 }],
  steps: [],
})
const bife = recipe("bife", "carne")
const guiso = recipe("guiso", "lenteja")

/** The owner and a vegetarian partner who lunches at work, with a meat dish and a legume one. */
const plan: Plan = {
  ...emptyPlan("t"),
  people: { owner: { name: "Vos" }, partner: { name: "Ella", vegetarian: true } },
  ingredients: {
    [ingredientId("carne")]: {
      kind: "food",
      name: "Carne",
      unit: "g",
      keepsDays: 3,
      nutrition: { group: "redMeat" },
    },
    [ingredientId("lenteja")]: {
      kind: "food",
      name: "Lentejas",
      unit: "g",
      keepsDays: 90,
      nutrition: { group: "legume" },
    },
  },
  recipes: [bife, guiso],
}

test("the share serves no meat where the vegetarian eats, and the owner's lunch alone takes it", () => {
  const p = share(addCooking(addCooking(plan, bife.id, monday), guiso.id, monday))
  const served = (d: Day, m: "lunch" | "dinner"): readonly string[] => {
    const e = mealAt(p, d, m)
    return e.where === "home" ? e.servings.map((s) => s.cooking) : []
  }
  const bifeId = p.cookings.find((c) => c.recipe === bife.id)?.id
  for (const d of weekOf(monday).slice(0, 3)) expect(served(d, "dinner")).not.toContain(bifeId)
  expect(served(monday, "lunch")).toContain(bifeId)
})

test("a meal someone takes to work in the morning takes only a dish cooked a day before", () => {
  const away = setEaters(plan, tuesday, "lunch", { owner: "home", partner: "vianda", guests: 0 })
  const p = share(addCooking(away, guiso.id, tuesday))
  const lunch = mealAt(p, tuesday, "lunch")
  expect(lunch.where === "home" && lunch.servings).toEqual([])
})

test("her week counts her dinners and a lunch she skipped, and not the lunches she had out", () => {
  const cooked = addCooking(plan, guiso.id, monday)
  const id = cooked.cookings[0]?.id
  if (!id) return expect.unreachable()
  const p = withMeal(
    setEaters(cooked, monday, "lunch", { owner: "home", partner: "skip", guests: 0 }),
    monday,
    "dinner",
    {
      where: "home",
      eaters: { owner: "home", partner: "home", guests: 0 },
      servings: [{ cooking: id, plates: plates(2) }],
      manual: true,
    },
  )
  const hers = weekNutrition(p, weekOf(monday), { scaled: true, person: "partner" })
  expect(hers.counted).toBe(2)
  expect(hers.unknownMeals).toBe(6)
  expect(hers.metrics.find((m) => m.key === "legume")?.value).toBe(1)
})

test("changing who usually has a meal leaves the past days as they were", () => {
  const next = setUsualEaters(
    plan,
    1,
    "dinner",
    { owner: "home", partner: "skip", guests: 0 },
    tuesday,
  )
  expect(mealAt(next, monday, "dinner").eaters.partner).toBe("home")
  expect(mealAt(next, day("2026-12-21"), "dinner").eaters.partner).toBe("skip")
})

test("a usual snack taken off a weekday leaves that weekday's others, and the past as it was", () => {
  const banana = { ingredient: ingredientId("banana"), amount: 1 }
  const nueces = { ingredient: ingredientId("nueces"), amount: 30 }
  let p = setUsualDays(plan, "owner", banana, WEEK, monday)
  p = setUsualDays(p, "owner", nueces, [2], monday)
  p = setUsualDays(p, "owner", banana, [1, 3], tuesday)
  expect(snacksOn(p, monday, "owner")).toEqual([banana])
  expect(snacksOn(p, tuesday, "owner")).toEqual([nueces])
  expect(usualItems(p, "owner").map((i) => i.days)).toEqual([[1, 3], [2]])
})
