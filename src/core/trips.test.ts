// A discount moves a purchase to its day, a trip more only when it saves more than the owner's
// threshold, and a cap counts across the trips of its month (A49). A wrong choice costs money and
// the screen shows nothing wrong.
import { expect, test } from "vitest"
import { type Day, parseDay } from "./days"
import { addCooking } from "./edits"
import {
  type Discount,
  discountId,
  emptyPlan,
  ingredientId,
  NOT_AHEAD,
  type Plan,
  paymentId,
  plates,
  recipeId,
  storeId,
} from "./model"
import { priceKey } from "./prices"
import { tripPlan } from "./trip-stores"
import { trips } from "./trips"

const day = (s: string): Day => {
  const d = parseDay(s)
  return d.ok ? d.value : expect.unreachable(s)
}
const SUN = day("2026-12-13")
const MON = day("2026-12-14")
const THU = day("2026-12-17")

const COTO = storeId("s1")
const ICBC = paymentId("p1")
const RICE = ingredientId("arroz")
const CHARD = ingredientId("acelga")
const MONDAYS: Discount = { where: { store: COTO }, weekdays: [1], payment: ICBC, percent: 30 }

/** Rice that keeps three weeks and chard that keeps a day, both for a cooking on Thursday. */
function plan(ricePrice: number, discount: Discount): Plan {
  const p: Plan = {
    ...emptyPlan("t"),
    ingredients: {
      [RICE]: { kind: "food", name: "arroz", unit: "u", keepsDays: 21 },
      [CHARD]: { kind: "food", name: "acelga", unit: "u", keepsDays: 1 },
    },
    recipes: [
      {
        id: recipeId("r"),
        name: "r",
        kind: "meal",
        category: "r",
        liking: 2,
        plates: plates(2),
        keepsDays: 1,
        ingredients: [
          { ingredient: RICE, amount: 1 },
          { ingredient: CHARD, amount: 1 },
        ],
        steps: [
          {
            text: "hacer",
            minutes: 10,
            passive: false,
            after: "previous",
            utensils: [],
            ahead: NOT_AHEAD,
            ingredients: [],
          },
        ],
      },
    ],
    stores: { [COTO]: { name: "Coto", main: true } },
    prices: {
      [priceKey(RICE, COTO)]: { perUnit: ricePrice, day: SUN },
      [priceKey(CHARD, COTO)]: { perUnit: 1000, day: SUN },
    },
    extraTrip: 3000,
    payments: { [ICBC]: { name: "ICBC" } },
    discounts: { [discountId("d1")]: discount },
  }
  return addCooking(p, recipeId("r"), THU)
}

const onDays = (p: Plan): readonly (readonly [Day, readonly string[]])[] =>
  [...trips(p, SUN).trips].map(([d, items]) => [d, items.map((i) => i.ingredient)])

test("a discount day gets one trip more only when it saves more than the threshold", () => {
  expect(onDays(plan(5000, MONDAYS))).toEqual([[THU, [RICE, CHARD]]])
  expect(onDays(plan(20000, MONDAYS))).toEqual([
    [MON, [RICE]],
    [THU, [CHARD]],
  ])
})

test("a cap by month gives back on a later trip only what the earlier ones left", () => {
  const p = plan(8000, {
    ...MONDAYS,
    weekdays: [1, 4],
    percent: 50,
    cap: { pesos: 5000, per: "month" },
  })
  const item = { ingredient: RICE, amount: 1, have: 0, for: [], snacks: false, lasting: null }
  const first = tripPlan(p, MON, [item])
  const second = tripPlan(p, THU, [item], first.used)
  expect([first.total, second.total]).toEqual([4000, 7000])
})
