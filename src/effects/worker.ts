// The service worker that keeps the app working offline (C1).
import { registerSW } from "virtual:pwa-register"

/**
 * Register the service worker. A new version takes over on the next load.
 * @effects registers a service worker
 */
export function startWorker(): void {
  if ("serviceWorker" in navigator) registerSW({ immediate: true })
}
