// The app ties each food to a chain's product by itself (A51). A wrong tie is silent: the list
// prices tomatoes by a jar of sauce, and every choice of store and day follows it.
import { expect, test } from "vitest"
import type { ChainItem } from "./chain-prices"
import { unlinkProduct } from "./chain-prices"
import { emptyPlan, type Food, ingredientId, type Plan, storeId } from "./model"
import { pickProduct, untied } from "./product-match"

const TOMATE: Food = { kind: "food", name: "Tomates", unit: "kg", keepsDays: 7 }
const HUEVO: Food = { kind: "food", name: "Huevo", unit: "un", keepsDays: 21 }

const item = (id: string, name: string, price: number, unit: "kg" | "un" = "un"): ChainItem => ({
  id,
  name,
  unit,
  price,
})

test("a food goes to the product that names it first, not one made of it, the cheapest by its unit", () => {
  const found = [
    item("1", "Salsa de Tomate Arcor 340 g", 900),
    item("2", "Puré de tomate 520 g", 800),
    item("3", "Tomate Cherry x 250 g", 1500),
    item("4", "Tomate Redondo x Kg", 2500, "kg"),
    item("5", "Tomate perita x kg", 2200, "kg"),
    item("6", "Ketchup sabor tomate 500 g", 700),
  ]
  expect(pickProduct(TOMATE, found)).toEqual({ product: found[4], size: 1 })
})

test("a weighed food skips a product whose weight is not written, and nothing that fits is nothing", () => {
  expect(pickProduct(TOMATE, [item("1", "Tomate en rama", 900)])).toBeUndefined()
  expect(pickProduct(TOMATE, [item("1", "Lentejas 500 g", 900)])).toBeUndefined()
  const eggs = [item("1", "Huevos blancos x 12", 4800), item("2", "Huevo de Pascua 100 g", 900)]
  expect(pickProduct(HUEVO, eggs)).toEqual({ product: eggs[0], size: 12 })
})

test("the foods to tie are those with no product at a chain the owner has a store of", () => {
  const tomate = ingredientId("tomate")
  const huevo = ingredientId("huevo")
  const plan: Plan = {
    ...emptyPlan("a"),
    ingredients: {
      [tomate]: TOMATE,
      [huevo]: HUEVO,
      [ingredientId("sal")]: { kind: "spice", name: "Sal" },
    },
    stores: {
      [storeId("s1")]: { name: "Coto", chain: "coto" },
      [storeId("s2")]: { name: "Verdulería" },
    },
  }
  expect(untied(plan)).toEqual([
    [huevo, "coto"],
    [tomate, "coto"],
  ])
  expect(untied(unlinkProduct(plan, tomate, "coto"))).toEqual([[huevo, "coto"]])
})
