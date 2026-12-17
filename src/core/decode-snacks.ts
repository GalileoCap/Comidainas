// The file decoder's part for what each person eats between meals (A38). A file written before it
// has nothing between meals.

import { parseDay } from "./days"
import { Bad, list, obj, positive, record, str } from "./decode"
import {
  daySnacksKey,
  ingredientId,
  NO_SNACKS,
  PEOPLE,
  type Plan,
  recipeId,
  type Snack,
  type WeekSnacks,
} from "./model"

function snackOf(v: unknown, at: string): Snack | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  if (o["ingredient"] !== undefined) {
    const id = str(o["ingredient"], `${at}.ingredient`)
    const amount = positive(o["amount"], `${at}.amount`)
    if (id instanceof Bad) return id
    if (amount instanceof Bad) return amount
    return { ingredient: ingredientId(id), amount }
  }
  const id = str(o["recipe"], `${at}.recipe`)
  const portions = positive(o["portions"], `${at}.portions`)
  if (id instanceof Bad) return id
  if (portions instanceof Bad) return portions
  return { recipe: recipeId(id), portions }
}

const snacksOf = (v: unknown, at: string): readonly Snack[] | Bad => list(v, at, snackOf)

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const

export function weekSnacksOf(v: unknown, at: string): WeekSnacks | Bad {
  if (v === undefined) return NO_SNACKS
  const o = obj(v, at)
  if (o instanceof Bad) return o
  let out = NO_SNACKS
  for (const p of PEOPLE) {
    const days = obj(o[p], `${at}.${p}`)
    if (days instanceof Bad) return days
    let week = NO_SNACKS[p]
    for (const d of WEEKDAYS) {
      const s = snacksOf(days[String(d)], `${at}.${p}.${d}`)
      if (s instanceof Bad) return s
      week = { ...week, [d]: s }
    }
    out = { ...out, [p]: week }
  }
  return out
}

export function daySnacksOf(v: unknown, at: string): Plan["daySnacks"] | Bad {
  if (v === undefined) return {}
  const r = record(v, at, snacksOf)
  if (r instanceof Bad) return r
  const out: Record<string, readonly Snack[]> = {}
  for (const [k, s] of Object.entries(r)) {
    const [d, p] = k.split("|")
    const day = d === undefined ? null : parseDay(d)
    const person = PEOPLE.find((x) => x === p)
    if (day === null || !day.ok || person === undefined) return new Bad(`${at}.${k}`)
    out[daySnacksKey(day.value, person)] = s
  }
  return out
}
