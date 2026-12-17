// The screen the hash names. GitHub Pages serves one index.html, so routes live after "#".
import { type Day, parseDay } from "./days"
import { type RecipeId, recipeId } from "./model"

/** Configuración's tabs, in the order they are shown. */
export const SETTINGS_TABS = ["people", "plan", "kitchen", "app"] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

/** The slug each tab's hash carries. */
const TAB_SLUG: Readonly<Record<SettingsTab, string>> = {
  people: "personas",
  plan: "plan",
  kitchen: "cocina",
  app: "general",
}

function tabOf(slug: string | undefined): SettingsTab | null {
  const tab = SETTINGS_TABS.find((t) => TAB_SLUG[t] === slug)
  return tab === undefined ? null : tab
}

export type Route =
  | { readonly screen: "today"; readonly day: Day | null }
  | { readonly screen: "week"; readonly start: Day | null }
  | { readonly screen: "recipes"; readonly recipe: RecipeId | null }
  | { readonly screen: "recipe-edit"; readonly recipe: RecipeId | null }
  | { readonly screen: "settings"; readonly tab: SettingsTab | null }
  /** The mock of tanda 4e, between meals, until the owner decides on it. */
  | { readonly screen: "mock" }
  /** The catalogue of components, only in development (A23). */
  | { readonly screen: "catalogue"; readonly entry: string | null }

const dayOrNull = (s: string | undefined): Day | null => {
  if (s === undefined) return null
  const d = parseDay(s)
  return d.ok ? d.value : null
}

/** An unknown hash opens Today, the main screen. */
export function parseRoute(hash: string): Route {
  const [screen, arg] = hash.replace(/^#\/?/, "").split("/")
  switch (screen) {
    case "semana":
      return { screen: "week", start: dayOrNull(arg) }
    case "recetas":
      return { screen: "recipes", recipe: arg ? recipeId(decodeURIComponent(arg)) : null }
    case "editar":
      return { screen: "recipe-edit", recipe: arg ? recipeId(decodeURIComponent(arg)) : null }
    case "maqueta":
      return { screen: "mock" }
    case "catalogo":
      return { screen: "catalogue", entry: arg ? decodeURIComponent(arg) : null }
    case "configuracion":
    // Links saved as #/datos open it too.
    case "datos":
      return { screen: "settings", tab: tabOf(arg) }
    default:
      return { screen: "today", day: dayOrNull(arg) }
  }
}

export function routeHash(r: Route): string {
  switch (r.screen) {
    case "today":
      return r.day ? `#/hoy/${r.day}` : "#/hoy"
    case "week":
      return r.start ? `#/semana/${r.start}` : "#/semana"
    case "recipes":
      return r.recipe ? `#/recetas/${encodeURIComponent(r.recipe)}` : "#/recetas"
    case "recipe-edit":
      return r.recipe ? `#/editar/${encodeURIComponent(r.recipe)}` : "#/editar"
    case "settings":
      return r.tab ? `#/configuracion/${TAB_SLUG[r.tab]}` : "#/configuracion"
    case "mock":
      return "#/maqueta"
    case "catalogue":
      return r.entry ? `#/catalogo/${encodeURIComponent(r.entry)}` : "#/catalogo"
  }
}
