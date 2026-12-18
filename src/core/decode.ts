// The steps of the file decoder (A3): each checks one value and returns it, or where it is wrong.
import { type Day, parseDay, type Weekday } from "./days"

export type Obj = Readonly<Record<string, unknown>>
export const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v)

/** A decoder step returns this to stop at the first wrong field. */
export class Bad {
  readonly at: string
  constructor(at: string) {
    this.at = at
  }
}

export const obj = (v: unknown, at: string): Obj | Bad => (isObj(v) ? v : new Bad(at))
export const str = (v: unknown, at: string): string | Bad =>
  typeof v === "string" ? v : new Bad(at)
export const count = (v: unknown, at: string): number | Bad =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : new Bad(at)
export const positive = (v: unknown, at: string): number | Bad =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : new Bad(at)
/** An amount of something: a number, zero or more. */
export const amountOf = (v: unknown, at: string): number | Bad =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : new Bad(at)
export const bool = (v: unknown, at: string): boolean | Bad =>
  typeof v === "boolean" ? v : new Bad(at)
export const day = (v: unknown, at: string): Day | Bad => {
  const s = str(v, at)
  if (s instanceof Bad) return s
  const d = parseDay(s)
  return d.ok ? d.value : new Bad(at)
}
export function list<T>(
  v: unknown,
  at: string,
  item: (x: unknown, at: string) => T | Bad,
): readonly T[] | Bad {
  if (!Array.isArray(v)) return new Bad(at)
  const out: T[] = []
  for (const [i, x] of v.entries()) {
    const r = item(x, `${at}[${i}]`)
    if (r instanceof Bad) return r
    out.push(r)
  }
  return out
}
export function record<T>(
  v: unknown,
  at: string,
  item: (x: unknown, at: string) => T | Bad,
): Readonly<Record<string, T>> | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const out: Record<string, T> = {}
  for (const [k, x] of Object.entries(o)) {
    const r = item(x, `${at}.${k}`)
    if (r instanceof Bad) return r
    out[k] = r
  }
  return out
}
export const optional = <T>(
  v: unknown,
  at: string,
  item: (x: unknown, at: string) => T | Bad,
): T | undefined | Bad => (v === undefined ? undefined : item(v, at))

export const oneOf =
  <T extends string>(options: readonly T[]) =>
  (v: unknown, at: string): T | Bad =>
    options.find((o) => o === v) ?? new Bad(at)

/** A weekday, 0 for Sunday. */
export const weekdayOf = (v: unknown, at: string): Weekday | Bad => {
  const n = count(v, at)
  if (n instanceof Bad) return n
  switch (n) {
    case 0:
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return n
    default:
      return new Bad(at)
  }
}
