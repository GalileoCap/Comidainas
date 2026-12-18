// The plan as records that sync moves one by one, the clock that orders their changes, and the
// plan built back from them (A45, docs/plan-sync.md).
import { servedAt } from "./batches"
import { type DecodeError, decodeExport } from "./document"
import { discountId, emptyPlan, type MealEntry, type Plan, type Snack } from "./model"
import { priceParts, productParts } from "./prices"
import type { Result } from "./result"

/** A moment, in milliseconds since the epoch. */
export type Millis = number & { readonly __brand: "Millis" }
export const millis = (n: number): Millis => n as Millis

/**
 * When a record changed, by a hybrid logical clock: the moment, a counter for changes within one
 * moment, and the device. Two stamps compare as strings, so the server orders them unread.
 */
export type Stamp = string & { readonly __brand: "Stamp" }

/** A record's value as the plan holds it, or the last value it had when it was deleted. */
export type Change = { readonly key: string; readonly value: unknown; readonly deleted: boolean }
export type Stored = Change & { readonly stamp: Stamp }

/** Fields that are one record each. */
const WHOLE = [
  "noShopWeekdays",
  "noCookDays",
  "eaters",
  "utensils",
  "snacks",
  "goals",
  "extraTrip",
] as const
/** Fields keyed by id, one record per key. */
const MAPS = [
  "ingredients",
  "stock",
  "lasting",
  "purchases",
  "meals",
  "daySnacks",
  "people",
  "stores",
  "prices",
  "products",
  "payments",
  "discounts",
  "chainDiscounts",
  "discountsOff",
] as const
/** Lists of things with an id, one record per thing, sorted by id when built back. */
const LISTS = ["recipes", "cookings"] as const
/** The ticked shopping items, one record per item. */
const BOUGHT = "bought"

const MS_DIGITS = 13
const COUNT_DIGITS = 6
/** The stamp before every other. */
export const FIRST_STAMP = `${"0".repeat(MS_DIGITS)}.${"0".repeat(COUNT_DIGITS)}.` as Stamp

const stampOf = (ms: number, count: number, device: string): Stamp =>
  `${String(ms).padStart(MS_DIGITS, "0")}.${String(count).padStart(COUNT_DIGITS, "0")}.${device}` as Stamp

/** The stamp of this device's next change: after `last`, which is the latest stamp it has seen. */
export function nextStamp(last: Stamp, now: Millis, device: string): Stamp {
  const ms = Number(last.slice(0, MS_DIGITS))
  const count = Number(last.slice(MS_DIGITS + 1, MS_DIGITS + 1 + COUNT_DIGITS))
  return now > ms ? stampOf(now, 0, device) : stampOf(ms, count + 1, device)
}

/** Of two versions of a record, the one that changed last. */
export const newer = (held: Stored | undefined, came: Stored): Stored =>
  held !== undefined && held.stamp >= came.stamp ? held : came

/** The plan as records, by key. The device and its `seq` are the device's and are left out. */
export function planRecords(plan: Plan): Readonly<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  for (const f of WHOLE) out[f] = plan[f]
  for (const f of MAPS) for (const [k, v] of Object.entries(plan[f])) out[`${f}/${k}`] = v
  for (const f of LISTS) for (const v of plan[f]) out[`${f}/${v.id}`] = v
  for (const k of plan.bought) out[`${BOUGHT}/${k}`] = true
  return out
}

/** The records `after` changed from `before`. A deleted one carries the value it had. */
export function changes(before: Plan, after: Plan): readonly Change[] {
  const was = planRecords(before)
  const is = planRecords(after)
  const out: Change[] = []
  for (const [key, value] of Object.entries(is))
    if (!(key in was) || JSON.stringify(was[key]) !== JSON.stringify(value))
      out.push({ key, value, deleted: false })
  for (const [key, value] of Object.entries(was))
    if (!(key in is)) out.push({ key, value, deleted: true })
  return out
}

const fieldOf = (key: string): [string, string] => {
  const at = key.indexOf("/")
  return at < 0 ? [key, ""] : [key.slice(0, at), key.slice(at + 1)]
}

/** The exported document the records make, with every list sorted by key. */
function documentOf(values: Readonly<Record<string, unknown>>, device: string, seq: number) {
  const maps: Record<string, Record<string, unknown>> = {}
  for (const f of MAPS) maps[f] = {}
  const lists: Record<string, unknown[]> = { [BOUGHT]: [] }
  for (const f of LISTS) lists[f] = []
  const whole: Record<string, unknown> = {}
  for (const key of Object.keys(values).toSorted()) {
    const [field, id] = fieldOf(key)
    const value = values[key]
    if (field === BOUGHT) lists[BOUGHT]?.push(id)
    else if (field in maps) (maps[field] as Record<string, unknown>)[id] = value
    else if (field in lists) lists[field]?.push(value)
    else whole[field] = value
  }
  return { app: "comidainas", plan: { version: 1, device, seq, ...whole, ...maps, ...lists } }
}

const snackUses = (s: Snack): string =>
  "ingredient" in s ? `ingredients/${s.ingredient}` : `recipes/${s.recipe}`

const mealUses = (m: MealEntry): readonly string[] =>
  m.where === "order" ? [`recipes/${m.recipe}`] : servedAt(m).map((s) => `cookings/${s.cooking}`)

/** The keys of the records `key`'s record names. */
function uses(p: Plan, key: string): readonly string[] {
  const [field, id] = fieldOf(key)
  switch (field) {
    case "meals": {
      const m = p.meals[id as keyof Plan["meals"]]
      return m === undefined ? [] : mealUses(m)
    }
    case "cookings": {
      const c = p.cookings.find((x) => x.id === id)
      return c === undefined ? [] : [`recipes/${c.recipe}`]
    }
    case "recipes": {
      const r = p.recipes.find((x) => x.id === id)
      return r === undefined ? [] : r.ingredients.map((x) => `ingredients/${x.ingredient}`)
    }
    case "daySnacks": {
      const snacks = p.daySnacks[id as keyof Plan["daySnacks"]]
      return snacks === undefined ? [] : snacks.map(snackUses)
    }
    case "snacks":
      return Object.values(p.snacks).flatMap((week) => Object.values(week).flat().map(snackUses))
    case "purchases":
      return [`ingredients/${id.slice(11)}`]
    case "stock":
    case "lasting":
      return [`ingredients/${id}`]
    case "prices": {
      const [ing, store] = priceParts(id)
      return [`ingredients/${ing}`, `stores/${store}`]
    }
    case "products": {
      const parts = productParts(id)
      return parts === undefined ? [] : [`ingredients/${parts[0]}`]
    }
    case "discounts": {
      const d = p.discounts[discountId(id)]
      if (d === undefined) return []
      const pay = `payments/${d.payment}`
      return "store" in d.where ? [pay, `stores/${d.where.store}`] : [pay]
    }
    default:
      return []
  }
}

/**
 * The plan the records make on this device. A record missing is the empty plan's. A deleted record
 * that a kept one still names comes back with its last value, so a deletion crossed with an edit
 * on another device loses neither and the plan still reads.
 */
export function planFrom(
  records: Readonly<Record<string, Stored>>,
  device: string,
  seq: number,
): Result<Plan, DecodeError> {
  const base = planRecords(emptyPlan(device))
  const every: Record<string, unknown> = { ...base }
  for (const r of Object.values(records)) every[r.key] = r.value
  const whole = decodeExport(documentOf(every, device, seq))
  if (!whole.ok) return whole
  const kept = new Set(Object.keys(every).filter((k) => !records[k]?.deleted))
  const pending = [...kept]
  for (let key = pending.pop(); key !== undefined; key = pending.pop())
    for (const used of uses(whole.value, key))
      if (!kept.has(used) && used in every) {
        kept.add(used)
        pending.push(used)
      }
  const values = Object.fromEntries([...kept].map((k) => [k, every[k]]))
  return decodeExport(documentOf(values, device, seq))
}
