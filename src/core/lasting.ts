// What lasts a while (A44): oil, a spice. It is not bought for each cooking. The list asks to look
// a week before it runs out, counted from the last time it was ticked, and the owner says it ran
// out or there is still some.

import { addDays, type Day } from "./days"
import { dayOfKey, type IngredientId, ingredientId, type Plan } from "./model"

/** How long before it runs out the list asks to look. */
export const LOOK_DAYS = 7

/** How long "Todavía hay" keeps it off the list. */
export const STILL_DAYS = 7

/** How long a new ingredient that lasts lasts: the owner's oil, three months. */
export const LASTS_DAYS = 90

/** Where an ingredient that lasts stands on a day. */
export type Lasting =
  /** The owner said it ran out after it was last bought: the next trip buys it. */
  | { readonly kind: "out" }
  /** It runs out about `runsOut`, and the list asks to look from `look` on. */
  | { readonly kind: "lasts"; readonly look: Day; readonly runsOut: Day }
  /** Never ticked, so when it runs out is not known. */
  | { readonly kind: "unknown" }

/** The last day an item of the ingredient was ticked before `before`. */
function lastBought(plan: Plan, id: IngredientId, before: Day): Day | null {
  const days = plan.bought
    .filter((k) => ingredientId(k.slice(11)) === id)
    .map(dayOfKey)
    .filter((d) => d < before)
    .toSorted()
  const last = days.at(-1)
  return last === undefined ? null : last
}

/**
 * Where an ingredient that lasts `lasts` days stands, from the ticks before `before`: the list
 * passes today, so ticking today's trip leaves it as it was, and the Despensa passes tomorrow.
 * What the owner said counts while nothing was bought on its day or after it.
 */
export function lastingOn(plan: Plan, id: IngredientId, lasts: number, before: Day): Lasting {
  const bought = lastBought(plan, id, before)
  const mark = plan.lasting[id]
  const current = mark !== undefined && (bought === null || mark.day > bought) ? mark : null
  if (current?.said === "out") return { kind: "out" }
  if (bought === null) return { kind: "unknown" }
  const runsOut = addDays(bought, lasts)
  const asked = addDays(runsOut, -LOOK_DAYS)
  const still = current === null ? asked : addDays(current.day, STILL_DAYS)
  return { kind: "lasts", look: still > asked ? still : asked, runsOut }
}

/** The owner says an ingredient that lasts ran out, or that there is still some, on `day`. */
export const sayLasting = (
  plan: Plan,
  id: IngredientId,
  said: "out" | "still",
  day: Day,
): Plan => ({ ...plan, lasting: { ...plan.lasting, [id]: { said, day } } })

/** An ingredient that lasts, on the Despensa screen, with where it stands. */
export type LastingRow = {
  readonly id: IngredientId
  readonly name: string
  readonly at: Lasting
}

/** Every ingredient that lasts, where it stands with today's ticks, by name. */
export function lastingRows(plan: Plan, today: Day): readonly LastingRow[] {
  return Object.entries(plan.ingredients)
    .flatMap(([k, ing]) => {
      if (ing.lasts === undefined) return []
      const id = ingredientId(k)
      return [{ id, name: ing.name, at: lastingOn(plan, id, ing.lasts, addDays(today, 1)) }]
    })
    .toSorted((a, b) => a.name.localeCompare(b.name, "es"))
}
