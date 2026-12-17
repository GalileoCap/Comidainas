// Where the portions of a snack recipe eaten between meals come from (A38): a cooking of it that is
// still good that day. A smoothie keeps one day, so it is made the day it is drunk.
import { type Batch, batches, edible, recipeById } from "./batches"
import { addDays, type Day } from "./days"
import {
  type Cooking,
  type CookingId,
  cookingId,
  nextId,
  PEOPLE,
  type Person,
  type Plan,
  type RecipeId,
} from "./model"
import { snacksOn } from "./snacks"

/** Portions of a snack recipe a person eats on a day that no cooking covers. */
export type SnackGap = {
  readonly day: Day
  readonly person: Person
  readonly recipe: RecipeId
  readonly missing: number
}

/** What a sum of portions may miss a whole one by. */
const ROUNDING = 1e-9

/** The batch that runs out first goes first, so the newer one is left for later days. */
const byExpiry = (a: Batch, b: Batch): number =>
  a.expires.localeCompare(b.expires) || a.cooking.day.localeCompare(b.cooking.day)

/**
 * The portions of snack recipes eaten on these days that no cooking in the plan covers, in day
 * order. Each day takes its portions from the batches of the recipe still good, the one that runs
 * out first first. A batch that ran out before the first day is left out, and what an older one
 * gave before it is not counted, so an overlap may show a gap that is not there.
 */
export function snackGaps(plan: Plan, days: readonly Day[]): readonly SnackGap[] {
  const first = days[0]
  const last = days.at(-1)
  if (first === undefined || last === undefined) return []
  const supply = batches(plan)
    .filter((b) => b.snack && b.expires > first)
    .toSorted(byExpiry)
  const left = new Map<CookingId, number>(supply.map((b) => [b.cooking.id, b.produced]))
  const start = supply.reduce((d, b) => (b.cooking.day < d ? b.cooking.day : d), first)
  const out: SnackGap[] = []
  for (let day = start; day <= last; day = addDays(day, 1))
    for (const person of PEOPLE)
      for (const s of snacksOn(plan, day, person)) {
        if (!("recipe" in s)) continue
        let need = s.portions
        for (const b of supply) {
          if (b.recipe.id !== s.recipe || !edible(b, day)) continue
          const has = left.get(b.cooking.id)
          if (has === undefined) continue
          const take = Math.min(has, need)
          left.set(b.cooking.id, has - take)
          need -= take
        }
        if (need > ROUNDING && days.includes(day))
          out.push({ day, person, recipe: s.recipe, missing: need })
      }
  return out
}

/** Portions as a whole number of them, as "2 porciones". */
export const portions = (n: number): string => {
  const whole = Math.ceil(n - ROUNDING)
  return whole === 1 ? "1 porción" : `${whole} porciones`
}

/**
 * The cooking that covers a gap (A38): the recipe on the gap's day, times what covers every portion
 * of it eaten while it keeps. Proposed by Completar with its reason, or decided from Hoy. Null when
 * the recipe is gone or a cooking in the plan, such as a proposal, already covers it.
 */
export function coverGap(
  plan: Plan,
  days: readonly Day[],
  gap: SnackGap,
  proposed: boolean,
): Plan | null {
  const recipe = recipeById(plan, gap.recipe)
  if (!recipe) return null
  const until = addDays(gap.day, recipe.keepsDays)
  const need = snackGaps(plan, days)
    .filter((g) => g.recipe === gap.recipe && gap.day <= g.day && g.day < until)
    .reduce((n, g) => n + g.missing, 0)
  if (need <= ROUNDING) return null
  const [id, next] = nextId(plan, "c")
  const cooking: Cooking = {
    id: cookingId(id),
    recipe: gap.recipe,
    day: gap.day,
    mult: Math.ceil(need / recipe.plates - ROUNDING),
    ...(proposed && { proposal: { reasons: [`entre comidas, ${portions(need)}`] } }),
  }
  return { ...next, cookings: [...next.cookings, cooking] }
}

/**
 * Completar's cookings for the snack recipes eaten between meals on these days and not covered
 * (A38), one for the first gap left each time.
 */
export function proposeSnacks(plan: Plan, days: readonly Day[]): Plan {
  let out = plan
  for (let gap = snackGaps(out, days)[0]; gap !== undefined; gap = snackGaps(out, days)[0]) {
    const next = coverGap(out, days, gap, true)
    if (!next) break
    out = next
  }
  return out
}
