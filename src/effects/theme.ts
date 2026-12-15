// Light or dark, chosen per device: it lives in this browser, outside the plan and its file.
import { useSyncExternalStore } from "react"

export type Theme = "light" | "dark" | "system"

const KEY = "comidainas-theme"
const DARK = "(prefers-color-scheme: dark)"

let current: Theme = "system"
const listeners = new Set<() => void>()

const isTheme = (v: string | null): v is Theme => v === "light" || v === "dark" || v === "system"

function apply(): void {
  const dark = current === "dark" || (current === "system" && matchMedia(DARK).matches)
  document.documentElement.classList.toggle("dark", dark)
}

/**
 * Read the saved theme and follow the system's while it is "system". Runs before the first render.
 * @effects reads localStorage, writes the document's class, listens to the system theme
 */
export function startTheme(): void {
  try {
    const saved = localStorage.getItem(KEY)
    if (isTheme(saved)) current = saved
  } catch {
    // A browser that blocks storage keeps the system theme for this visit.
  }
  apply()
  matchMedia(DARK).addEventListener("change", apply)
}

/**
 * @effects writes localStorage and the document's class
 */
export function setTheme(t: Theme): void {
  current = t
  try {
    localStorage.setItem(KEY, t)
  } catch {
    // A browser that blocks storage keeps the choice until the tab closes.
  }
  apply()
  for (const l of listeners) l()
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/**
 * The theme chosen.
 * @effects subscribes to theme changes
 */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, () => current)
