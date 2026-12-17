// Recipe edits: saving a draft, creating ingredients, and reordering steps.
import { stepDeps } from "./kitchen"
import {
  type Ingredient,
  type IngredientId,
  ingredientId,
  NOT_AHEAD,
  nextId,
  type Plan,
  plates,
  type Recipe,
  type RecipeId,
  type RecipeIngredient,
  recipeId,
  type Step,
} from "./model"
import { err, ok, type Result } from "./result"
import { converts } from "./units"

/** An ingredient a draft names that is not in the catalog yet. */
export type NewIngredient = {
  readonly name: string
  /** A spice keeps the unit and days typed, unused, in case the form turns it back into a food. */
  readonly spice: boolean
  readonly unit: string
  readonly keepsDays: number
}

export type DraftIngredient =
  | { readonly ingredient: IngredientId; readonly amount: number; readonly unit?: string }
  | {
      readonly ingredient: null
      /** Stands for the ingredient in the draft's steps until saving creates it. */
      readonly key: IngredientId
      readonly amount: number
      readonly proposed: NewIngredient
    }

/** What a draft's steps call a row: its ingredient, or the key of one still new. */
export const rowKey = (row: DraftIngredient): IngredientId =>
  row.ingredient === null ? row.key : row.ingredient

/** A key no row of the draft has. Catalog ids are letters and digits, so "+" never clashes. */
export const freshKey = (rows: readonly DraftIngredient[]): IngredientId => {
  const used = new Set<string>(rows.map(rowKey))
  let n = rows.length + 1
  while (used.has(`+${n}`)) n++
  return ingredientId(`+${n}`)
}

/** A recipe being edited: its ingredients may still be new to the catalog. */
export type Draft = Omit<Recipe, "id" | "ingredients" | "side" | "blended"> & {
  readonly ingredients: readonly DraftIngredient[]
  /** The form can turn the marks off, which a saved recipe shows by leaving them out. */
  readonly side?: boolean
  readonly blended?: boolean
}

/** A recipe saved with a blank name gets this one. */
export const UNNAMED = "Sin nombre"
/** A recipe saved with a blank category goes under this one. */
export const UNCATEGORIZED = "Sin categoría"
/** The id base of an ingredient whose name has no letter or digit to make one from. */
const UNSLUGGABLE = "ingrediente"

export const UNITS = ["u", "g", "kg", "ml", "l", "paq", "atado", "lata", "planta", "cda"] as const

/** What a new recipe starts with in the form. */
export const NEW_RECIPE: Draft = {
  name: "",
  kind: "meal",
  category: "",
  liking: 2,
  plates: plates(4),
  keepsDays: 3,
  ingredients: [],
  steps: [],
}

export const NEW_STEP: Step = {
  text: "",
  minutes: 5,
  passive: false,
  after: "previous",
  utensils: [],
  ahead: NOT_AHEAD,
  ingredients: [],
}

export const NEW_INGREDIENT: NewIngredient = { name: "", spice: false, unit: "u", keepsDays: 7 }

export const draftOf = (r: Recipe): Draft => ({ ...r, ingredients: r.ingredients })

export const capitalized = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

const slug = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "")

/**
 * Add an ingredient to the catalog, marked incomplete until its nutrition and price are loaded.
 * One with the same name, ignoring case, is reused. A blank name is refused with null.
 */
export function createIngredient(plan: Plan, n: NewIngredient): [IngredientId, Plan] | null {
  const name = n.name.trim()
  if (!name) return null
  const same = Object.entries(plan.ingredients).find(
    ([, v]) => v.name.toLowerCase() === name.toLowerCase(),
  )
  if (same) return [ingredientId(same[0]), plan]
  const base = slug(name) || UNSLUGGABLE
  let key = base
  for (let k = 2; plan.ingredients[ingredientId(key)]; k++) key = `${base}${k}`
  const id = ingredientId(key)
  const ingredient: Ingredient = n.spice
    ? { kind: "spice", name: capitalized(name), incomplete: true }
    : {
        kind: "food",
        name: capitalized(name),
        unit: n.unit,
        keepsDays: n.keepsDays,
        incomplete: true,
      }
  return [id, { ...plan, ingredients: { ...plan.ingredients, [id]: ingredient } }]
}

/**
 * The names of the draft's ingredients written in a unit they have no grams for (A42): saving
 * waits for them.
 */
export const unweighed = (plan: Plan, d: Draft): readonly string[] =>
  d.ingredients.flatMap((i) => {
    if (i.ingredient === null || i.unit === undefined) return []
    const ing = plan.ingredients[i.ingredient]
    return ing?.kind === "food" && converts(ing, i.unit) ? [] : [ing?.name ?? i.ingredient]
  })

/**
 * Save a draft as a new recipe or over `id`. New ingredients with a name are created, the ones
 * without a name are dropped, and steps keep only ingredients the recipe has. An order keeps no
 * ingredients or steps. A draft with an ingredient in a unit it has no grams for is refused with
 * their names.
 */
export function saveRecipe(
  plan: Plan,
  typed: Draft,
  id: RecipeId | null,
): Result<[RecipeId, Plan], readonly string[]> {
  // An order is bought ready: what the form held for cooking it is not kept.
  const draft = typed.kind === "order" ? { ...typed, ingredients: [], steps: [] } : typed
  const missing = unweighed(plan, draft)
  if (missing.length > 0) return err(missing)
  let out = plan
  const ingredients: RecipeIngredient[] = []
  const created = new Map<IngredientId, IngredientId>()
  for (const i of draft.ingredients) {
    if (i.ingredient !== null) {
      const own = i.unit === undefined || i.unit === ownUnit(plan, i.ingredient)
      ingredients.push({
        ingredient: i.ingredient,
        amount: i.amount,
        ...(own ? {} : { unit: i.unit }),
      })
      continue
    }
    const made = createIngredient(out, i.proposed)
    if (!made) continue
    out = made[1]
    created.set(i.key, made[0])
    ingredients.push({ ingredient: made[0], amount: i.amount })
  }
  const has = new Set(ingredients.map((i) => i.ingredient))
  const steps = draft.steps.map((s) => ({
    ...s,
    ingredients: s.ingredients.map((x) => created.get(x) ?? x).filter((x) => has.has(x)),
  }))
  // Only a meal goes along with another dish, and only a snack is blended.
  const { side, blended, ...rest } = draft
  const body = {
    ...rest,
    ...(draft.kind === "meal" && side === true && { side }),
    ...(draft.kind === "snack" && blended === true && { blended }),
    name: draft.name.trim() || UNNAMED,
    category: draft.category.trim() || UNCATEGORIZED,
    ingredients,
    steps,
  }
  if (id !== null)
    return ok([
      id,
      { ...out, recipes: out.recipes.map((r) => (r.id === id ? { ...body, id } : r)) },
    ])
  const [fresh, next] = nextId(out, "r")
  const rid = recipeId(fresh)
  return ok([rid, { ...next, recipes: [...next.recipes, { ...body, id: rid }] }])
}

/** The unit an ingredient counts in, or none for a spice. */
const ownUnit = (plan: Plan, id: IngredientId): string | undefined => {
  const ing = plan.ingredients[id]
  return ing?.kind === "food" ? ing.unit : undefined
}

/**
 * Steps in a new order, given as the old indices. A removed step hands its dependencies to the
 * steps that waited for it, and a dependency left pointing at a later step is dropped.
 */
export function reorderSteps(steps: readonly Step[], order: readonly number[]): readonly Step[] {
  const position = new Map(order.map((old, k) => [old, k]))
  const expand = (j: number): readonly number[] => {
    const at = position.get(j)
    return at === undefined ? stepDeps(steps, j).flatMap(expand) : [at]
  }
  return order.flatMap((old, k) => {
    const s = steps[old]
    if (!s) return []
    const after = [...new Set(stepDeps(steps, old).flatMap(expand))]
      .filter((j) => j < k)
      .toSorted((a, b) => a - b)
    return [{ ...s, after }]
  })
}

/** What a new ingredient with no name yet is called where it is listed. */
export const NEW_NAME = "Nuevo ingrediente"

/** The recipe's ingredients a step can use, with their names, the new ones included. */
export const draftIngredients = (plan: Plan, d: Draft): readonly [IngredientId, string][] =>
  d.ingredients.flatMap((i): [IngredientId, string][] => {
    if (i.ingredient === null) return [[i.key, i.proposed.name.trim() || NEW_NAME]]
    const known = plan.ingredients[i.ingredient]
    return known ? [[i.ingredient, known.name]] : []
  })
