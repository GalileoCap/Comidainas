// What a store's promos by quantity and by card cost a stop (A53, docs/plan-precios.md, 6g). A
// wrong count costs money, and nothing on the screen shows it.
import { expect, test } from "vitest"
import { parseDay } from "./days"
import {
  type ChainDiscount,
  emptyPlan,
  type Food,
  ingredientId,
  type Plan,
  type Price,
  paymentId,
  storeId,
} from "./model"
import { priceKey } from "./prices"
import type { ShoppingItem } from "./shopping"
import { tripPlan } from "./trip-stores"

const COTO = storeId("sa.1")
const PASTA = ingredientId("fideos")
const parsed = parseDay("2026-12-14")
const MONDAY = parsed.ok ? parsed.value : expect.unreachable("day")

const item = (amount: number): ShoppingItem => ({
  ingredient: PASTA,
  amount,
  have: 0,
  for: [],
  snacks: false,
  lasting: null,
})

/** Pasta, by the package, keeping `keepsDays`. */
const pasta = (keepsDays: number): Food => ({
  kind: "food",
  name: "fideos",
  unit: "paquete",
  keepsDays,
})

/** 2000 a package, "2do al 70%": 2 at 35 % less. */
const TWO_FOR: Price = {
  perUnit: 2000,
  day: MONDAY,
  chain: true,
  deal: { amount: 2, percent: 35 },
}

const plan = (price: Price, keepsDays = 365, patch: Partial<Plan> = {}): Plan => ({
  ...emptyPlan("a"),
  ingredients: { [PASTA]: pasta(keepsDays) },
  stores: { [COTO]: { name: "Coto", chain: "coto", main: true } },
  prices: { [priceKey(PASTA, COTO)]: price },
  ...patch,
})

const stop = (p: Plan, amount: number) => tripPlan(p, MONDAY, [item(amount)]).stops[0]

test("a promo by quantity counts in whole sets, and the trip takes the set when the food keeps", () => {
  // 3 that spoil: one set at 2600 and one at 2000.
  expect(stop(plan(TWO_FOR, 3), 3)?.total).toBeCloseTo(4600)
  expect(stop(plan(TWO_FOR, 3), 1)?.items[0]?.amount).toBe(1)
  // 1 that keeps: the trip takes 2, one for the stock, and the set costs 2600.
  const kept = stop(plan(TWO_FOR), 1)
  expect(kept?.items[0]?.amount).toBe(2)
  expect(kept?.items[0]?.extra).toBe(1)
  expect(kept?.total).toBeCloseTo(2600)
})

test("a promo that needs the chain's card counts only with the card ticked", () => {
  const card: Price = { perUnit: 1800, list: 2000, day: MONDAY, chain: true, card: "Mi Carrefour" }
  const owned = { payments: { [paymentId("pa.2")]: { name: "mi carrefour" } } }
  expect(stop(plan(card), 2)?.total).toBeCloseTo(4000)
  expect(stop(plan(card, 365, owned), 2)?.total).toBeCloseTo(3600)
  const dealCard: Price = { ...TWO_FOR, deal: { amount: 2, percent: 35, card: "Mi Carrefour" } }
  expect(stop(plan(dealCard), 2)?.total).toBeCloseTo(4000)
  expect(stop(plan(dealCard, 365, owned), 2)?.total).toBeCloseTo(2600)
})

test("a store whose promos stand alone counts the larger of the promo and the payment's", () => {
  const twenty: ChainDiscount = {
    chain: "coto",
    title: "20% con Naranja X",
    payments: ["Naranja X"],
    weekdays: [1],
    percent: 20,
    stacks: true,
    except: [],
  }
  const paying = {
    payments: { [paymentId("pa.2")]: { name: "Naranja X" } },
    chainDiscounts: { "coto:1": twenty },
  }
  // 2 at 2600 with the promo, 3200 with the 20 %: the promo wins, and the 20 % saves nothing.
  const alone = stop(plan({ ...TWO_FOR, alone: true }, 365, paying), 2)
  expect(alone?.total).toBeCloseTo(2600)
  expect(alone?.discount).toBeUndefined()
  // Stacking, the 20 % takes 520 more off the 2600.
  expect(stop(plan(TWO_FOR, 365, paying), 2)?.total).toBeCloseTo(2080)
})
