// What each person eats between meals (A38): the usual by weekday, a day's own when it differs, and
// what it weighs as food.
import { addDays, type Day, WEEK, type Weekday, weekday } from "./days"
import { amount } from "./format"
import {
  daySnacksKey,
  type IngredientId,
  type Person,
  type Plan,
  type Snack,
  type WeekSnacks,
} from "./model"
import { firstDay } from "./settings"
import { ownAmount } from "./units"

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
      add(r.blended ? blended : whole, i.ingredient, (ownAmount(plan, i) * s.portions) / r.plates)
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

/** One thing a person usually eats between meals, with the weekdays they eat it (A38). */
export type UsualItem = { readonly snack: Snack; readonly days: readonly Weekday[] }

/**
 * What a person usually eats between meals, one item per thing in the order first eaten in the
 * week. The amount is the first weekday's: a weekday with another amount keeps it until edited.
 */
export function usualItems(plan: Plan, person: Person): readonly UsualItem[] {
  const out: { snack: Snack; days: Weekday[] }[] = []
  for (const d of WEEK)
    for (const s of plan.snacks[person][d]) {
      const had = out.find((i) => sameSnack(i.snack, s))
      if (had) had.days.push(d)
      else out.push({ snack: s, days: [d] })
    }
  return out
}

/** Each weekday's usual changed by `f`, from today on. */
function editUsual(
  plan: Plan,
  person: Person,
  today: Day,
  f: (d: Weekday, usual: readonly Snack[]) => readonly Snack[],
): Plan {
  let out = plan
  for (const d of WEEKDAYS) {
    const usual = out.snacks[person][d]
    const next = f(d, usual)
    if (next !== usual) out = setUsualSnacks(out, person, d, next, today)
  }
  return out
}

/**
 * A thing eaten between meals on these weekdays and no other, from today on: added with its amount
 * on a weekday without it, and taken out of a weekday not in the list. With no weekday, it leaves the
 * usual.
 */
export const setUsualDays = (
  plan: Plan,
  person: Person,
  snack: Snack,
  days: readonly Weekday[],
  today: Day,
): Plan =>
  editUsual(plan, person, today, (d, usual) => {
    const has = usual.some((s) => sameSnack(s, snack))
    const wants = days.includes(d)
    if (has === wants) return usual
    return wants ? [...usual, snack] : usual.filter((s) => !sameSnack(s, snack))
  })

/** A thing's amount on every weekday it is usually eaten, from today on. */
export const setUsualAmount = (plan: Plan, person: Person, snack: Snack, today: Day): Plan =>
  editUsual(plan, person, today, (_, usual) =>
    usual.some((s) => sameSnack(s, snack) && howMuch(s) !== howMuch(snack))
      ? usual.map((s) => (sameSnack(s, snack) ? snack : s))
      : usual,
  )

/** Every snack of the plan, the usual of each weekday and each day's own, changed by `f`. */
export function mapSnacks(plan: Plan, f: (s: Snack) => Snack): Plan {
  const week = (w: Readonly<Record<Weekday, readonly Snack[]>>) => ({
    0: w[0].map(f),
    1: w[1].map(f),
    2: w[2].map(f),
    3: w[3].map(f),
    4: w[4].map(f),
    5: w[5].map(f),
    6: w[6].map(f),
  })
  return {
    ...plan,
    snacks: { owner: week(plan.snacks.owner), partner: week(plan.snacks.partner) },
    daySnacks: Object.fromEntries(Object.entries(plan.daySnacks).map(([k, l]) => [k, l.map(f)])),
  }
}

/** A snack as a line reads it: "Banana 1 u", "Nueces 30 g", "Licuado 2 porciones". */
export function snackText(plan: Plan, s: Snack): string | undefined {
  if ("ingredient" in s) {
    const ing = plan.ingredients[s.ingredient]
    return ing?.kind === "food" ? `${ing.name} ${amount(s.amount)} ${ing.unit}` : undefined
  }
  const r = plan.recipes.find((x) => x.id === s.recipe)
  return r
    ? `${r.name} ${amount(s.portions)} ${s.portions === 1 ? "porción" : "porciones"}`
    : undefined
}

/** A day's snacks in one line, or none. */
export const snacksText = (plan: Plan, snacks: readonly Snack[]): string =>
  snacks
    .map((s) => snackText(plan, s))
    .filter((t) => t !== undefined)
    .join(", ")
