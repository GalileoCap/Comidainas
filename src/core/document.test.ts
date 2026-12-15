// What the exported file promises: it comes back whole, and a broken one is refused with where it breaks.
import { describe, expect, test } from "vitest"
import { parseDay } from "./days"
import { decodeExport, exportPlan } from "./document"
import { addCooking, eatOut, setDiners } from "./edits"
import { emptyPlan, ingredientId, type Plan, plates, recipeId } from "./model"
import { saveRecipe } from "./recipes"
import { share } from "./share"

const MON = parseDay("2026-12-14")

function full(): Plan {
  if (!MON.ok) return expect.unreachable()
  const [rid, p] = saveRecipe(
    {
      ...emptyPlan(),
      ingredients: { [ingredientId("huevo")]: { name: "Huevos", unit: "u", keepsDays: 21 } },
    },
    {
      name: "Tarta",
      kind: "meal",
      category: "Tartas",
      liking: 3,
      plates: plates(6),
      keepsDays: 3,
      ingredients: [
        { ingredient: ingredientId("huevo"), amount: 4 },
        { ingredient: null, amount: 2, proposed: { name: "acelga", unit: "atado", keepsDays: 4 } },
      ],
      steps: [
        {
          text: "Hornear",
          minutes: 40,
          passive: true,
          after: [],
          utensils: ["molde"],
          aheadDays: 0,
          ingredients: [ingredientId("huevo")],
        },
      ],
    },
    null,
  )
  let out = share(addCooking(p, rid, MON.value))
  out = setDiners(eatOut(out, MON.value, "dinner"), MON.value, "lunch", 3)
  return {
    ...out,
    noShopWeekdays: [2],
    noCookDays: [MON.value],
    goals: [{ counts: "category", which: "Tartas", min: 1, source: "owner" }],
    bought: ["2026-12-14|huevo"],
  }
}

describe("the exported file", () => {
  test("a plan written and read back is the same plan", () => {
    const p = full()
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
  })
})
