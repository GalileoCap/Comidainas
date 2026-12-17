// An ingredient's units (A42): its own, which the list and the stock count in, the others a recipe
// can write, and the one it is bought in. Every unit converts through what it weighs.

import type { Food, OtherUnit, Plan, RecipeIngredient } from "./model"

/** Units whose amount is a weight in grams, or a volume in millilitres read as grams. */
const GRAMS_PER: Readonly<Record<string, number>> = { g: 1, kg: 1000, ml: 1, l: 1000 }

/** A food with no units but its own. */
const NO_OTHER_UNITS: readonly OtherUnit[] = []

/** The other units a recipe can write a food in, none when it has only its own. */
export const otherUnits = (food: Food): readonly OtherUnit[] => food.units ?? NO_OTHER_UNITS

/** Whether a unit weighs itself: it needs no grams loaded to convert. */
export const weighsItself = (unit: string): boolean => GRAMS_PER[unit] !== undefined

/** The grams of one of `unit` of a food, or null when they are not loaded. */
export function gramsOfUnit(food: Food, unit: string): number | null {
  const fixed = GRAMS_PER[unit]
  if (fixed !== undefined) return fixed
  if (unit === food.unit) return food.grams ?? null
  return otherUnits(food).find((u) => u.name === unit)?.grams ?? null
}

/**
 * An amount written in `unit` as an amount of the food's own unit, or null when one of the two
 * has no grams loaded. No unit is the food's own.
 */
export function inOwnUnit(food: Food, amount: number, unit: string | undefined): number | null {
  if (unit === undefined || unit === food.unit) return amount
  const from = gramsOfUnit(food, unit)
  const to = gramsOfUnit(food, food.unit)
  return from === null || to === null ? null : (amount * from) / to
}

/**
 * The unit whose grams an amount in `unit` lacks to convert: `unit` itself, or the food's own when
 * `unit` weighs. Null when it converts.
 */
export function unweighedUnit(food: Food, unit: string | undefined): string | null {
  if (inOwnUnit(food, 1, unit) !== null) return null
  return unit !== undefined && gramsOfUnit(food, unit) === null ? unit : food.unit
}

/** Whether a recipe can write an amount of the food in `unit`. */
export const converts = (food: Food, unit: string | undefined): boolean =>
  inOwnUnit(food, 1, unit) !== null

/** The units a recipe can write a food in: its own first, then the ones that convert. */
export function unitsOf(food: Food): readonly string[] {
  const all = [food.unit, ...Object.keys(GRAMS_PER), ...otherUnits(food).map((u) => u.name)]
  return [...new Set(all)].filter((u) => converts(food, u))
}

/**
 * A recipe's amount of an ingredient in the ingredient's own unit. The decoder and the edits keep
 * every unit a recipe writes convertible, so the amount as written is returned only for a spice,
 * which has no unit, or for a plan that skipped both.
 */
export function ownAmount(plan: Plan, ri: RecipeIngredient): number {
  const ing = plan.ingredients[ri.ingredient]
  if (ing?.kind !== "food") return ri.amount
  return inOwnUnit(ing, ri.amount, ri.unit) ?? ri.amount
}

/** How much of the food's own unit one unit it is bought in holds, or null when bought loose. */
export function packOf(food: Food): number | null {
  if (food.buyIn === undefined || food.buyIn === food.unit) return null
  return inOwnUnit(food, 1, food.buyIn)
}
