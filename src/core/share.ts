// Sharing plates out (A15): each meal takes the batch that expires first, the smaller one on a tie.

import { type Batch, batches, covered, edible, free, lastDay, mealAt, sidesOf } from "./batches"
import { addDays, type Day } from "./days"
import { MEALS, type Plan, plates, type Serving, withMeal } from "./model"

/** The days some meal batch can be eaten on, in order. */
function span(bs: readonly Batch[]): readonly Day[] {
  if (bs.length === 0) return []
  const first = bs.map((b) => b.cooking.day).toSorted()[0]
  const last = bs.map(lastDay).toSorted().at(-1)
  const days: Day[] = []
  if (first === undefined || last === undefined) return days
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(d)
  return days
}

/**
 * Fill every meal at home that lacks plates, in meal order, from the batches edible that day.
 * Then serve a side beside the dishes of each meal that has none (A31). Meals chosen by hand keep
 * what they have, and one left empty is filled like any other. Snacks and cookings the owner took
 * plates out of are not shared out.
 */
export const share = (plan: Plan): Plan => shareSides(shareMains(plan))

/** The batches the automatic share hands out: meal recipes, which the owner left to it. */
const shared = (plan: Plan): readonly Batch[] =>
  batches(plan).filter((b) => !b.snack && !b.cooking.manual)

/** Batches by how soon they expire, the one with fewer free plates first on a tie. */
const soonest = (plan: Plan, bs: readonly Batch[]): readonly Batch[] =>
  bs.toSorted((a, b) => a.expires.localeCompare(b.expires) || free(plan, a) - free(plan, b))

/**
 * Each meal with dishes and no side takes a portion per diner of the side that expires first, also a
 * meal chosen by hand, since a side takes nothing from its dishes. A side taken out by hand marks
 * its cooking, which the share then leaves alone.
 */
function shareSides(plan: Plan): Plan {
  const bs = shared(plan).filter((b) => b.recipe.side)
  let out = plan
  for (const day of span(bs)) {
    for (const meal of MEALS) {
      const held = mealAt(out, day, meal)
      if (held.where !== "home" || held.servings.length === 0) continue
      if (sidesOf(held).length > 0) continue
      const now = out
      const b = soonest(
        now,
        bs.filter(
          (x) =>
            edible(x, day) &&
            free(now, x) > 0 &&
            !held.servings.some((s) => s.cooking === x.cooking.id),
        ),
      )[0]
      if (!b) continue
      const n = Math.min(held.diners, free(out, b))
      out = withMeal(out, day, meal, {
        ...held,
        sides: [{ cooking: b.cooking.id, plates: plates(n) }],
      })
    }
  }
  return out
}

function shareMains(plan: Plan): Plan {
  const bs = shared(plan).filter((b) => !b.recipe.side)
  let out = plan
  for (const day of span(bs)) {
    for (const meal of MEALS) {
      const held = mealAt(out, day, meal)
      if (held.where !== "home" || (held.manual && held.servings.length > 0)) continue
      const entry = {
        where: held.where,
        diners: held.diners,
        servings: held.servings,
        ...(held.sides && { sides: held.sides }),
      }
      let need = entry.diners - covered(entry)
      if (need <= 0) continue
      const servings: Serving[] = [...entry.servings]
      const now = out
      const candidates = soonest(
        now,
        bs.filter((b) => edible(b, day)),
      )
      for (const b of candidates) {
        const n = Math.min(need, free(out, b))
        if (n <= 0) continue
        const at = servings.findIndex((s) => s.cooking === b.cooking.id)
        const had = servings[at]
        if (had) servings[at] = { cooking: had.cooking, plates: plates(had.plates + n) }
        else servings.push({ cooking: b.cooking.id, plates: plates(n) })
        need -= n
        out = withMeal(out, day, meal, { ...entry, servings: [...servings] })
        if (need <= 0) break
      }
    }
  }
  return out
}
