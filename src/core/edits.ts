// The changes the owner makes to cookings and meals. The store shares plates out after each one.

import {
  assigned,
  batchOf,
  cookingById,
  covered,
  edible,
  mealAt,
  servedAt,
  sidesOf,
} from "./batches"
import { addDays, type Day } from "./days"
import {
  type Cooking,
  type CookingId,
  cookingId,
  dayOfKey,
  type Eaters,
  type Meal,
  type MealEntry,
  mealKey,
  nextId,
  type Plan,
  plates,
  type RecipeId,
  type Serving,
  withMeal,
} from "./model"
import { dinersOf } from "./people"
import { err, ok, type Result } from "./result"

const mapCooking = (plan: Plan, id: CookingId, f: (c: Cooking) => Cooking): Plan => ({
  ...plan,
  cookings: plan.cookings.map((c) => (c.id === id ? f(c) : c)),
})

const confirmed = (c: Cooking): Cooking => ({
  id: c.id,
  recipe: c.recipe,
  day: c.day,
  mult: c.mult,
  ...(c.manual && { manual: c.manual }),
})

export function addCooking(plan: Plan, recipe: RecipeId, day: Day): Plan {
  const [id, next] = nextId(plan, "c")
  return { ...next, cookings: [...next.cookings, { id: cookingId(id), recipe, day, mult: 1 }] }
}

/** The plan without a cooking and its servings. */
export function removeCooking(plan: Plan, id: CookingId): Plan {
  const meals = Object.fromEntries(
    Object.entries(plan.meals).map(([k, m]) => [k, m.where === "home" ? without(m, id) : m]),
  )
  return { ...plan, cookings: plan.cookings.filter((c) => c.id !== id), meals }
}

type Home = Extract<MealEntry, { where: "home" }>

/** A meal at home with these sides, dropping the field when none is left. */
function withSides(m: Home, sides: readonly Serving[]): Home {
  const { sides: _old, ...rest } = m
  return sides.length > 0 ? { ...rest, sides } : rest
}

/** A meal at home without a cooking, neither filling it nor going along. */
const without = (m: Home, id: CookingId): Home =>
  withSides(
    { ...m, servings: m.servings.filter((s) => s.cooking !== id) },
    sidesOf(m).filter((s) => s.cooking !== id),
  )

export const accept = (plan: Plan, id: CookingId): Plan => mapCooking(plan, id, confirmed)

export const acceptAll = (plan: Plan): Plan => ({ ...plan, cookings: plan.cookings.map(confirmed) })

export const discardAll = (plan: Plan): Plan =>
  plan.cookings.filter((c) => c.proposal).reduce((p, c) => removeCooking(p, c.id), plan)

/**
 * Take back servings a cooking cannot give: those on days it is not edible, and the
 * latest ones beyond what it yields.
 */
export function trim(plan: Plan, id: CookingId): Plan {
  const cooking = cookingById(plan, id)
  const batch = cooking && batchOf(plan, cooking)
  if (!batch) return plan
  let extra = assigned(plan, id) - batch.produced
  const keys = Object.keys(plan.meals).toSorted().toReversed()
  const meals: Record<string, MealEntry> = { ...plan.meals }
  for (const key of keys) {
    const m = meals[key]
    if (m?.where !== "home") continue
    const keep = (list: readonly Serving[]): readonly Serving[] => {
      const out: Serving[] = []
      for (const s of list) {
        if (s.cooking !== id) out.push(s)
        else if (!edible(batch, dayOfKey(key))) continue
        else {
          const cut = Math.min(s.plates, Math.max(0, extra))
          extra -= cut
          if (s.plates - cut > 0) out.push({ cooking: id, plates: plates(s.plates - cut) })
        }
      }
      return out
    }
    const sides = keep(sidesOf(m))
    meals[key] = withSides({ ...m, servings: keep(m.servings) }, sides)
  }
  return { ...plan, meals }
}

export const moveCooking = (plan: Plan, id: CookingId, day: Day): Plan =>
  trim(
    mapCooking(plan, id, (c) => ({ ...confirmed(c), day })),
    id,
  )

/** At least one. */
export const setMult = (plan: Plan, id: CookingId, mult: number): Plan =>
  trim(
    mapCooking(plan, id, (c) => ({ ...c, mult: Math.max(1, mult) })),
    id,
  )

const editMeal = (plan: Plan, day: Day, meal: Meal, f: (m: MealEntry) => MealEntry): Plan =>
  withMeal(plan, day, meal, f(mealAt(plan, day, meal)))

/**
 * Choose a batch for a meal by hand: it takes the free plates it needs without taking any from
 * other meals, and the meal leaves the automatic share. Choosing it again removes it, and the
 * plates it frees stay free: the automatic share sends them to no other meal.
 */
export function choose(plan: Plan, day: Day, meal: Meal, id: CookingId, free: number): Plan {
  const entry = mealAt(plan, day, meal)
  if (entry.where === "home" && entry.servings.some((s) => s.cooking === id)) {
    const { manual: _manual, ...rest } = entry
    const left: Home = { ...rest, servings: entry.servings.filter((s) => s.cooking !== id) }
    return withMeal(
      mapCooking(plan, id, (c) => ({ ...c, manual: true })),
      day,
      meal,
      servedAt(left).length > 0 ? { ...left, manual: true } : left,
    )
  }
  return editMeal(plan, day, meal, (held) => {
    if (held.where !== "home") return held
    const wasSide = sidesOf(held).find((s) => s.cooking === id)?.plates ?? NO_PLATES
    const m = without(held, id)
    const take = Math.min(dinersOf(m.eaters), free + wasSide)
    let room = dinersOf(m.eaters) - take
    const others = m.servings.flatMap((s) => {
      const k = Math.min(s.plates, room)
      room -= k
      return k > 0 ? [{ cooking: s.cooking, plates: plates(k) }] : []
    })
    return { ...m, manual: true, servings: [{ cooking: id, plates: plates(take) }, ...others] }
  })
}

/**
 * Serve a batch beside a meal's dishes by hand, one portion per diner from its free plates
 * (A31). It fills nothing, so the dishes keep their plates. A batch that filled the meal goes
 * along instead, and serving it along again takes it out. The meal leaves the automatic share.
 */
export function accompany(plan: Plan, day: Day, meal: Meal, id: CookingId, free: number): Plan {
  const entry = mealAt(plan, day, meal)
  if (entry.where !== "home") return plan
  if (sidesOf(entry).some((s) => s.cooking === id)) {
    const { manual: _manual, ...rest } = entry
    const left = without(rest, id)
    return withMeal(
      mapCooking(plan, id, (c) => ({ ...c, manual: true })),
      day,
      meal,
      servedAt(left).length > 0 ? { ...left, manual: true } : left,
    )
  }
  const wasMain = entry.servings.find((s) => s.cooking === id)?.plates ?? NO_PLATES
  const m = without(entry, id)
  const take = Math.min(dinersOf(m.eaters), free + wasMain)
  if (take <= 0) return plan
  return withMeal(plan, day, meal, {
    ...withSides(m, [...sidesOf(m), { cooking: id, plates: plates(take) }]),
    manual: true,
  })
}

export type MoveRefusal = "not-at-home" | "not-edible"

/**
 * Drag a batch's plates from one meal to another. The target takes them up to its diners. What it
 * had that does not fit goes back to the source if it fits there and is edible that day. Both
 * meals leave the automatic share.
 */
export function movePlates(
  plan: Plan,
  from: { readonly day: Day; readonly meal: Meal },
  to: { readonly day: Day; readonly meal: Meal },
  id: CookingId,
): Result<Plan, MoveRefusal> {
  if (mealKey(from.day, from.meal) === mealKey(to.day, to.meal)) return ok(plan)
  const src = mealAt(plan, from.day, from.meal)
  const dst = mealAt(plan, to.day, to.meal)
  const cooking = cookingById(plan, id)
  const batch = cooking && batchOf(plan, cooking)
  if (dst.where !== "home" || src.where !== "home") return err("not-at-home")
  if (!batch || !edible(batch, to.day)) return err("not-edible")
  const side = sidesOf(src).find((s) => s.cooking === id)
  if (side && !src.servings.some((s) => s.cooking === id)) {
    // A side goes along in the target too, beside the dishes it has.
    const had = sidesOf(dst).find((s) => s.cooking === id)?.plates ?? NO_PLATES
    const carried = Math.min(dinersOf(dst.eaters), had + side.plates)
    const others = sidesOf(dst).filter((s) => s.cooking !== id)
    const moved = withMeal(plan, to.day, to.meal, {
      ...withSides(without(dst, id), [...others, { cooking: id, plates: plates(carried) }]),
      manual: true,
    })
    return ok(withMeal(moved, from.day, from.meal, { ...without(src, id), manual: true }))
  }
  const brought = src.servings.find((s) => s.cooking === id)?.plates ?? NO_PLATES
  const had = dst.servings.find((s) => s.cooking === id)?.plates ?? NO_PLATES
  const carried = Math.min(dinersOf(dst.eaters), had + brought)
  let room = dinersOf(dst.eaters) - carried
  const kept: Serving[] = []
  const displaced: Serving[] = []
  for (const s of dst.servings.filter((x) => x.cooking !== id)) {
    const k = Math.min(s.plates, room)
    room -= k
    if (k > 0) kept.push({ cooking: s.cooking, plates: plates(k) })
    if (s.plates - k > 0) displaced.push({ cooking: s.cooking, plates: plates(s.plates - k) })
  }
  const srcServings = src.servings.filter((s) => s.cooking !== id).map((s) => ({ ...s }))
  let srcRoom = dinersOf(src.eaters) - srcServings.reduce((n, s) => n + s.plates, 0)
  for (const d of displaced) {
    const c = cookingById(plan, d.cooking)
    const b = c && batchOf(plan, c)
    const k = b && edible(b, from.day) ? Math.min(d.plates, srcRoom) : 0
    if (k <= 0) continue
    srcRoom -= k
    const at = srcServings.findIndex((s) => s.cooking === d.cooking)
    const row = srcServings[at]
    if (row) srcServings[at] = { cooking: row.cooking, plates: plates(row.plates + k) }
    else srcServings.push({ cooking: d.cooking, plates: plates(k) })
  }
  const moved = withMeal(plan, to.day, to.meal, {
    ...dst,
    manual: true,
    servings: [{ cooking: id, plates: plates(carried) }, ...kept],
  })
  return ok(withMeal(moved, from.day, from.meal, { ...src, manual: true, servings: srcServings }))
}

const NO_PLATES = plates(0)

/**
 * Change who has a meal (A34). Plates beyond the new diners leave from the last dish, and each side
 * keeps a portion per diner at most.
 */
export const setEaters = (plan: Plan, day: Day, meal: Meal, eaters: Eaters): Plan =>
  editMeal(plan, day, meal, (m) => {
    if (m.where !== "home") return { ...m, eaters }
    const count = dinersOf(eaters)
    let extra = covered(m) - count
    const servings = [...m.servings]
      .toReversed()
      .flatMap((s) => {
        const cut = Math.min(s.plates, Math.max(0, extra))
        extra -= cut
        return s.plates - cut > 0 ? [{ cooking: s.cooking, plates: plates(s.plates - cut) }] : []
      })
      .toReversed()
    const sides = sidesOf(m).flatMap((s) => {
      const n = Math.min(s.plates, count)
      return n > 0 ? [{ cooking: s.cooking, plates: plates(n) }] : []
    })
    return withSides({ ...m, eaters, servings }, sides)
  })

export const eatOut = (plan: Plan, day: Day, meal: Meal): Plan =>
  editMeal(plan, day, meal, (m) => ({ where: "out", eaters: m.eaters }))

/** Order a dish for a meal, eaten at home. */
export const order = (plan: Plan, day: Day, meal: Meal, recipe: RecipeId): Plan =>
  editMeal(plan, day, meal, (m) => ({ where: "order", eaters: m.eaters, recipe }))

export const eatHome = (plan: Plan, day: Day, meal: Meal): Plan =>
  editMeal(plan, day, meal, (m) => ({ where: "home", eaters: m.eaters, servings: [] }))

/** Give a cooking's free plates back to the automatic share. */
export const shareCooking = (plan: Plan, id: CookingId): Plan =>
  mapCooking(plan, id, (c) => ({
    id: c.id,
    recipe: c.recipe,
    day: c.day,
    mult: c.mult,
    ...(c.proposal && { proposal: c.proposal }),
  }))

/** Give a meal back to the automatic share. */
export const autoShare = (plan: Plan, day: Day, meal: Meal): Plan =>
  editMeal(plan, day, meal, (m) =>
    m.where === "home" ? { where: "home", eaters: m.eaters, servings: [] } : m,
  )

export const setNoCook = (plan: Plan, day: Day, on: boolean): Plan => ({
  ...plan,
  noCookDays: on
    ? [...new Set([...plan.noCookDays, day])].toSorted()
    : plan.noCookDays.filter((d) => d !== day),
})

/**
 * Not cooking on `day`: its cookings move to the next day the owner can cook, and their servings
 * are trimmed to what they can still give.
 */
export function skipCooking(plan: Plan, day: Day): { readonly plan: Plan; readonly movedTo: Day } {
  let to = addDays(day, 1)
  while (plan.noCookDays.includes(to)) to = addDays(to, 1)
  const ids = plan.cookings.filter((c) => c.day === day).map((c) => c.id)
  const moved = ids.reduce(
    (p, id) =>
      trim(
        mapCooking(p, id, (c) => ({ ...c, day: to })),
        id,
      ),
    setNoCook(plan, day, true),
  )
  return { plan: moved, movedTo: to }
}

export const toggleBought = (plan: Plan, key: string): Plan => ({
  ...plan,
  bought: plan.bought.includes(key) ? plan.bought.filter((k) => k !== key) : [...plan.bought, key],
})
