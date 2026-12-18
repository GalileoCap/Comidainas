// A Day is a calendar date, YYYY-MM-DD, with no time zone (docs/design.md).
import { err, ok, type Result } from "./result"

export type Day = string & { readonly __brand: "Day" }

/** 0 is Sunday, as `Date.getUTCDay` counts. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** The week as the Semana shows it, Monday first. */
export const WEEK: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0]

const MS_PER_DAY = 86_400_000
const SHAPE = /^\d{4}-\d{2}-\d{2}$/

const toMs = (d: Day): number =>
  Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)))

const fromMs = (ms: number): Day => new Date(ms).toISOString().slice(0, 10) as Day

export function parseDay(s: string): Result<Day, "not-a-day"> {
  if (!SHAPE.test(s)) return err("not-a-day")
  const d = s as Day
  return fromMs(toMs(d)) === s ? ok(d) : err("not-a-day")
}

/** The Day a clock reading falls on, in the zone whose offset is given. Only `effects/clock.ts` reads the clock. */
export const dayAt = (ms: number, offsetMinutes: number): Day => fromMs(ms - offsetMinutes * 60_000)

export const addDays = (d: Day, n: number): Day => fromMs(toMs(d) + n * MS_PER_DAY)

/** Whole days from `b` to `a`. */
export const diffDays = (a: Day, b: Day): number => Math.round((toMs(a) - toMs(b)) / MS_PER_DAY)

export const weekday = (d: Day): Weekday => new Date(toMs(d)).getUTCDay() as Weekday

/** The Monday that starts the week of `d`. */
export const weekStart = (d: Day): Day => addDays(d, -((weekday(d) + 6) % 7))

export const weekOf = (start: Day): readonly Day[] =>
  [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(start, i))

export const dayOfMonth = (d: Day): number => Number(d.slice(8, 10))

/** The first day of the month of `d`. */
export const monthStart = (d: Day): Day => addDays(d, 1 - dayOfMonth(d))

/** 0 is January. */
export const monthOf = (d: Day): number => Number(d.slice(5, 7)) - 1
