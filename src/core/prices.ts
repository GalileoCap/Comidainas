// Where the owner shops and what each food last cost there (A46, docs/plan-precios.md).
import type { Day } from "./days"
import {
  boughtKey,
  CHAINS,
  type Chain,
  type Food,
  type IngredientId,
  ingredientId,
  nextId,
  type Plan,
  type Store,
  type StoreFormat,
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

/** A chain's product's key: the ingredient, then the chain. */
export const productKey = (ing: IngredientId, chain: Chain): string => `${ing}|${chain}`

/** The ingredient and the chain a product's key names, if the chain is one the app knows. */
export function productParts(key: string): readonly [IngredientId, Chain] | undefined {
  const at = key.lastIndexOf("|")
  const chain = CHAINS.find((c) => c === key.slice(at + 1))
  return chain === undefined ? undefined : [ingredientId(key.slice(0, at)), chain]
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

/** Why the name of a store or of a way to pay was refused. */
export type NameError = "blank" | "taken"

/** Whether `name` is blank or taken among `named`, leaving out `self`, the store or way to pay being renamed. */
export function checkName(
  named: Readonly<Record<string, { readonly name: string }>>,
  name: string,
  self?: string,
): NameError | null {
  const n = name.trim()
  if (n === "") return "blank"
  const same = Object.entries(named).some(
    ([k, s]) => k !== self && s.name.toLocaleLowerCase("es") === n.toLocaleLowerCase("es"),
  )
  return same ? "taken" : null
}

/** A new store. The first one is the main one. */
export function addStore(plan: Plan, name: string): Result<Plan, NameError> {
  const wrong = checkName(plan.stores, name)
  if (wrong !== null) return err(wrong)
  const [id, next] = nextId(plan, "s")
  return ok({ ...next, stores: { ...next.stores, [storeId(id)]: { name: name.trim() } } })
}

export function renameStore(plan: Plan, id: StoreId, name: string): Result<Plan, NameError> {
  const store = plan.stores[id]
  const wrong = checkName(plan.stores, name, id)
  if (wrong !== null) return err(wrong)
  if (store === undefined) return ok(plan)
  return ok({ ...plan, stores: { ...plan.stores, [id]: { ...store, name: name.trim() } } })
}

/** A word as names are compared: no accent, no case. */
export const fold = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()

/** The kind of Carrefour store a store is when the owner has not said: the most common one. */
export const DEFAULT_FORMAT: StoreFormat = "market"

/** The kind of Carrefour store its name says, else the most common one. */
export function guessFormat(name: string): StoreFormat {
  const n = fold(name)
  if (n.includes("hiper")) return "hyper"
  if (n.includes("express")) return "express"
  if (n.includes("maxi")) return "maxi"
  return DEFAULT_FORMAT
}

/**
 * A store of a chain, or of none. The prices its old chain gave it go, and a Carrefour store gets
 * the kind its name says.
 */
export function setChain(plan: Plan, id: StoreId, chain: Chain | null): Plan {
  const store = plan.stores[id]
  if (store === undefined) return plan
  const { chain: _gone, format: _was, ...rest } = store
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k, p]) => priceParts(k)[1] !== id || p.chain !== true),
  )
  const next: Store =
    chain === null
      ? rest
      : chain === "carrefour"
        ? { ...rest, chain, format: guessFormat(store.name) }
        : { ...rest, chain }
  return { ...plan, stores: { ...plan.stores, [id]: next }, prices }
}

/** The kind of Carrefour store a store is, as the owner says. */
export function setFormat(plan: Plan, id: StoreId, format: StoreFormat): Plan {
  const store = plan.stores[id]
  if (store === undefined) return plan
  return { ...plan, stores: { ...plan.stores, [id]: { ...store, format } } }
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

/** A store gone, with its prices and its discounts. */
export function removeStore(plan: Plan, id: StoreId): Plan {
  const stores = Object.fromEntries(Object.entries(plan.stores).filter(([k]) => k !== id))
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k]) => priceParts(k)[1] !== id),
  )
  const discounts = Object.fromEntries(
    Object.entries(plan.discounts).filter(([, d]) => !("store" in d.where) || d.where.store !== id),
  )
  return { ...plan, stores, prices, discounts }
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

/** A food's prices and products dropped, as when it leaves the catalog. */
export function forgetPrices(plan: Plan, ing: IngredientId): Plan {
  const prices = Object.fromEntries(
    Object.entries(plan.prices).filter(([k]) => priceParts(k)[0] !== ing),
  )
  const products = Object.fromEntries(
    Object.entries(plan.products).filter(([k]) => productParts(k)?.[0] !== ing),
  )
  return { ...plan, prices, products }
}

/** A food's prices for a unit `k` times smaller, each divided by `k`, and its products' sizes times `k`. */
export function scalePrices(plan: Plan, ing: IngredientId, k: number): Plan {
  const prices = Object.fromEntries(
    Object.entries(plan.prices).map(([key, p]) => [
      key,
      priceParts(key)[0] === ing ? { ...p, perUnit: p.perUnit / k } : p,
    ]),
  )
  const products = Object.fromEntries(
    Object.entries(plan.products).map(([key, p]) => [
      key,
      productParts(key)?.[0] === ing && "size" in p ? { ...p, size: p.size * k } : p,
    ]),
  )
  return { ...plan, prices, products }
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

/** What one more store on a trip has to save, in pesos. */
export const setExtraTrip = (plan: Plan, pesos: number): Plan => ({ ...plan, extraTrip: pesos })
