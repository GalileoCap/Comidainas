// The owner's changes to the counted stock (A43), and what an ingredient's changes carry to it.
import type { Day } from "./days"
import { type IngredientId, ingredientId, type Plan } from "./model"

/** An item ticked with what it bought, or unticked with its purchase taken back. */
export function toggleBought(plan: Plan, key: string, amount: number): Plan {
  if (plan.bought.includes(key)) {
    const { [key]: _gone, ...purchases } = plan.purchases
    return { ...plan, bought: plan.bought.filter((k) => k !== key), purchases }
  }
  return { ...plan, bought: [...plan.bought, key], purchases: { ...plan.purchases, [key]: amount } }
}

/** The owner counts what is left of a food at the end of `day`, in its own unit. */
export const setStock = (plan: Plan, id: IngredientId, day: Day, amount: number): Plan => ({
  ...plan,
  stock: { ...plan.stock, [id]: { day, amount } },
})

const isOf = (key: string, id: IngredientId): boolean => ingredientId(key.slice(11)) === id

/** Whether the stock counts a food: the owner counted it, or a ticked item bought it. */
export const counted = (plan: Plan, id: IngredientId): boolean =>
  plan.stock[id] !== undefined || Object.keys(plan.purchases).some((k) => isOf(k, id))

/** The stock of a food dropped: its count and what ticked items bought of it. */
export function forgetStock(plan: Plan, id: IngredientId): Plan {
  const { [id]: _gone, ...stock } = plan.stock
  const purchases = Object.fromEntries(Object.entries(plan.purchases).filter(([k]) => !isOf(k, id)))
  return { ...plan, stock, purchases }
}

/** The stock of a food counted in a unit `k` times smaller: each amount times `k`. */
export function scaleStock(plan: Plan, id: IngredientId, k: number): Plan {
  const count = plan.stock[id]
  const purchases = Object.fromEntries(
    Object.entries(plan.purchases).map(([key, n]) => [key, isOf(key, id) ? n * k : n]),
  )
  return {
    ...plan,
    purchases,
    stock:
      count === undefined
        ? plan.stock
        : { ...plan.stock, [id]: { ...count, amount: count.amount * k } },
  }
}
