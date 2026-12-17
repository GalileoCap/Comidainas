// Sync loses nothing: a plan split into records builds back whole, a deletion crossed with an edit
// on another device keeps both, and the clock orders a device's change after what it has seen.
import { describe, expect, test } from "vitest"
import { type Day, parseDay } from "./days"
import {
  cookingId,
  emptyPlan,
  ingredientId,
  type MealEntry,
  mealKey,
  NOT_AHEAD,
  type Plan,
  plates,
  recipeId,
} from "./model"
import {
  changes,
  FIRST_STAMP,
  millis,
  newer,
  nextStamp,
  planFrom,
  planRecords,
  type Stamp,
  type Stored,
} from "./sync"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const LENTIL = ingredientId("lenteja")
const STEW = recipeId("ra.1")
const POT = cookingId("ca.2")
const DINNER: MealEntry = {
  where: "home",
  eaters: { owner: "home", partner: "home", guests: 0 },
  servings: [{ cooking: POT, plates: plates(2) }],
}

const PLAN: Plan = {
  ...emptyPlan("a"),
  seq: 2,
  ingredients: { [LENTIL]: { kind: "food", name: "Lenteja", unit: "g", keepsDays: 365 } },
  recipes: [
    {
      id: STEW,
      name: "Guiso",
      kind: "meal",
      category: "guiso",
      liking: 2,
      plates: plates(4),
      keepsDays: 3,
      ingredients: [{ ingredient: LENTIL, amount: 300 }],
      steps: [
        {
          text: "hervir",
          minutes: 40,
          passive: true,
          after: "previous",
          utensils: [],
          ahead: NOT_AHEAD,
          ingredients: [],
        },
      ],
    },
  ],
  cookings: [{ id: POT, recipe: STEW, day: MON, mult: 1 }],
  meals: { [mealKey(MON, "dinner")]: DINNER },
  bought: [`${MON}|${LENTIL}`],
  stock: { [LENTIL]: { day: MON, amount: 500 } },
}

const stamped = (plan: Plan, stamp: Stamp): Record<string, Stored> =>
  Object.fromEntries(
    Object.entries(planRecords(plan)).map(([key, value]) => [
      key,
      { key, value, deleted: false, stamp },
    ]),
  )

const later = nextStamp(FIRST_STAMP, millis(1000), "b")

describe("planFrom", () => {
  test("builds back the plan its records came from, on the device that asks", () => {
    const built = planFrom(stamped(PLAN, FIRST_STAMP), "b", 7)
    expect(built).toEqual({ ok: true, value: { ...PLAN, device: "b", seq: 7 } })
  })

  test("brings back a cooking deleted on one device that a meal on the other still serves", () => {
    const records = stamped(PLAN, FIRST_STAMP)
    const gone = { ...(records[`cookings/${POT}`] as Stored), deleted: true, stamp: later }
    const built = planFrom({ ...records, [gone.key]: gone }, "a", 2)
    expect(built.ok && built.value.cookings.map((c) => c.id)).toEqual([POT])
  })

  test("keeps a deletion nothing names", () => {
    const after: Plan = { ...PLAN, meals: {}, cookings: [] }
    const records = stamped(PLAN, FIRST_STAMP)
    for (const c of changes(PLAN, after)) records[c.key] = { ...c, stamp: later }
    expect(planFrom(records, "a", 2)).toEqual({ ok: true, value: after })
  })
})

describe("the clock", () => {
  test("a device's change after a later stamp from another device is newer than it", () => {
    const seen = nextStamp(FIRST_STAMP, millis(5000), "b")
    const mine = nextStamp(seen, millis(1000), "a")
    const old: Stored = { key: "utensils", value: [], deleted: false, stamp: seen }
    const edit: Stored = { ...old, value: ["olla"], stamp: mine }
    expect(newer(old, edit)).toBe(edit)
    expect(newer(edit, old)).toBe(edit)
  })
})
