// The alarm's sound, and keeping the screen on while cooking.
import { useSyncExternalStore } from "react"
import { err, ok, type Result } from "@/core/result"

/** A short tone: the pitch, and how long it lasts. */
const BEEP_HZ = 880
const BEEP_SECONDS = 0.25

let context: AudioContext | null = null
/** Set once a beep fails, so the screen can say the alarms are silent. */
let silent = false
const listeners = new Set<() => void>()

/**
 * Play a short tone. A browser without audio, or one that has not let the page play sound yet,
 * is reported, so the screen can say the alarm is silent.
 * @effects plays sound
 */
export function beep(): Result<null, "no-audio"> {
  try {
    context ??= new AudioContext()
    if (context.state === "suspended") void context.resume()
    const osc = context.createOscillator()
    osc.frequency.value = BEEP_HZ
    osc.connect(context.destination)
    osc.start()
    osc.stop(context.currentTime + BEEP_SECONDS)
    return ok(null)
  } catch {
    if (!silent) {
      silent = true
      for (const l of listeners) l()
    }
    return err("no-audio")
  }
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/**
 * Whether a beep has failed in this tab.
 * @effects reads the sound state
 */
export const useSilent = (): boolean => useSyncExternalStore(subscribe, () => silent)

/**
 * Keep the screen on until the returned function is called. A browser without the Wake Lock API
 * leaves the screen as it is, and the function does nothing.
 * @effects holds a screen wake lock
 */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null
  let released = false
  if ("wakeLock" in navigator) {
    navigator.wakeLock.request("screen").then(
      (l) => {
        if (released) void l.release()
        else lock = l
      },
      () => undefined,
    )
  }
  return () => {
    released = true
    void lock?.release()
  }
}
