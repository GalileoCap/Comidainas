// Cooking mode: where the cook is in the day's steps, and the alarms of the steps that run alone.
import type { Placed } from "./kitchen"

export type Alarm = {
  /** A step's id, or a reminder's. */
  readonly id: string
  readonly text: string
  /** Seconds of the session's clock when it rings. */
  readonly at: number
}

/** `at` 0 is preparing ingredients and utensils, n is the nth step, past the last is done. */
export type Session = {
  readonly at: number
  readonly alarms: readonly Alarm[]
  readonly reminders: number
}

export const startSession = (): Session => ({ at: 0, alarms: [], reminders: 0 })

/** Seconds an alarm is put off by. */
export const SNOOZE_SECONDS = 60

/**
 * Go to step `n`. Steps left behind are done, and a step that runs alone sets its alarm. Going
 * back before a step clears its alarm, so going back and forth never doubles one.
 */
export function goTo(s: Session, order: readonly Placed[], n: number, now: number): Session {
  const to = Math.max(0, Math.min(order.length + 1, n))
  const alarms = [...s.alarms]
  for (let j = Math.max(1, s.at); j < to; j++) {
    const t = order[j - 1]
    if (t?.passive && !alarms.some((a) => a.id === t.id))
      alarms.push({ id: t.id, text: t.text, at: now + t.minutes * 60 })
  }
  const undone = new Set(order.slice(Math.max(0, to - 1)).map((t) => t.id))
  return { ...s, at: to, alarms: alarms.filter((a) => !undone.has(a.id)) }
}

export const ringing = (s: Session, now: number): readonly Alarm[] =>
  s.alarms.filter((a) => a.at <= now)

export const snooze = (s: Session, id: string, now: number): Session => ({
  ...s,
  alarms: s.alarms.map((a) =>
    a.id === id ? { ...a, at: Math.max(a.at, now) + SNOOZE_SECONDS } : a,
  ),
})

export const cancel = (s: Session, id: string): Session => ({
  ...s,
  alarms: s.alarms.filter((a) => a.id !== id),
})

export function remind(s: Session, text: string, minutes: number, now: number): Session {
  const reminders = s.reminders + 1
  return {
    ...s,
    reminders,
    alarms: [...s.alarms, { id: `rec${reminders}`, text, at: now + minutes * 60 }],
  }
}

/** Minutes left: the plan from the step the cook is on, or the clock if it runs behind. */
export function minutesLeft(
  s: Session,
  order: readonly Placed[],
  total: number,
  now: number,
): number {
  const planned = s.at <= 0 ? 0 : s.at > order.length ? total : (order[s.at - 1]?.start ?? total)
  return Math.max(0, total - Math.max(planned, now / 60))
}
