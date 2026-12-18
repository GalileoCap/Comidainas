// What a chain's discount takes off a stop (A52, docs/plan-precios.md, 6f). A wrong count costs
// money, and nothing on the screen shows it.
import { expect, test } from "vitest"
import { parseDay } from "./days"
import { awaitsDiscounts, gainedChain } from "./discounts"
import { type ChainDiscount, emptyPlan, ingredientId, type Plan, paymentId, storeId } from "./model"
import { priceKey } from "./prices"
import type { ShoppingItem } from "./shopping"
import { tripPlan } from "./trip-stores"

const CARREFOUR = storeId("sa.1")
const CHARD = ingredientId("acelga")
const MILK = ingredientId("leche")
const parsed = parseDay("2026-12-14")
const MONDAY = parsed.ok ? parsed.value : expect.unreachable("day")

const item = (ingredient: ShoppingItem["ingredient"], amount: number): ShoppingItem => ({
  ingredient,
  amount,
  have: 0,
  for: [],
  snacks: false,
  lasting: null,
})

/** 4 of chard at 2000 on the shelf, 2500 before its shelf discount, and 2 of milk at 1000. */
const ITEMS = [item(CHARD, 4), item(MILK, 2)]

const NARANJA: ChainDiscount = {
  chain: "carrefour",
  title: "30% con Naranja X",
  payments: ["Naranja X"],
  weekdays: [1],
  percent: 30,
  stacks: false,
  except: [],
}

const plan = (d: ChainDiscount, patch: Partial<Plan> = {}): Plan => ({
  ...emptyPlan("a"),
  stores: { [CARREFOUR]: { name: "Carrefour", chain: "carrefour", main: true, format: "market" } },
  prices: {
    [priceKey(CHARD, CARREFOUR)]: { perUnit: 2000, list: 2500, day: MONDAY, chain: true },
    [priceKey(MILK, CARREFOUR)]: { perUnit: 1000, day: MONDAY, chain: true },
  },
  payments: { [paymentId("pa.2")]: { name: "naranja x" } },
  chainDiscounts: { "carrefour:7": d },
  ...patch,
})

const saved = (p: Plan): number | undefined => tripPlan(p, MONDAY, ITEMS).stops[0]?.discount?.saves

test("a discount that does not stack takes its percent of the list price, under the shelf's", () => {
  // Chard: 2500 less 30% is 1750, 250 under the shelf, by 4. Milk: 300 off, by 2.
  expect(saved(plan(NARANJA))).toBeCloseTo(1600)
  expect(saved(plan({ ...NARANJA, stacks: true }))).toBeCloseTo(3000)
  expect(tripPlan(plan(NARANJA), MONDAY, ITEMS).stops[0]?.discount?.payment).toBe("naranja x")
})

test("a chain's discount counts paying a way ticked, switched on, in its stores, over its least", () => {
  expect(saved(plan(NARANJA, { payments: {} }))).toBeUndefined()
  expect(saved(plan(NARANJA, { discountsOff: { "carrefour:7": true } }))).toBeUndefined()
  expect(saved(plan({ ...NARANJA, formats: ["hyper"] }))).toBeUndefined()
  expect(saved(plan({ ...NARANJA, min: 20000 }))).toBeUndefined()
  expect(saved(plan({ ...NARANJA, min: 10000 }))).toBeCloseTo(1600)
})

test("a store of a new chain, or a chain the server has not read yet, makes the app ask", () => {
  const none = plan(NARANJA, { chainDiscounts: {} })
  const withDia = {
    ...none,
    stores: { ...none.stores, [storeId("sa.2")]: { name: "Día", chain: "dia" as const } },
  }
  expect(gainedChain(none, withDia)).toBe(true)
  expect(gainedChain(withDia, none)).toBe(false)
  expect(awaitsDiscounts(none)).toBe(true)
  expect(awaitsDiscounts(plan(NARANJA))).toBe(false)
  expect(awaitsDiscounts(plan(NARANJA, { stores: withDia.stores }))).toBe(true)
})
