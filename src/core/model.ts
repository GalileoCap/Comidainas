// The plan document's types, and the makers of its units. docs/design.md names each concept.
import type { Day, Weekday } from "./days"

export type RecipeId = string & { readonly __brand: "RecipeId" }
export type CookingId = string & { readonly __brand: "CookingId" }
export type IngredientId = string & { readonly __brand: "IngredientId" }
/** A count of plates: what a batch yields or a meal receives. */
export type Plates = number & { readonly __brand: "Plates" }
/** A count of people at a meal. */
export type Diners = number & { readonly __brand: "Diners" }

export const recipeId = (s: string): RecipeId => s as RecipeId
export const cookingId = (s: string): CookingId => s as CookingId
export const ingredientId = (s: string): IngredientId => s as IngredientId
/** A whole, non-negative count. The decoder and the forms check what comes from outside. */
export const plates = (n: number): Plates => n as Plates
export const diners = (n: number): Diners => n as Diners

export type Meal = "lunch" | "dinner"
export const MEALS: readonly Meal[] = ["lunch", "dinner"]

/**
 * A meal recipe goes to lunches and dinners. A snack is cooked and kept apart from the meals (A13).
 * An order is a dish bought ready: it is never cooked, and a meal orders it (A25).
 */
export type RecipeKind = "meal" | "snack" | "order"

/** 1 a little, 2 normal, 3 a lot. */
export type Liking = 1 | 2 | 3

/** Created from a recipe, with its nutrition and price still to load. */
type Incomplete = { readonly incomplete?: true }

/** The food groups the week's nutrition counts (A10), from docs/research/nutricion.md. */
export const FOOD_GROUPS = [
  "veg",
  "starchy",
  "fruit",
  "legume",
  "wholeGrain",
  "refinedGrain",
  "dairy",
  "redMeat",
  "poultry",
  "fish",
  "egg",
  "processedMeat",
  "nuts",
  "fat",
  "sugar",
  "other",
] as const
export type FoodGroup = (typeof FOOD_GROUPS)[number]

/** A vegetable's subgroup: the guides count dark green and red or orange apart. */
export const VEG_GROUPS = ["darkGreen", "redOrange", "otherVeg"] as const
export type VegGroup = (typeof VEG_GROUPS)[number]

/** How a food is bought or weighed: the composition table has a row for each. */
export const FOOD_STATES = ["raw", "cooked", "dry"] as const
export type FoodState = (typeof FOOD_STATES)[number]

/** What 100 g of a food bring: kcal, protein and fiber in grams, sodium in milligrams. */
export type Per100g = {
  readonly kcal: number
  readonly protein: number
  readonly fiber: number
  readonly sodium: number
}

/** What the week's nutrition reads from an ingredient. */
export type Nutrition = {
  readonly group: FoodGroup
  /** Only for a vegetable. */
  readonly veg?: VegGroup
  /** Grams of one unit, for a unit that is not a weight or a volume. */
  readonly gramsPerUnit?: number
  /** Ultra-processed (NOVA 4). */
  readonly ultra?: true
  /** The row of USDA FoodData Central the nutrients come from, by its FDC id. */
  readonly fdc?: number
  /** The state of that row. Dry legumes and grains weigh more once cooked. */
  readonly state?: FoodState
  readonly per100g?: Per100g
}

/** Bought for each cooking, in an amount of its unit, and fresh for `keepsDays` (A6). */
export type Food = Incomplete & {
  readonly kind: "food"
  readonly name: string
  readonly unit: string
  /** Days it keeps fresh from the day it is bought. */
  readonly keepsDays: number
  /** Loaded in Configuración: without it the ingredient adds nothing to the week's nutrition. */
  readonly nutrition?: Nutrition
}

/** A pantry ingredient added to taste. It has no amount or expiry, and shopping skips it (A20). */
export type Spice = Incomplete & { readonly kind: "spice"; readonly name: string }

export type Ingredient = Food | Spice

export type Step = {
  readonly text: string
  readonly minutes: number
  /** Runs on its own (boiling, baking, soaking) and leaves the cook free. */
  readonly passive: boolean
  /** The steps it waits for, by index: the one before it, or a list (empty runs in parallel). */
  readonly after: "previous" | readonly number[]
  readonly utensils: readonly string[]
  /** The days before the cooking it can be done in (A19). */
  readonly ahead: AheadDays
  /** The recipe's ingredients it uses: doing it ahead brings their purchase forward. */
  readonly ingredients: readonly IngredientId[]
}

/**
 * A step can be done from `max` days before its cooking up to `min` days before: a soak the day
 * before is 1 to 1, eggs boiled within the week are 0 to 7, a frozen sofrito is 0 to 90.
 */
export type AheadDays = { readonly min: number; readonly max: number }

export const NOT_AHEAD: AheadDays = { min: 0, max: 0 }

/** A spice's amount, which nothing reads: it is used to taste. */
export const TO_TASTE = 1

export type RecipeIngredient = { readonly ingredient: IngredientId; readonly amount: number }

export type Recipe = {
  readonly id: RecipeId
  readonly name: string
  readonly kind: RecipeKind
  readonly category: string
  readonly liking: Liking
  readonly plates: Plates
  /** Days it keeps in the fridge, counting the cooking day as day 1. */
  readonly keepsDays: number
  readonly ingredients: readonly RecipeIngredient[]
  readonly steps: readonly Step[]
  /**
   * A meal recipe that usually goes along with another dish, such as a salad (A31). The automatic
   * share serves it beside the dishes of a meal, and by hand it can also be the meal itself.
   */
  readonly side?: true
}

/** A recipe cooked on a day, times `mult`. It leaves one batch. */
export type Cooking = {
  readonly id: CookingId
  readonly recipe: RecipeId
  readonly day: Day
  readonly mult: number
  /** Set while the cooking is the recommender's proposal, with its reasons. */
  readonly proposal?: { readonly reasons: readonly string[] }
  /** The owner took its plates out of a meal: the automatic share leaves its free plates alone. */
  readonly manual?: true
}

export type Serving = { readonly cooking: CookingId; readonly plates: Plates }

export type MealEntry =
  | {
      readonly where: "home"
      readonly diners: Diners
      /** The dishes that fill the meal: one plate per diner between them. */
      readonly servings: readonly Serving[]
      /** Dishes that go along with them, one portion per diner on top, filling nothing (A31). */
      readonly sides?: readonly Serving[]
      /** Chosen by hand: the automatic share leaves it alone. */
      readonly manual?: true
    }
  | { readonly where: "out"; readonly diners: Diners; readonly note?: string }
  /** Eaten at home, ordered ready: it needs no plates (A25). */
  | { readonly where: "order"; readonly diners: Diners; readonly recipe: RecipeId }

export type MealKey = `${string}|${Meal}`
export const mealKey = (day: Day, meal: Meal): MealKey => `${day}|${meal}`

/** The day a meal key names. */
export const dayOfKey = (key: string): Day => key.slice(0, 10) as Day

/** The meal a meal key names, or null when the key names none. */
export const mealOfKey = (key: string): Meal | null => {
  const m = key.slice(11)
  return m === "lunch" || m === "dinner" ? m : null
}

/** A weekly minimum or maximum over a category or a recipe, with its source. */
export type Goal = {
  readonly counts: "category" | "recipe"
  readonly which: string
  readonly min?: number
  readonly max?: number
  readonly source: "owner" | "guide"
}

export type Plan = {
  readonly version: 1
  /** The last number given to a new id. */
  readonly seq: number
  readonly noShopWeekdays: readonly Weekday[]
  readonly noCookDays: readonly Day[]
  /** The usual diners of each meal, by weekday. */
  readonly diners: WeekDiners
  /** The kitchen's utensils, one of each, sorted. */
  readonly utensils: readonly string[]
  readonly ingredients: Readonly<Record<IngredientId, Ingredient>>
  readonly recipes: readonly Recipe[]
  readonly goals: readonly Goal[]
  /** The owner eats no meat or fish, eggs and dairy yes (A33). */
  readonly vegetarian?: true
  readonly cookings: readonly Cooking[]
  /** Only the meals that differ from the default: at home with the usual diners and nothing served. */
  readonly meals: Readonly<Record<MealKey, MealEntry>>
  /** Shopping items ticked, as `day|ingredient`. */
  readonly bought: readonly string[]
}

export type MealDiners = Readonly<Record<Meal, Diners>>
export type WeekDiners = Readonly<Record<Weekday, MealDiners>>

/** The same diners every day of the week. */
export const everyDay = (d: MealDiners): WeekDiners => ({
  0: d,
  1: d,
  2: d,
  3: d,
  4: d,
  5: d,
  6: d,
})

export const DEFAULT_DINERS: WeekDiners = everyDay({ lunch: diners(1), dinner: diners(2) })

export const DEFAULT_UTENSILS: readonly string[] = [
  "bowl",
  "colador",
  "cuchillo",
  "fuente de horno",
  "molde",
  "olla chica",
  "olla grande",
  "sartén",
  "tabla",
]

/** The plan the app starts with: no recipes (A18). */
export const emptyPlan = (): Plan => ({
  version: 1,
  seq: 0,
  noShopWeekdays: [],
  noCookDays: [],
  diners: DEFAULT_DINERS,
  utensils: DEFAULT_UTENSILS,
  ingredients: {},
  recipes: [],
  goals: [],
  cookings: [],
  meals: {},
  bought: [],
})

/** A new id, and the plan that has given it. */
export function nextId(plan: Plan, prefix: string): [string, Plan] {
  const seq = plan.seq + 1
  return [`${prefix}${seq}`, { ...plan, seq }]
}

export const withMeal = (plan: Plan, day: Day, meal: Meal, entry: MealEntry): Plan => ({
  ...plan,
  meals: { ...plan.meals, [mealKey(day, meal)]: entry },
})
