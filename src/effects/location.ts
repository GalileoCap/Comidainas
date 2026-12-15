// The route in the hash: GitHub Pages serves one index.html, so the screen lives after "#".
import { useSyncExternalStore } from "react"
import { parseRoute, type Route, routeHash } from "@/core/route"

const subscribe = (notify: () => void): (() => void) => {
  window.addEventListener("hashchange", notify)
  return () => window.removeEventListener("hashchange", notify)
}

const currentHash = (): string => window.location.hash

/**
 * The route the hash names, rendered again when it changes.
 * @effects reads the location, listens to hashchange
 */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, currentHash)
  return parseRoute(hash)
}

/**
 * Go to a route, adding it to the browser's history.
 * @effects writes the location
 */
export function go(route: Route): void {
  window.location.hash = routeHash(route)
}
