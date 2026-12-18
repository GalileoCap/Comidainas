// Discounts (A49) are lost without a sign when a file drops them or when a way to pay deleted on
// one device takes with it a discount the other device just loaded.
import { expect, test } from "vitest"
import { decodeExport } from "./document"
import { discountId, emptyPlan, type Plan, paymentId, storeId } from "./model"
import { changes, FIRST_STAMP, millis, nextStamp, planFrom, planRecords, type Stored } from "./sync"

const COTO = storeId("sa.1")
const ICBC = paymentId("pa.2")
const D1 = discountId("da.3")

const PLAN: Plan = {
  ...emptyPlan("a"),
  seq: 3,
  stores: { [COTO]: { name: "Coto", chain: "coto" } },
  payments: { [ICBC]: { name: "ICBC" } },
}

const WITH_DISCOUNT: Plan = {
  ...PLAN,
  discounts: {
    [D1]: {
      where: { chain: "coto" },
      weekdays: [1],
      payment: ICBC,
      percent: 20,
      cap: { pesos: 5000, per: "month" },
    },
  },
}

test("a file reads back its discounts, and one naming a way to pay it lacks is refused", () => {
  const back = decodeExport({ app: "comidainas", plan: WITH_DISCOUNT })
  expect(back.ok && back.value.discounts).toEqual(WITH_DISCOUNT.discounts)
  const orphan = { ...WITH_DISCOUNT, payments: {} }
  expect(decodeExport({ app: "comidainas", plan: orphan }).ok).toBe(false)
})

test("a way to pay deleted on one device comes back when the other loaded a discount with it", () => {
  const records: Record<string, Stored> = Object.fromEntries(
    Object.entries(planRecords(WITH_DISCOUNT)).map(([key, value]) => [
      key,
      { key, value, deleted: false, stamp: FIRST_STAMP },
    ]),
  )
  const later = nextStamp(FIRST_STAMP, millis(1000), "b")
  for (const c of changes(PLAN, { ...PLAN, payments: {} })) records[c.key] = { ...c, stamp: later }
  const built = planFrom(records, "a", 3)
  expect(built.ok && built.value.payments[ICBC]?.name).toBe("ICBC")
})
