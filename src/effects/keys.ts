// Keyboard shortcuts on the whole window.
import { useEffect, useRef } from "react"

/** A key pressed outside a text field. */
export type KeyPress = {
  readonly key: string
  /** Cmd on a Mac, Ctrl elsewhere. */
  readonly mod: boolean
  readonly shift: boolean
  /** Call it to keep the browser from acting on the key too. */
  readonly prevent: () => void
}

const inField = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && t.matches("input, textarea, select, [contenteditable]")

/**
 * Call `handler` on each key pressed outside a text field, while the component is mounted.
 * @effects listens to keydown on the window
 */
export function useKeys(handler: (k: KeyPress) => void): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const listen = (e: KeyboardEvent): void => {
      if (inField(e.target)) return
      latest.current({
        key: e.key,
        mod: e.metaKey || e.ctrlKey,
        shift: e.shiftKey,
        prevent: () => e.preventDefault(),
      })
    }
    window.addEventListener("keydown", listen)
    return () => window.removeEventListener("keydown", listen)
  }, [])
}
