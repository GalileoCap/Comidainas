// How numbers, days and durations read in Spanish.
import { addDays, type Day, dayOfMonth, monthOf, weekday } from "./days"

export const WEEKDAY_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"] as const
export const WEEKDAY_LONG = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const
export const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const
export const LIKING = { 1: "poco", 2: "normal", 3: "mucho" } as const
export const MEAL_NAME = { lunch: "Almuerzo", dinner: "Cena" } as const

/** "lun 14" */
export const short = (d: Day): string => `${WEEKDAY_SHORT[weekday(d)]} ${dayOfMonth(d)}`

/** "Lunes 14" */
export const long = (d: Day): string => `${WEEKDAY_LONG[weekday(d)]} ${dayOfMonth(d)}`

/** "14 de diciembre" */
export const dateLine = (d: Day): string => `${dayOfMonth(d)} de ${MONTHS[monthOf(d)]}`

/** "hoy", "mañana" or "lun 14" */
export const relative = (d: Day, today: Day): string =>
  d === today ? "hoy" : d === addDays(today, 1) ? "mañana" : short(d)

/** "1 h 20 min", "45 min" */
export const hm = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${Math.floor(minutes / 60)} h`
}

/** "1:05" */
export const mmss = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

/** An amount with at most two decimals and none trailing: 1.5, 200, 0.25. */
export const amount = (n: number): string =>
  Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)))

/** "1 plato", "3 platos" */
export const plural = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`

/** Where a plate eaten on `day` comes from: "de hoy", "de ayer", "del lun 14". */
export const madeWhen = (cooked: Day, day: Day): string =>
  cooked === day ? "de hoy" : addDays(cooked, 1) === day ? "de ayer" : `del ${short(cooked)}`

/** "14 al 20 de diciembre", or "29 de diciembre al 4 de enero" across months. */
export const span = (from: Day, to: Day): string =>
  monthOf(from) === monthOf(to)
    ? `${dayOfMonth(from)} al ${dateLine(to)}`
    : `${dateLine(from)} al ${dateLine(to)}`
