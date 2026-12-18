// The clock: today's Day for the core, and ticks for the screens that show time passing.
import { useSyncExternalStore } from "react"
import { type Day, dayAt } from "@/core/days"

/**
 * The Day it is now in the browser's time zone.
 * @effects reads the clock
 */
export const today = (): Day => dayAt(Date.now(), new Date().getTimezoneOffset())

/**
 * The Day a moment fell on in the browser's time zone, as it was then.
 * @effects reads the time zone
 */
export const dayOfMoment = (ms: number): Day => dayAt(ms, new Date(ms).getTimezoneOffset())

/**
 * Milliseconds since the epoch.
 * @effects reads the clock
 */
export const nowMs = (): number => Date.now()

/** How often today is checked again, so the app turns the day at midnight. */
const DAY_CHECK_MS = 60_000

const subscribeEvery =
  (ms: number) =>
  (notify: () => void): (() => void) => {
    const id = setInterval(notify, ms)
    return () => clearInterval(id)
  }

const everyMinute = subscribeEvery(DAY_CHECK_MS)

/**
 * Today, kept current while the app stays open.
 * @effects reads the clock, sets an interval
 */
export const useToday = (): Day => useSyncExternalStore(everyMinute, today)

const SECOND_MS = 1000
const everySecond = subscribeEvery(SECOND_MS)
const wholeSecond = (): number => Math.floor(Date.now() / SECOND_MS) * SECOND_MS

/**
 * The clock in milliseconds, rendered again each second.
 * @effects reads the clock, sets an interval
 */
export const useSecondClock = (): number => useSyncExternalStore(everySecond, wholeSecond)
