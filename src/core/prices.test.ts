// Prices (A46) go wrong without a sign: a price kept in the old unit after the food changes unit,
// a file that names a store it lacks, or a store deleted on one device while the other prices
// something there.
import { expect, test } from "vitest"
import { type Day, parseDay } from "./days"
import { decodeExport } from "./document"
import { boughtKey, emptyPlan, ingredientId, type Plan, storeId } from "./model"
import { paidOn, priceKey, setPaid } from "./prices"
import { changes, FIRST_STAMP, millis, nextStamp, planFrom, planRecords, type Stored } from "./sync"
import { setOwnUnit } from "./unit-edits"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const LENTIL = ingredientId("lenteja")
const COTO = storeId("sa.1")

const PLAN: Plan = {
  ...emptyPlan("a"),
  seq: 1,
  ingredients: { [LENTIL]: { kind: "food", name: "Lenteja", unit: "g", keepsDays: 365 } },
  stores: { [COTO]: { name: "Coto", chain: "coto" } },
  bought: [boughtKey(MON, LENTIL)],
  purchases: { [boughtKey(MON, LENTIL)]: 500 },
}

test("what was paid for a ticked item is kept by its unit, and read back whole", () => {
  const paid = setPaid(PLAN, MON, LENTIL, COTO, 2100)
  expect(paid.prices[priceKey(LENTIL, COTO)]).toEqual({ perUnit: 4.2, day: MON })
  expect(paidOn(paid, MON, LENTIL)).toEqual({ store: COTO, total: 2100 })
})

test("a food counted in kilos instead of grams keeps its price by the kilo", () => {
  const paid = setPaid(PLAN, MON, LENTIL, COTO, 2100)
  const kilos = setOwnUnit(paid, LENTIL, "kg")
  expect(kilos.ok && kilos.value.prices[priceKey(LENTIL, COTO)]?.perUnit).toBeCloseTo(4200)
})

test("a file reads back its stores and prices, and one priced at a store it lacks is refused", () => {
  const paid = setPaid(PLAN, MON, LENTIL, COTO, 2100)
  expect(decodeExport({ app: "comidainas", plan: paid })).toEqual({ ok: true, value: paid })
  const orphan = { ...paid, stores: {} }
  expect(decodeExport({ app: "comidainas", plan: orphan }).ok).toBe(false)
})

test("a store deleted on one device comes back when the other priced something there", () => {
  const paid = setPaid(PLAN, MON, LENTIL, COTO, 2100)
  const records: Record<string, Stored> = Object.fromEntries(
    Object.entries(planRecords(paid)).map(([key, value]) => [
      key,
      { key, value, deleted: false, stamp: FIRST_STAMP },
    ]),
  )
  const later = nextStamp(FIRST_STAMP, millis(1000), "b")
  for (const c of changes(PLAN, { ...PLAN, stores: {} })) records[c.key] = { ...c, stamp: later }
  const built = planFrom(records, "a", 1)
  expect(built.ok && built.value.stores[COTO]?.name).toBe("Coto")
})
