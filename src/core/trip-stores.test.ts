// A trip goes to another store only when that saves more than the owner's threshold (A46), and
// what has no price anywhere goes to the main store. A wrong choice costs money and nothing on the
// screen says so.
import { expect, test } from "vitest"
import { parseDay } from "./days"
import { emptyPlan, ingredientId, type Plan, storeId } from "./model"
import { priceKey } from "./prices"
import type { ShoppingItem } from "./shopping"
import { tripPlan } from "./trip-stores"

const COTO = storeId("sa.1")
const VERDU = storeId("sa.2")
const CHARD = ingredientId("acelga")
const SALT = ingredientId("sal")
const parsed = parseDay("2026-12-14")
const DAY = parsed.ok ? parsed.value : expect.unreachable("day")

const item = (ingredient: ShoppingItem["ingredient"], amount: number): ShoppingItem => ({
  ingredient,
  amount,
  have: 0,
  for: [],
  snacks: false,
  lasting: null,
})

const plan = (chardAtVerdu: number): Plan => ({
  ...emptyPlan("a"),
  extraTrip: 3000,
  stores: { [COTO]: { name: "Coto", main: true }, [VERDU]: { name: "Verdulería" } },
  prices: {
    [priceKey(CHARD, COTO)]: { perUnit: 2000, day: DAY },
    [priceKey(CHARD, VERDU)]: { perUnit: chardAtVerdu, day: DAY },
  },
})

test("another store joins the trip only when it saves more than the threshold", () => {
  const items = [item(CHARD, 4), item(SALT, 1)]
  const near = tripPlan(plan(1500), DAY, items)
  expect(near.stops.map((s) => s.store)).toEqual([COTO])
  const far = tripPlan(plan(1000), DAY, items)
  expect(far.stops.map((s) => [s.store, s.items.map((i) => i.ingredient)])).toEqual([
    [COTO, [SALT]],
    [VERDU, [CHARD]],
  ])
  expect(far.saves).toBe(4000)
  expect(far.unpriced).toBe(1)
})
