// Finding recipes: by text over name, category and ingredients, and by kind, time, yield and ingredient.
import { recipeMinutes } from "./kitchen"
import type { IngredientId, Plan, Recipe, RecipeKind } from "./model"

export type RecipeFilter = {
  readonly text: string
  readonly kind: RecipeKind | "all"
  /** At most these minutes, or null for any. */
  readonly maxMinutes: number | null
  /** At least these plates, or null for any. */
  readonly minPlates: number | null
  readonly ingredient: IngredientId | null
}

export const ANY_RECIPE: RecipeFilter = {
  text: "",
  kind: "all",
  maxMinutes: null,
  minPlates: null,
  ingredient: null,
}

const haystack = (plan: Plan, r: Recipe): string =>
  [
    r.name,
    r.category,
    ...r.ingredients.flatMap((i) => {
      const known = plan.ingredients[i.ingredient]
      return known ? [known.name] : []
    }),
  ]
    .join(" ")
    .toLowerCase()

export const filterRecipes = (plan: Plan, f: RecipeFilter): readonly Recipe[] =>
  plan.recipes.filter(
    (r) =>
      (f.kind === "all" || r.kind === f.kind) &&
      haystack(plan, r).includes(f.text.trim().toLowerCase()) &&
      (f.maxMinutes === null || recipeMinutes(r) <= f.maxMinutes) &&
      (f.minPlates === null || r.plates >= f.minPlates) &&
      (f.ingredient === null || r.ingredients.some((i) => i.ingredient === f.ingredient)),
  )

const GROUP_PREFIX: Readonly<Record<Recipe["kind"], string>> = {
  meal: "",
  snack: "Snack, ",
  order: "Pedido, ",
}

/** The group a recipe is listed under: its category, with snacks and orders apart. */
export const groupOf = (r: Recipe): string => `${GROUP_PREFIX[r.kind]}${r.category}`

/** Recipes grouped by `groupOf`, groups in alphabetical order. */
export function grouped(rs: readonly Recipe[]): readonly [string, readonly Recipe[]][] {
  const groups = new Map<string, Recipe[]>()
  for (const r of rs) {
    const g = groupOf(r)
    const list = groups.get(g)
    if (list) list.push(r)
    else groups.set(g, [r])
  }
  return [...groups].toSorted(([a], [b]) => a.localeCompare(b, "es"))
}

/** The ingredients some recipe uses, by name, for the ingredient filter. */
export const usedIngredients = (plan: Plan): readonly [IngredientId, string][] =>
  [...new Set(plan.recipes.flatMap((r) => r.ingredients.map((i) => i.ingredient)))]
    .flatMap((id) => {
      const known = plan.ingredients[id]
      return known ? [[id, known.name] as [IngredientId, string]] : []
    })
    .toSorted((a, b) => a[1].localeCompare(b[1], "es"))
