// Changes to an ingredient's units (A42) that keep every amount a recipe writes convertible.
import type { Food, IngredientId, Plan } from "./model"
import { forgetPrices, scalePrices } from "./prices"
import { err, ok, type Result } from "./result"
import { eatenBetweenMeals, SNACKS_USE } from "./settings"
import { mapSnacks } from "./snacks"
import { counted, scaleStock } from "./stock-edits"
import { converts, gramsOfUnit, inOwnUnit, otherUnits, weighsItself } from "./units"

/** What a refusal names when the food's stock is counted (A43). */
export const PANTRY_USE = "Despensa"

/** Where a unit is in use: the recipes that write it, by name. */
export const unitUses = (plan: Plan, id: IngredientId, unit: string): readonly string[] =>
  plan.recipes
    .filter((r) => r.ingredients.some((i) => i.ingredient === id && i.unit === unit))
    .map((r) => r.name)

/** The recipes whose amounts of `id` would stop converting if the food were `next`. */
function broken(plan: Plan, id: IngredientId, next: Food): readonly string[] {
  return plan.recipes
    .filter((r) => r.ingredients.some((i) => i.ingredient === id && !converts(next, i.unit)))
    .map((r) => r.name)
}

/**
 * A food with other units, grams or a unit it is bought in. A change that leaves a recipe's unit
 * without grams is refused with the recipes that write it. The unit it is bought in is kept only
 * while it converts.
 */
export function setUnits(
  plan: Plan,
  id: IngredientId,
  next: Food,
): Result<Plan, readonly string[]> {
  const uses = broken(plan, id, next)
  if (uses.length > 0) return err(uses)
  const buy = next.buyIn !== undefined && !converts(next, next.buyIn) ? dropBuy(next) : next
  return ok({ ...plan, ingredients: { ...plan.ingredients, [id]: buy } })
}

const dropBuy = (f: Food): Food => {
  const { buyIn: _gone, ...rest } = f
  return rest
}

/**
 * A food counted in another unit of its own. What recipes wrote in the old one without naming it,
 * what is eaten between meals and its stock (A43) are carried over to the new one. When the two
 * units do not convert, a food that something uses is refused with what uses it.
 */
export function setOwnUnit(
  plan: Plan,
  id: IngredientId,
  unit: string,
): Result<Plan, readonly string[]> {
  const food = plan.ingredients[id]
  if (food?.kind !== "food" || food.unit === unit) return ok(plan)
  // The old unit stays as another one while it weighs something, and the new one leaves the others.
  const oldGrams = weighsItself(food.unit) ? null : (food.grams ?? null)
  const others = [
    ...otherUnits(food).filter((u) => u.name !== unit),
    ...(oldGrams === null ? [] : [{ name: food.unit, grams: oldGrams }]),
  ]
  const grams = weighsItself(unit) ? null : gramsOfUnit(food, unit)
  const { grams: _grams, units: _units, ...rest } = food
  const next: Food = {
    ...rest,
    unit,
    ...(grams === null ? {} : { grams }),
    ...(others.length === 0 ? {} : { units: others }),
  }
  // How many of the new unit one of the old is.
  const old = inOwnUnit(next, 1, food.unit)
  const usedBy = [
    ...plan.recipes
      .filter((r) => r.ingredients.some((i) => i.ingredient === id))
      .map((r) => r.name),
    ...(eatenBetweenMeals(plan, id) ? [SNACKS_USE] : []),
    ...(counted(plan, id) ? [PANTRY_USE] : []),
  ]
  // A price in a unit that does not convert says nothing of the new one.
  if (old === null)
    return usedBy.length > 0 ? err(usedBy) : setUnits(forgetPrices(plan, id), id, next)
  const k = old
  const recipes = plan.recipes.map((r) => ({
    ...r,
    ingredients: r.ingredients.map((i) =>
      i.ingredient === id && (i.unit === undefined || i.unit === unit)
        ? { ingredient: id, amount: i.unit === unit ? i.amount : i.amount * k }
        : i,
    ),
  }))
  const scaled = mapSnacks(scalePrices(scaleStock({ ...plan, recipes }, id, k), id, k), (s) =>
    "ingredient" in s && s.ingredient === id ? { ingredient: id, amount: s.amount * k } : s,
  )
  return setUnits(scaled, id, next)
}
