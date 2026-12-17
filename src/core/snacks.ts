// What each person eats between meals (A38): the usual by weekday, a day's own when it differs, and
// what it weighs as food.
import { addDays, type Day, type Weekday, weekday } from "./days"
import {
  daySnacksKey,
  type IngredientId,
  type Person,
  type Plan,
  type Snack,
  type WeekSnacks,
} from "./model"
import { firstDay } from "./settings"

const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]

/** What a person eats between meals on a day: the day's own, or the weekday's usual. */
export const snacksOn = (plan: Plan, day: Day, person: Person): readonly Snack[] =>
  plan.daySnacks[daySnacksKey(day, person)] ?? plan.snacks[person][weekday(day)]

/** Whether a day has its own snacks for a person, apart from the usual. */
export const ownSnacks = (plan: Plan, day: Day, person: Person): boolean =>
  plan.daySnacks[daySnacksKey(day, person)] !== undefined

/** A day's own snacks for a person: the usual stays for the other days. */
export const setDaySnacks = (
  plan: Plan,
  day: Day,
  person: Person,
  snacks: readonly Snack[],
): Plan => ({ ...plan, daySnacks: { ...plan.daySnacks, [daySnacksKey(day, person)]: snacks } })

/** A day back to the usual for a person. */
export function usualSnacks(plan: Plan, day: Day, person: Person): Plan {
  const key = daySnacksKey(day, person)
  return {
    ...plan,
    daySnacks: Object.fromEntries(Object.entries(plan.daySnacks).filter(([k]) => k !== key)),
  }
}

/**
 * What a person usually eats between meals on a weekday, from today on. A past day that followed
 * the old usual keeps it, as a meal's eaters do.
 */
export function setUsualSnacks(
  plan: Plan,
  person: Person,
  day: Weekday,
  snacks: readonly Snack[],
  today: Day,
): Plan {
  let kept = plan
  for (let d = firstDay(plan, today); d < today; d = addDays(d, 1))
    if (weekday(d) === day && !ownSnacks(plan, d, person))
      kept = setDaySnacks(kept, d, person, snacksOn(plan, d, person))
  const usual: WeekSnacks = { ...plan.snacks, [person]: { ...plan.snacks[person], [day]: snacks } }
  return { ...kept, snacks: usual }
}

/** The same snacks as a weekday's on every weekday, from today on. */
export function everyDaySnacks(plan: Plan, person: Person, from: Weekday, today: Day): Plan {
  const snacks = plan.snacks[person][from]
  let out = plan
  for (const d of [0, 1, 2, 3, 4, 5, 6] as const)
    out = setUsualSnacks(out, person, d, snacks, today)
  return out
}

/** Whether two snacks are the same thing, whatever the amount. */
export const sameSnack = (a: Snack, b: Snack): boolean =>
  "ingredient" in a
    ? "ingredient" in b && a.ingredient === b.ingredient
    : "recipe" in b && a.recipe === b.recipe

/** How much of a snack: the ingredient's amount or the recipe's portions. */
export const howMuch = (s: Snack): number => ("ingredient" in s ? s.amount : s.portions)

/** A snack with another amount. */
export const withHowMuch = (s: Snack, n: number): Snack =>
  "ingredient" in s ? { ingredient: s.ingredient, amount: n } : { recipe: s.recipe, portions: n }

/** What an ingredient adds before any snack names it. */
const NOTHING = 0

const add = (m: Map<IngredientId, number>, id: IngredientId, n: number): void => {
  m.set(id, (m.get(id) ?? NOTHING) + n)
}

/**
 * What a day's snacks weigh as ingredients, apart for the blended ones (A38): the fruit of a
 * smoothie counts less than whole fruit.
 */
export function snackPlates(
  plan: Plan,
  snacks: readonly Snack[],
): { readonly whole: Map<IngredientId, number>; readonly blended: Map<IngredientId, number> } {
  const whole = new Map<IngredientId, number>()
  const blended = new Map<IngredientId, number>()
  for (const s of snacks) {
    if ("ingredient" in s) {
      add(whole, s.ingredient, s.amount)
      continue
    }
    const r = plan.recipes.find((x) => x.id === s.recipe)
    if (!r) continue
    for (const i of r.ingredients)
      add(r.blended ? blended : whole, i.ingredient, (i.amount * s.portions) / r.plates)
  }
  return { whole, blended }
}

/** One more of a snack every day of a person's usual, from today on (A38): "Sumá" of a metric. */
export function addDaily(plan: Plan, person: Person, snack: Snack, today: Day): Plan {
  let out = plan
  for (const d of WEEKDAYS) {
    const usual = out.snacks[person][d]
    const had = usual.find((s) => sameSnack(s, snack))
    const next = had
      ? usual.map((s) => (sameSnack(s, snack) ? withHowMuch(s, howMuch(s) + howMuch(snack)) : s))
      : [...usual, snack]
    out = setUsualSnacks(out, person, d, next, today)
  }
  return out
}
