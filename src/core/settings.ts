// The changes Configuración makes: the two people, who usually has each meal, the days with no
// shopping, the utensils and the ingredient catalog.
import { defaultMeal } from "./batches"
import { addDays, type Day, parseDay, type Weekday, weekday, weekStart } from "./days"
import {
  type Eaters,
  type Ingredient,
  type IngredientId,
  type Meal,
  mealKey,
  PEOPLE,
  type Person,
  type PersonInfo,
  type Plan,
  withMeal,
} from "./model"
import { forgetPrices } from "./prices"
import { err, ok, type Result } from "./result"
import { forgetStock } from "./stock-edits"

/** The first day the plan says something about: its first cooking or meal, or the week's start. */
export function firstDay(plan: Plan, today: Day): Day {
  const days = [
    weekStart(today),
    ...plan.cookings.map((c) => c.day),
    ...Object.keys(plan.meals).flatMap((k) => {
      const d = parseDay(k.slice(0, DAY_LENGTH))
      return d.ok ? [d.value] : []
    }),
  ]
  return days.toSorted()[0] ?? today
}

/** How many characters a Day takes at the start of a MealKey. */
const DAY_LENGTH = 10

/**
 * Who usually has a meal on a weekday, from today on. A past day that followed the old usual keeps
 * it, so its meals and its nutrition do not change after the fact.
 */
export function setUsualEaters(
  plan: Plan,
  day: Weekday,
  meal: Meal,
  eaters: Eaters,
  today: Day,
): Plan {
  let kept = plan
  for (let d = firstDay(plan, today); d < today; d = addDays(d, 1))
    if (weekday(d) === day && plan.meals[mealKey(d, meal)] === undefined)
      kept = withMeal(kept, d, meal, defaultMeal(plan, d, meal))
  return { ...kept, eaters: { ...plan.eaters, [day]: { ...plan.eaters[day], [meal]: eaters } } }
}

/** A person's name: a blank one is refused with null. */
export function setPersonName(plan: Plan, who: Person, name: string): Plan | null {
  const clean = name.trim()
  if (!clean) return null
  return { ...plan, people: { ...plan.people, [who]: { ...plan.people[who], name: clean } } }
}

/** Whether a person is vegetarian (A33): their goals, the share and Completar follow it. */
export const setVegetarian = (plan: Plan, who: Person, on: boolean): Plan => {
  const { vegetarian: _, ...rest } = plan.people[who]
  const info: PersonInfo = on ? { ...rest, vegetarian: true } : rest
  return { ...plan, people: { ...plan.people, [who]: info } }
}

/** A person's weight in kg, which sets their protein goal (A37). Zero clears it. */
export const setWeight = (plan: Plan, who: Person, kg: number): Plan => {
  const { weight: _, ...rest } = plan.people[who]
  const info: PersonInfo = kg > 0 ? { ...rest, weight: kg } : rest
  return { ...plan, people: { ...plan.people, [who]: info } }
}

export const toggleNoShop = (plan: Plan, day: Weekday): Plan => ({
  ...plan,
  noShopWeekdays: plan.noShopWeekdays.includes(day)
    ? plan.noShopWeekdays.filter((d) => d !== day)
    : [...plan.noShopWeekdays, day].toSorted(),
})

/** Add a utensil, kept sorted. A blank name is refused with null, and one already there changes nothing. */
export function addUtensil(plan: Plan, name: string): Plan | null {
  const key = name.trim().toLowerCase()
  if (!key) return null
  if (plan.utensils.includes(key)) return plan
  return { ...plan, utensils: [...plan.utensils, key].toSorted((a, b) => a.localeCompare(b, "es")) }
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
  return ok({ ...plan, utensils: plan.utensils.filter((u) => u !== name) })
}

export const setIngredient = (plan: Plan, id: IngredientId, ingredient: Ingredient): Plan => ({
  ...plan,
  ingredients: { ...plan.ingredients, [id]: ingredient },
})

export type RenameRefusal = "blank" | "taken"

/** Give an ingredient another name. A blank one, or one another ingredient has, is refused. */
export function renameIngredient(
  plan: Plan,
  id: IngredientId,
  name: string,
): Result<Plan, RenameRefusal> {
  const clean = name.trim()
  const ing = plan.ingredients[id]
  if (!clean || ing === undefined) return err("blank")
  const lower = clean.toLowerCase()
  const taken = Object.entries(plan.ingredients).some(
    ([k, v]) => k !== id && v.name.toLowerCase() === lower,
  )
  return taken ? err("taken") : ok(setIngredient(plan, id, { ...ing, name: clean }))
}

/** What a refusal names when the ingredient is eaten between meals (A38). */
export const SNACKS_USE = "Entre comidas"

/** Whether anyone eats the ingredient between meals, on a weekday's usual or on a day of its own. */
export const eatenBetweenMeals = (plan: Plan, id: IngredientId): boolean =>
  [...Object.values(plan.daySnacks), ...PEOPLE.flatMap((who) => Object.values(plan.snacks[who]))]
    .flat()
    .some((s) => "ingredient" in s && s.ingredient === id)

/**
 * Remove an ingredient no recipe uses, with its stock (A43). One in use is refused with the recipes
 * that use it.
 */
export function removeIngredient(plan: Plan, id: IngredientId): Result<Plan, readonly string[]> {
  const uses = plan.recipes.filter((r) => r.ingredients.some((i) => i.ingredient === id))
  if (uses.length > 0) return err(uses.map((r) => r.name))
  if (eatenBetweenMeals(plan, id)) return err([SNACKS_USE])
  const ingredients = Object.fromEntries(Object.entries(plan.ingredients).filter(([k]) => k !== id))
  return ok(forgetPrices(forgetStock({ ...plan, ingredients }, id), id))
}
