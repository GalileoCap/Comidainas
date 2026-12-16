// The file decoder's part for the two people (A34): who they are and who has each meal, reading
// the counts of diners of a file written before them.
import type { Weekday } from "./days"
import { Bad, count, obj, oneOf, optional, positive, str } from "./decode"
import {
  DEFAULT_PEOPLE,
  type Eaters,
  everyDay,
  type MealEaters,
  type PersonInfo,
  type Plan,
  PRESENCES,
  type WeekEaters,
} from "./model"
import { eatersOfCount } from "./people"

const presenceOf = oneOf(PRESENCES)

export function eatersOf(v: unknown, at: string): Eaters | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const owner = presenceOf(o["owner"], `${at}.owner`)
  const partner = presenceOf(o["partner"], `${at}.partner`)
  const guests = count(o["guests"], `${at}.guests`)
  if (owner instanceof Bad) return owner
  if (partner instanceof Bad) return partner
  if (guests instanceof Bad) return guests
  return { owner, partner, guests }
}

/** Who has a meal: a file written before the two people counts diners instead (A34). */
export function eatersOrCount(v: unknown, at: string): Eaters | Bad {
  if (typeof v !== "number") return eatersOf(v, at)
  const n = count(v, at)
  return n instanceof Bad ? n : eatersOfCount(n)
}

function personOf(v: unknown, at: string): PersonInfo | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  if (name instanceof Bad) return name
  if (!name.trim()) return new Bad(`${at}.name`)
  if (o["vegetarian"] !== undefined && o["vegetarian"] !== true) return new Bad(`${at}.vegetarian`)
  const weight = optional(o["weight"], `${at}.weight`, positive)
  if (weight instanceof Bad) return weight
  return {
    name,
    ...(o["vegetarian"] === true && { vegetarian: true as const }),
    ...(weight !== undefined && { weight }),
  }
}

/** The two people, or the default ones for a file written before them (A34). */
export function peopleOf(v: unknown, at: string): Plan["people"] | Bad {
  if (v === undefined) return DEFAULT_PEOPLE
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const owner = personOf(o["owner"], `${at}.owner`)
  const partner = personOf(o["partner"], `${at}.partner`)
  if (owner instanceof Bad) return owner
  if (partner instanceof Bad) return partner
  return { owner, partner }
}

function mealEaters(v: unknown, at: string): MealEaters | Bad {
  const d = obj(v, at)
  if (d instanceof Bad) return d
  const lunch = eatersOrCount(d["lunch"], `${at}.lunch`)
  const dinner = eatersOrCount(d["dinner"], `${at}.dinner`)
  if (lunch instanceof Bad) return lunch
  if (dinner instanceof Bad) return dinner
  return { lunch, dinner }
}

const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]

/**
 * Who usually has each meal by weekday. A file written before the two people counts diners, and
 * one written before weekdays has one lunch and one dinner for every day.
 */
export function weekEatersOf(v: unknown, at: string): WeekEaters | Bad {
  const d = obj(v, at)
  if (d instanceof Bad) return d
  if ("lunch" in d) {
    const same = mealEaters(d, at)
    return same instanceof Bad ? same : everyDay(same)
  }
  const days: Partial<Record<Weekday, MealEaters>> = {}
  for (const w of WEEKDAYS) {
    const m = mealEaters(d[String(w)], `${at}.${w}`)
    if (m instanceof Bad) return m
    days[w] = m
  }
  const { 0: sun, 1: mon, 2: tue, 3: wed, 4: thu, 5: fri, 6: sat } = days
  if (!sun || !mon || !tue || !wed || !thu || !fri || !sat) return new Bad(at)
  return { 0: sun, 1: mon, 2: tue, 3: wed, 4: thu, 5: fri, 6: sat }
}
