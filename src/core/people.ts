// The two people of the plan (A34): who has each meal and how, the plates that takes, and what a
// vegetarian among them rules out.

import {
  type Diners,
  diners,
  type Eaters,
  type FoodGroup,
  type MealEntry,
  PEOPLE,
  type Person,
  type Plan,
  type Presence,
  type Recipe,
} from "./model"

/** Whether a person with this presence eats a plate from home. */
export const fromHome = (p: Presence): boolean => p === "home" || p === "vianda"

/** The plates a meal at home needs: one for each person eating from home, and one per guest. */
export const dinersOf = (e: Eaters): Diners =>
  diners(PEOPLE.filter((p) => fromHome(e[p])).length + e.guests)

/** What a meal no one eats from home is called: both out, both skipping it, or each one thing. */
export function nobodyText(e: Eaters): string {
  if (PEOPLE.every((p) => e[p] === "out")) return "Afuera"
  if (PEOPLE.every((p) => e[p] === "skip")) return "No comen"
  return "Nadie come en casa"
}

/** Whether no one eats a meal from home: no one takes a plate, guests included. */
export const nobodyHome = (entry: MealEntry): boolean =>
  entry.where === "home" && dinersOf(entry.eaters) === 0

/** The people who eat a meal's plates. */
export const eatingAt = (entry: MealEntry): readonly Person[] =>
  entry.where === "home" ? PEOPLE.filter((p) => fromHome(entry.eaters[p])) : []

/** Someone takes this meal to work, so its dishes must be cooked a day before. */
export const hasVianda = (entry: MealEntry): boolean =>
  entry.where === "home" && PEOPLE.some((p) => entry.eaters[p] === "vianda")

/** A vegetarian eats this meal, so it takes no dish with meat or fish (A33). */
export const vegetarianAt = (plan: Plan, entry: MealEntry): boolean =>
  eatingAt(entry).some((p) => plan.people[p].vegetarian === true)

/** The groups a vegetarian does not eat. */
export const MEATS: readonly FoodGroup[] = ["redMeat", "poultry", "fish", "processedMeat"]

/** Whether a recipe has meat or fish, which a vegetarian does not eat (A33). */
export const hasMeat = (plan: Plan, recipe: Recipe): boolean =>
  recipe.ingredients.some((ri) => {
    const ing = plan.ingredients[ri.ingredient]
    return (
      ing?.kind === "food" && ing.nutrition !== undefined && MEATS.includes(ing.nutrition.group)
    )
  })

/** What a presence is called in the app. */
export const PRESENCE_NAME: Readonly<Record<Presence, string>> = {
  home: "En casa",
  vianda: "Vianda",
  out: "Afuera",
  skip: "No come",
}

/**
 * The eaters a count of diners from a file written before the two people meant: one is the owner
 * alone, two are both, and more are guests (A34).
 */
export const eatersOfCount = (n: number): Eaters => ({
  owner: n >= 1 ? "home" : "out",
  partner: n >= 2 ? "home" : "out",
  guests: Math.max(0, n - PEOPLE.length),
})
