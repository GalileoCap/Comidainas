// The changes Configuración makes: the usual diners, the days with no shopping, the utensils and
// the ingredient catalog.
import type { Weekday } from "./days"
import { diners, type Ingredient, type IngredientId, type Meal, type Plan } from "./model"
import { err, ok, type Result } from "./result"

export const setUsualDiners = (plan: Plan, day: Weekday, meal: Meal, n: number): Plan => ({
  ...plan,
  diners: { ...plan.diners, [day]: { ...plan.diners[day], [meal]: diners(n) } },
})

export const toggleNoShop = (plan: Plan, day: Weekday): Plan => ({
  ...plan,
  noShopWeekdays: plan.noShopWeekdays.includes(day)
    ? plan.noShopWeekdays.filter((d) => d !== day)
    : [...plan.noShopWeekdays, day].toSorted(),
})

/** Set how many of a utensil there are, adding it when new. A blank name is refused with null. */
export function setUtensil(plan: Plan, name: string, count: number): Plan | null {
  const key = name.trim().toLowerCase()
  if (!key) return null
  return { ...plan, utensils: { ...plan.utensils, [key]: count } }
}

/** The steps that use a utensil, as "recipe, step n". */
export const utensilUses = (plan: Plan, name: string): readonly string[] =>
  plan.recipes.flatMap((r) =>
    r.steps.flatMap((s, i) => (s.utensils.includes(name) ? [`${r.name}, paso ${i + 1}`] : [])),
  )

/** Remove a utensil no step uses. One in use is refused with the steps that use it. */
export function removeUtensil(plan: Plan, name: string): Result<Plan, readonly string[]> {
  const uses = utensilUses(plan, name)
  if (uses.length > 0) return err(uses)
  const utensils = Object.fromEntries(Object.entries(plan.utensils).filter(([k]) => k !== name))
  return ok({ ...plan, utensils })
}

export const setIngredient = (plan: Plan, id: IngredientId, ingredient: Ingredient): Plan => ({
  ...plan,
  ingredients: { ...plan.ingredients, [id]: ingredient },
})

/** Remove an ingredient no recipe uses. One in use is refused with the recipes that use it. */
export function removeIngredient(plan: Plan, id: IngredientId): Result<Plan, readonly string[]> {
  const uses = plan.recipes.filter((r) => r.ingredients.some((i) => i.ingredient === id))
  if (uses.length > 0) return err(uses.map((r) => r.name))
  const ingredients = Object.fromEntries(Object.entries(plan.ingredients).filter(([k]) => k !== id))
  return ok({ ...plan, ingredients })
}
