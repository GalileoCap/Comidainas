// The chains' prices (A50) go wrong without a sign: a shelf price that overwrote what the owner
// paid, a product the file drops, or a size that stops matching the food's unit makes every trip
// cost what it does not.
import { expect, test } from "vitest"
import { type ChainItem, guessSize, linkProduct, takeChainPrices } from "./chain-prices"
import { type Day, parseDay } from "./days"
import { decodeExport } from "./document"
import { emptyPlan, type Food, ingredientId, type Plan, storeId } from "./model"
import { priceKey, productKey, scalePrices, setPrice } from "./prices"

const day = (s: string): Day => {
  const d = parseDay(s)
  if (!d.ok) return expect.unreachable(s)
  return d.value
}
const MON = day("2026-12-14")
const WED = day("2026-12-16")

const LENTEJA = ingredientId("lenteja")
const COTO = storeId("sa.1")
const DIA = storeId("sa.2")

const FOOD: Food = { kind: "food", name: "Lenteja", unit: "g", keepsDays: 365 }

const PLAN: Plan = {
  ...emptyPlan("a"),
  seq: 2,
  ingredients: { [LENTEJA]: FOOD },
  stores: { [COTO]: { name: "Coto", chain: "coto" }, [DIA]: { name: "Día", chain: "dia" } },
}

const PACK: ChainItem = { id: "00012345", name: "Lentejas Coto 500 Gr", unit: "un", price: 2000 }

const fetched = (price: number) => [
  { ...PACK, price, chain: "coto" as const, fetched: Date.UTC(2026, 11, 16, 12) },
]
const dayOf = (): Day => WED

test("what the owner paid on the day of the fetch or later stays, and an older price gives way", () => {
  const linked = linkProduct(PLAN, LENTEJA, "coto", PACK, 500, MON)
  expect(linked.prices[priceKey(LENTEJA, COTO)]).toEqual({ perUnit: 4, day: MON, chain: true })
  expect(linked.prices[priceKey(LENTEJA, DIA)]).toBeUndefined()

  const paid = setPrice(linked, LENTEJA, COTO, 3, WED)
  expect(takeChainPrices(paid, fetched(2500), dayOf).prices[priceKey(LENTEJA, COTO)]).toEqual({
    perUnit: 3,
    day: WED,
  })
  const paidBefore = setPrice(linked, LENTEJA, COTO, 3, MON)
  expect(takeChainPrices(paidBefore, fetched(2500), dayOf).prices[priceKey(LENTEJA, COTO)]).toEqual(
    { perUnit: 5, day: WED, chain: true },
  )
})

test("a file reads back the products and the prices' marks, and a product of no food is refused", () => {
  const linked = linkProduct(PLAN, LENTEJA, "coto", { ...PACK, promo: "2do al 50%" }, 500, MON)
  const back = decodeExport({ app: "comidainas", plan: linked })
  expect(back.ok && back.value.products).toEqual(linked.products)
  expect(back.ok && back.value.prices).toEqual(linked.prices)
  const orphan = { ...linked, ingredients: {}, prices: {} }
  expect(decodeExport({ app: "comidainas", plan: orphan }).ok).toBe(false)
})

test("a food moved to a unit 1000 times larger keeps what its next fetched price costs", () => {
  const linked = linkProduct(PLAN, LENTEJA, "coto", PACK, 500, MON)
  const inKg = scalePrices(linked, LENTEJA, 1 / 1000)
  expect(inKg.products[productKey(LENTEJA, "coto")]).toMatchObject({ size: 0.5 })
  expect(takeChainPrices(inKg, fetched(2000), dayOf).prices[priceKey(LENTEJA, COTO)]?.perUnit).toBe(
    4000,
  )
})

test("the size is guessed from a kilo, from the weight the name writes, or as one piece", () => {
  expect(guessSize(FOOD, PACK)).toBe(500)
  expect(guessSize(FOOD, { name: "Lenteja suelta", unit: "kg" })).toBe(1000)
  expect(guessSize(FOOD, { name: "Lenteja suelta", unit: "un" })).toBeUndefined()
  const atado: Food = { ...FOOD, unit: "atado", grams: 300 }
  expect(guessSize(atado, { name: "Espinaca congelada x 500 g", unit: "un" })).toBe(1.67)
  expect(guessSize(atado, { name: "Espinaca X Uni", unit: "un" })).toBe(1)
})
