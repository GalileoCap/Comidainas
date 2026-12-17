// What the exported file promises: it comes back whole, and a broken one is refused with where it breaks.
import { describe, expect, test } from "vitest"
import { mealAt, sidesOf } from "./batches"
import { addDays, parseDay } from "./days"
import { decodeExport, exportPlan } from "./document"
import { accompany, addCooking, order, setEaters } from "./edits"
import { emptyPlan, ingredientId, type Plan, plates, recipeId } from "./model"
import { saveRecipe } from "./recipes"
import { share } from "./share"

const MON = parseDay("2026-12-14")

function full(): Plan {
  if (!MON.ok) return expect.unreachable()
  const saved = saveRecipe(
    {
      ...emptyPlan("t"),
      ingredients: {
        [ingredientId("huevo")]: {
          kind: "food",
          name: "Huevos",
          unit: "u",
          grams: 50,
          units: [{ name: "maple", grams: 1500 }],
          buyIn: "maple",
          keepsDays: 21,
          nutrition: {
            group: "egg",
            fdc: 171287,
            state: "raw",
            per100g: { kcal: 143, protein: 12.6, fiber: 0, sodium: 142 },
          },
        },
        [ingredientId("sal")]: { kind: "spice", name: "Sal" },
      },
    },
    {
      name: "Tarta",
      kind: "meal",
      category: "Tartas",
      liking: 3,
      plates: plates(6),
      keepsDays: 3,
      ingredients: [
        { ingredient: ingredientId("huevo"), amount: 200, unit: "g" },
        {
          ingredient: null,
          key: ingredientId("+2"),
          amount: 2,
          proposed: { name: "acelga", spice: false, unit: "atado", keepsDays: 4 },
        },
      ],
      steps: [
        {
          text: "Hornear",
          minutes: 40,
          passive: true,
          after: [],
          utensils: ["molde"],
          ahead: { min: 0, max: 2 },
          ingredients: [ingredientId("huevo")],
        },
      ],
    },
    null,
  )
  if (!saved.ok) return expect.unreachable(saved.error.join())
  const [rid, p] = saved.value
  const saved2 = saveRecipe(
    p,
    {
      name: "Tequeños",
      kind: "order",
      category: "Para picar",
      liking: 3,
      plates: plates(1),
      keepsDays: 1,
      ingredients: [],
      steps: [],
    },
    null,
  )
  if (!saved2.ok) return expect.unreachable(saved2.error.join())
  const [tequenos, withOrder] = saved2.value
  const saved3 = saveRecipe(
    withOrder,
    {
      name: "Ensalada",
      kind: "meal",
      side: true,
      category: "Ensaladas",
      liking: 2,
      plates: plates(4),
      keepsDays: 2,
      ingredients: [],
      steps: [],
    },
    null,
  )
  if (!saved3.ok) return expect.unreachable(saved3.error.join())
  const [ensalada, withSide] = saved3.value
  let out = share(addCooking(withSide, rid, MON.value))
  out = addCooking(out, ensalada, MON.value)
  const side = out.cookings.find((c) => c.recipe === ensalada)
  if (!side) return expect.unreachable("the salad is cooked")
  out = accompany(out, MON.value, "lunch", side.id, 4)
  out = setEaters(
    setEaters(out, MON.value, "dinner", { owner: "out", partner: "out", guests: 0 }),
    MON.value,
    "lunch",
    {
      owner: "home",
      partner: "vianda",
      guests: 1,
    },
  )
  out = order(out, addDays(MON.value, 1), "dinner", tequenos)
  out = { ...out, cookings: out.cookings.map((c) => ({ ...c, manual: true as const })) }
  return {
    ...out,
    noShopWeekdays: [2],
    noCookDays: [MON.value],
    people: { owner: { name: "Vos" }, partner: { name: "Lu", vegetarian: true } },
    goals: [{ counts: "category", which: "Tartas", min: 1, source: "owner" }],
    bought: ["2026-12-14|huevo"],
    purchases: { "2026-12-14|huevo": 12 },
    stock: { [ingredientId("huevo")]: { day: MON.value, amount: 4 } },
  }
}

describe("the exported file", () => {
  test("a plan written and read back is the same plan", () => {
    const p = full()
    if (!MON.ok) return expect.unreachable()
    expect(sidesOf(mealAt(p, MON.value, "lunch"))).toHaveLength(1)
    const back = decodeExport(JSON.parse(JSON.stringify(exportPlan(p))))
    expect(back).toEqual({ ok: true, value: p })
  })

  test("a file that is not ours, or of an unknown version, is refused", () => {
    expect(decodeExport([])).toEqual({ ok: false, error: { kind: "not-an-object" } })
    expect(decodeExport({ app: "comidainas", plan: { version: 9 } })).toEqual({
      ok: false,
      error: { kind: "unknown-version", version: "9" },
    })
  })

  test("a wrong field or a dangling reference is refused with where it is", () => {
    const p = full()
    const badDay = { ...p, cookings: p.cookings.map((c) => ({ ...c, day: "2026-02-30" })) }
    expect(decodeExport({ app: "comidainas", plan: badDay })).toEqual({
      ok: false,
      error: { kind: "invalid", at: "cookings[0].day" },
    })
    const dangling = { ...p, cookings: p.cookings.map((c) => ({ ...c, recipe: recipeId("gone") })) }
    expect(decodeExport(exportPlan(dangling))).toEqual({
      ok: false,
      error: { kind: "invalid", at: "cookings[0].recipe" },
    })
    const unweighed = {
      ...p,
      recipes: p.recipes.map((r) => ({
        ...r,
        ingredients: r.ingredients.map((i) => ({ ...i, unit: "atado" })),
      })),
    }
    expect(decodeExport(exportPlan(unweighed))).toEqual({
      ok: false,
      error: { kind: "invalid", at: "recipes[0].ingredients[0].unit" },
    })
  })

  test("a file written before spices, ahead windows, diners by weekday, one of each utensil, the two people, the meal eaten out, the grams of a unit in the nutrition and the device id still reads", () => {
    const old = {
      app: "comidainas",
      plan: {
        ...exportPlan(emptyPlan("t")).plan,
        device: undefined,
        diners: { lunch: 1, dinner: 2 },
        meals: { "2026-12-14|dinner": { where: "out", diners: 2, note: "cumpleaños" } },
        utensils: { sartén: 1, bowl: 2 },
        ingredients: {
          huevo: { name: "Huevo", unit: "u", keepsDays: 14, incomplete: true },
          banana: {
            kind: "food",
            name: "Banana",
            unit: "u",
            keepsDays: 7,
            nutrition: { group: "fruit", gramsPerUnit: 150 },
          },
        },
        recipes: [
          {
            id: "r1",
            name: "Tarta",
            kind: "meal",
            category: "Tarta",
            liking: 3,
            plates: 6,
            keepsDays: 3,
            ingredients: [{ ingredient: "huevo", amount: 3 }],
            steps: [
              {
                text: "Hacer huevo duro",
                minutes: 15,
                passive: true,
                after: "previous",
                utensils: [],
                aheadDays: 10,
                ingredients: ["huevo"],
              },
            ],
          },
        ],
      },
    }
    const back = decodeExport(old)
    if (!back.ok) return expect.unreachable(JSON.stringify(back.error))
    expect(back.value.eaters[3]).toEqual({
      lunch: { owner: "home", partner: "out", guests: 0 },
      dinner: { owner: "home", partner: "home", guests: 0 },
    })
    expect(back.value.ingredients[ingredientId("huevo")]?.kind).toBe("food")
    expect(back.value.ingredients[ingredientId("banana")]).toMatchObject({
      grams: 150,
      nutrition: { group: "fruit" },
    })
    expect(back.value.recipes[0]?.steps[0]?.ahead).toEqual({ min: 0, max: 10 })
    expect(back.value.utensils).toEqual(["bowl", "sartén"])
    expect(back.value.device).toBe("")
    expect(Object.values(back.value.meals)).toEqual([
      { where: "home", eaters: { owner: "out", partner: "out", guests: 0 }, servings: [] },
    ])
  })
})
