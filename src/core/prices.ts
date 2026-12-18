// Where the owner shops and what each food last cost there (A46, docs/plan-precios.md).
import type { Day } from "./days"
import {
  boughtKey,
  type Chain,
  type Food,
  type IngredientId,
  ingredientId,
  nextId,
  type Plan,
  type Price,
  type Store,
  type StoreId,
  storeId,
} from "./model"
import { err, ok, type Result } from "./result"

/** A price's key: the ingredient, then the store. A store id has no `|`. */
export const priceKey = (ing: IngredientId, store: StoreId): string => `${ing}|${store}`

/** The ingredient and the store a price's key names. */
export function priceParts(key: string): readonly [IngredientId, StoreId] {
  const at = key.lastIndexOf("|")
  return [ingredientId(key.slice(0, at)), storeId(key.slice(at + 1))]
}

/** The stores, the main one first, then by name. */
export function storesInOrder(plan: Plan): readonly (readonly [StoreId, Store])[] {
  const main = mainStore(plan)
  return Object.entries(plan.stores)
    .map(([k, s]) => [storeId(k), s] as const)
    .toSorted(([a, x], [b, y]) =>
      a === main ? -1 : b === main ? 1 : x.name.localeCompare(y.name, "es"),
    )
}

/** The store that gets what has no price anywhere, if there is any store. */
export function mainStore(plan: Plan): StoreId | undefined {
  const ids = Object.keys(plan.stores).toSorted()
  const marked = ids.find((k) => plan.stores[storeId(k)]?.main)
  const id = marked ?? ids[0]
  return id === undefined ? undefined : storeId(id)
}

/** Why a store's name was refused. */
export type StoreNameError = "blank" | "taken"

function checkName(plan: Plan, name: string, self?: StoreId): StoreNameError | null {
  const n = name.trim()
  if (n === "") return "blank"
  const same = Object.entries(plan.stores).some(
    ([k, s]) => k !== self && s.name.toLocaleLowerCase("es") === n.toLocaleLowerCase("es"),
  )
  return same ? "taken" : null
}

/** A new store. The first one is the main one. */
export function addStore(plan: Plan, name: string): Result<Plan, StoreNameError> {
  const wrong = checkName(plan, name)
  if (wrong !== null) return err(wrong)
  const [id, next] = nextId(plan, "s")
  return ok({ ...next, stores: { ...next.stores, [storeId(id)]: { name: name.trim() } } })
}

export function renameStore(plan: Plan, id: StoreId, name: string): Result<Plan, StoreNameError> {
  const store = plan.stores[id]
  const wrong = checkName(plan, name, id)
  if (wrong !== null) return err(wrong)
  if (store === undefined) return ok(plan)
  return ok({ ...plan, stores: { ...plan.stores, [id]: { ...store, name: name.trim() } } })
}

/** A store of a chain, or of none. */
export function setChain(plan: Plan, id: StoreId, chain: Chain | null): Plan {
  const store = plan.stores[id]
  if (store === undefined) return plan
  const { chain: _gone, ...rest } = store
  return { ...plan, stores: { ...plan.stores, [id]: chain === null ? rest : { ...rest, chain } } }
}

/** One store marked main, and no other. */
export function makeMain(plan: Plan, id: StoreId): Plan {
  const stores = Object.fromEntries(
    Object.entries(plan.stores).map(([k, s]) => {
      const { main: _gone, ...rest } = s
      return [k, k === id ? { ...rest, main: true as const } : rest]
    }),
  )
  return { ...plan, stores }
}

/** A store gone, with its prices. */
export function removeStore(plan: Plan, id: StoreId): Plan {
  const stores = Object.fromEntries(Object.entries(plan.stores).filter(([k]) => k !== id))
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k]) => priceParts(k)[1] !== id),
  )
  return { ...plan, stores, prices }
}

/** What one of a food's unit cost at a store on `day`. */
export const setPrice = (
  plan: Plan,
  ing: IngredientId,
  store: StoreId,
  perUnit: number,
  day: Day,
): Plan => ({ ...plan, prices: { ...plan.prices, [priceKey(ing, store)]: { perUnit, day } } })

export function removePrice(plan: Plan, ing: IngredientId, store: StoreId): Plan {
  const { [priceKey(ing, store)]: _gone, ...prices } = plan.prices
  return { ...plan, prices }
}

/** A food's prices dropped, as when it leaves the catalog. */
export function forgetPrices(plan: Plan, ing: IngredientId): Plan {
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k]) => priceParts(k)[0] !== ing),
  )
  return { ...plan, prices }
}

/** A food's prices for a unit `k` times smaller: each divided by `k`. */
export function scalePrices(plan: Plan, ing: IngredientId, k: number): Plan {
  const prices = Object.fromEntries(
    Object.entries(plan.prices).map(([key, p]) => [
      key,
      priceParts(key)[0] === ing ? { ...p, perUnit: p.perUnit / k } : p,
    ]),
  )
  return { ...plan, prices }
}

/**
 * What one of a food's unit costs for the list before it picks a store for each trip: at the main
 * store, or else the latest price at any store.
 */
export function priceOf(plan: Plan, ing: IngredientId): Price | undefined {
  const main = mainStore(plan)
  const atMain = main === undefined ? undefined : plan.prices[priceKey(ing, main)]
  if (atMain !== undefined) return atMain
  const latest = latestPrice(plan, ing)
  return latest === undefined ? undefined : latest[1]
}

/** A food's latest price, with the store it is from. */
export function latestPrice(plan: Plan, ing: IngredientId): readonly [StoreId, Price] | undefined {
  const hit = Object.entries(plan.prices)
    .filter(([k]) => priceParts(k)[0] === ing)
    .toSorted(([, a], [, b]) => b.day.localeCompare(a.day))[0]
  return hit === undefined ? undefined : [priceParts(hit[0])[1], hit[1]]
}

/** What a list of amounts costs, and how many of them have no price. */
export type Cost = { readonly total: number; readonly unpriced: number }

export function costOf(
  plan: Plan,
  items: readonly { readonly ingredient: IngredientId; readonly amount: number }[],
): Cost {
  let total = 0
  let unpriced = 0
  for (const it of items) {
    const p = priceOf(plan, it.ingredient)
    if (p === undefined) unpriced++
    else total += p.perUnit * it.amount
  }
  return { total, unpriced }
}

/**
 * What a ticked item cost in all at a store, kept as the price of one of its unit from what the
 * tick bought. An item ticked with nothing bought keeps no price.
 */
export function setPaid(
  plan: Plan,
  day: Day,
  ing: IngredientId,
  store: StoreId,
  total: number,
): Plan {
  const bought = plan.purchases[boughtKey(day, ing)]
  if (bought === undefined || bought <= 0) return plan
  return setPrice(plan, ing, store, total / bought, day)
}

/** What was paid for an item ticked on `day`, and where: a price of that food from that day. */
export function paidOn(
  plan: Plan,
  day: Day,
  ing: IngredientId,
): { readonly store: StoreId; readonly total: number } | undefined {
  const bought = plan.purchases[boughtKey(day, ing)]
  if (bought === undefined) return undefined
  const hit = Object.entries(plan.prices).find(
    ([k, p]) => p.day === day && priceParts(k)[0] === ing,
  )
  return hit === undefined
    ? undefined
    : { store: priceParts(hit[0])[1], total: hit[1].perUnit * bought }
}

/**
 * The unit a food's price reads in, and how many of its own unit that is: a food counted in grams
 * is priced by the kilo, one in millilitres by the litre.
 */
export function pricedPer(food: Food): { readonly unit: string; readonly k: number } {
  if (food.unit === "g") return { unit: "kg", k: 1000 }
  if (food.unit === "ml") return { unit: "l", k: 1000 }
  return { unit: food.unit, k: 1 }
}
