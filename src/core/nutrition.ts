// The week's nutrition of each person (A10, A34): what one plate of each meal they eat from home
// brings, by food group, against the weekly goals of docs/research/nutricion.md, sections 5 and 6.

import { mealAt, recipeById, sidesOf } from "./batches"
import type { Day } from "./days"
import {
  type Definition,
  definitionOf,
  type Goal,
  METRIC_KEYS,
  type Metric,
  type MetricKey,
  NOT_VEGETARIAN,
  UNSCALED,
} from "./metrics"
import {
  type Food,
  type FoodGroup,
  type IngredientId,
  MEALS,
  type MealEntry,
  type Per100g,
  type Person,
  type Plan,
  type Recipe,
  type RecipeId,
  type Serving,
  type VegGroup,
} from "./model"
import { dinersOf, MEATS } from "./people"
import { snackPlates, snacksOn } from "./snacks"

/** Grams of one portion of vegetable or fruit: the WHO's 400 g a day are about 5 portions. */
export const PORTION_GRAMS = 80

/** A plate "has" a group when it brings at least this many grams of it. */
export const MEAL_GRAMS = 50

/** Grams of one egg. */
export const EGG_GRAMS = 50

/** Grams of a portion of dairy: a cup of milk or a yogurt, as GAPA counts it. */
export const DAIRY_GRAMS = 200

/** Grams of a handful of nuts or seeds. */
export const HANDFUL_GRAMS = 30

/**
 * What a gram of a dry legume or grain weighs cooked: 100 g of dry lentils are about 250 g cooked
 * (docs/research/nutricion.md, section 2). The goals and the 50 g of a meal are cooked weights.
 */
export const COOKED_PER_DRY = 2.5

/** The groups that take water when they cook, so that their dry weight is not what is eaten. */
const SWELLS: readonly FoodGroup[] = ["legume", "wholeGrain", "refinedGrain"]

/** Milligrams in a gram, for sodium. */
const MG_PER_G = 1000

/** What a group, a subgroup or an ingredient sums before anything of it is eaten. */
const NOTHING = 0

/** Add `n` to what a map holds for `k`. */
function addTo<K>(m: Map<K, number>, k: K, n: number): void {
  m.set(k, (m.get(k) ?? NOTHING) + n)
}

/** What a map holds for `k`: nothing when it holds no entry. */
const sumOf = <K>(m: ReadonlyMap<K, number>, k: K): number => m.get(k) ?? NOTHING

/** Units whose amount is already grams, or millilitres read as grams. */
const GRAMS_PER: Readonly<Record<string, number>> = { g: 1, kg: 1000, ml: 1, l: 1000 }

/**
 * The grams of an amount of a food, or null when its unit is not a weight or a volume and it has
 * no grams per unit loaded.
 */
export function gramsOf(food: Food, amount: number): number | null {
  const per = GRAMS_PER[food.unit]
  if (per !== undefined) return amount * per
  const unit = food.nutrition?.gramsPerUnit
  return unit === undefined ? null : amount * unit
}

/** Whether the week can weigh a food's unit without grams per unit. */
export const weighsItself = (unit: string): boolean => GRAMS_PER[unit] !== undefined

/**
 * A food with its group changed. A vegetable keeps its subgroup, and starts as "other" without
 * one. Any other group drops it. Grams per unit and the ultra-processed mark stay.
 */
export function withGroup(food: Food, group: FoodGroup | null): Food {
  const { nutrition: old, ...rest } = food
  if (group === null) return rest
  const keep = {
    ...(old?.gramsPerUnit === undefined ? {} : { gramsPerUnit: old.gramsPerUnit }),
    ...(old?.ultra ? { ultra: true as const } : {}),
  }
  const veg = group === "veg" ? { veg: old?.veg ?? DEFAULT_VEG } : {}
  return { ...rest, nutrition: { group, ...veg, ...keep } }
}

/** The subgroup a food turned vegetable starts with. */
export const DEFAULT_VEG: VegGroup = "otherVeg"

/** What a plate of a meal brings, ingredient by ingredient. */
type Plate = ReadonlyMap<IngredientId, number>

/**
 * A plate of a meal at home, the same for everyone who eats it: the average of the dishes that
 * fill the meal, and a portion of each side. Null for a meal out, ordered, or with nothing served.
 */
function plateAt(plan: Plan, day: Day, meal: (typeof MEALS)[number]): Plate | null {
  const entry = mealAt(plan, day, meal)
  if (entry.where !== "home") return null
  const total = entry.servings.reduce((n, s) => n + s.plates, 0)
  const sides = sidesOf(entry)
  if (total === 0 && sides.length === 0) return null
  const out = new Map<IngredientId, number>()
  const add = (s: Serving, share: number): void => {
    const cooking = plan.cookings.find((c) => c.id === s.cooking)
    const recipe = cooking && recipeById(plan, cooking.recipe)
    if (!recipe) return
    for (const ri of recipe.ingredients)
      addTo(out, ri.ingredient, (ri.amount / recipe.plates) * share)
  }
  for (const s of entry.servings) add(s, s.plates / total)
  // A side is one portion per diner, so the owner's is a whole one when there are enough.
  for (const s of sides) add(s, Math.min(1, s.plates / dinersOf(entry.eaters)))
  return out
}

/** A nutrient of the table, which the week sums from each food's numbers per 100 g. */
type Nutrient = keyof Per100g
const NUTRIENTS: readonly Nutrient[] = ["kcal", "protein", "fiber", "sodium"]

/**
 * A plate's grams by group and vegetable subgroup, what it brings of each nutrient, the foods it
 * could not weigh, and the foods weighed with no numbers from the table.
 */
type Weighed = {
  readonly group: ReadonlyMap<FoodGroup, number>
  readonly veg: ReadonlyMap<VegGroup, number>
  readonly nutrients: ReadonlyMap<Nutrient, number>
  readonly unknown: readonly IngredientId[]
  readonly untabled: readonly IngredientId[]
}

function weigh(plan: Plan, plate: Plate): Weighed {
  const group = new Map<FoodGroup, number>()
  const veg = new Map<VegGroup, number>()
  const nutrients = new Map<Nutrient, number>()
  const unknown: IngredientId[] = []
  const untabled: IngredientId[] = []
  for (const [id, amount] of plate) {
    const ing = plan.ingredients[id]
    if (ing === undefined || ing.kind === "spice") continue
    const n = ing.nutrition
    const g = gramsOf(ing, amount)
    if (n === undefined || g === null) {
      unknown.push(id)
      continue
    }
    const eaten = n.state === "dry" && SWELLS.includes(n.group) ? g * COOKED_PER_DRY : g
    addTo(group, n.group, eaten)
    if (n.group === "veg" && n.veg) addTo(veg, n.veg, eaten)
    const per = n.per100g
    if (per) for (const k of NUTRIENTS) addTo(nutrients, k, (g * per[k]) / 100)
    else untabled.push(id)
  }
  return { group, veg, nutrients, unknown, untabled }
}

/** Blended fruit counts one portion a day at most: it does not take the place of whole fruit (A38). */
function blendedFruit(w: Weighed): Weighed {
  const group = new Map(w.group)
  group.set("fruit", Math.min(PORTION_GRAMS, sumOf(w.group, "fruit")))
  return { ...w, group }
}

export type WeekNutrition = {
  readonly metrics: readonly Metric[]
  /** Meals at home with a plate, which are what the metrics count. */
  readonly counted: number
  /** The lunches and dinners of the week, which the guides' goals are for. */
  readonly meals: number
  /** Meals eaten out or ordered: nothing is known of them. */
  readonly unknownMeals: number
  /** Meals a vegetarian eats with meat or fish on the plate. */
  readonly meatMeals: number
  /** How many of the meals counted have each recipe on the plate. */
  readonly recipes: ReadonlyMap<RecipeId, number>
  /** Foods eaten this week with no nutrition loaded, or no grams for their unit, by name. */
  readonly missing: readonly string[]
  /** Foods weighed this week with no row of the table: fiber, protein, kcal and sodium miss them. */
  readonly untabled: readonly string[]
}

/** The guides' goals with nothing scaled. */
const WHOLE_WEEK = 1

/** A goal for the share of the week's meals that were counted, with one decimal. */
const scaled = (goal: Goal, by: number): Goal => ({
  ...(goal.min !== undefined && { min: round(goal.min * by) }),
  ...(goal.max !== undefined && { max: round(goal.max * by) }),
})

/** A metric with its value, or with none when there is nothing to measure it on yet. */
function metric(def: Definition, key: MetricKey, value: number | null, by: number): Metric {
  const { goal: whole, ...d } = def
  const goal = UNSCALED.includes(key) ? whole : scaled(whole, by)
  if (value === null) return { key, ...d, ...goal, value, met: null }
  const has = goal.min !== undefined || goal.max !== undefined
  const met = has
    ? (goal.min === undefined || value >= goal.min) && (goal.max === undefined || value <= goal.max)
    : null
  return { key, ...d, ...goal, value, met }
}

const round = (n: number): number => Math.round(n * 10) / 10

/** A table nutrient's week, rounded, or nothing when no food eaten has numbers from the table. */
const whole = (n: number | null): number | null => (n === null ? null : Math.round(n))

/** Sodium's milligrams as grams with one decimal. */
const grams = (mg: number | null): number | null => (mg === null ? null : round(mg / MG_PER_G))

/** What a set of plates sums before it becomes the metrics. */
type Tally = {
  readonly sum: Map<FoodGroup, number>
  readonly veg: Map<VegGroup, number>
  readonly meals: Map<FoodGroup, number>
  readonly nutrients: Map<Nutrient, number>
  tabled: boolean
}

const emptyTally = (): Tally => ({
  sum: new Map(),
  veg: new Map(),
  meals: new Map(),
  nutrients: new Map(),
  tabled: false,
})

function addPlate(t: Tally, w: Weighed): void {
  for (const [g, n] of w.group) {
    addTo(t.sum, g, n)
    if (n >= MEAL_GRAMS) addTo(t.meals, g, 1)
  }
  for (const [v, n] of w.veg) addTo(t.veg, v, n)
  for (const [k, n] of w.nutrients) addTo(t.nutrients, k, n)
  if (w.nutrients.size > 0) t.tabled = true
}

/** Each metric's value for what a tally summed. */
function valuesOf(t: Tally): Readonly<Record<MetricKey, number | null>> {
  const g = (k: FoodGroup): number => sumOf(t.sum, k)
  // Nothing to say of a nutrient until some food eaten has numbers from the table.
  const n = (k: Nutrient): number | null => (t.tabled ? sumOf(t.nutrients, k) : null)
  const grains = g("wholeGrain") + g("refinedGrain")
  return {
    veg: round(g("veg") / PORTION_GRAMS),
    darkGreen: Math.round(sumOf(t.veg, "darkGreen")),
    redOrange: Math.round(sumOf(t.veg, "redOrange")),
    legume: sumOf(t.meals, "legume"),
    fish: sumOf(t.meals, "fish"),
    redMeat: sumOf(t.meals, "redMeat"),
    processedMeat: sumOf(t.meals, "processedMeat"),
    wholeGrain: grains === 0 ? null : Math.round((g("wholeGrain") / grains) * 100),
    egg: round(g("egg") / EGG_GRAMS),
    nuts: round(g("nuts") / HANDFUL_GRAMS),
    sugar: Math.round(g("sugar")),
    fruit: round(g("fruit") / PORTION_GRAMS),
    dairy: round(g("dairy") / DAIRY_GRAMS),
    fiber: whole(n("fiber")),
    protein: whole(n("protein")),
    kcal: whole(n("kcal")),
    sodium: grams(n("sodium")),
  }
}

/** What one plate of a recipe brings to each metric, measured as a meal of the week is. */
export function plateValues(
  plan: Plan,
  recipe: Recipe,
): Readonly<Record<MetricKey, number | null>> {
  const plate = new Map<IngredientId, number>()
  for (const ri of recipe.ingredients) addTo(plate, ri.ingredient, ri.amount / recipe.plates)
  const t = emptyTally()
  addPlate(t, weigh(plan, plate))
  return valuesOf(t)
}

/** The recipes on a meal's plates: its dishes and its sides. */
function recipesAt(plan: Plan, entry: MealEntry): readonly RecipeId[] {
  if (entry.where !== "home") return []
  return [...entry.servings, ...sidesOf(entry)].flatMap((s) => {
    const c = plan.cookings.find((x) => x.id === s.cooking)
    return c ? [c.recipe] : []
  })
}

/**
 * A person's week (A34): a plate per meal eaten at home or taken to work, and an empty one per meal
 * skipped. A meal eaten out or ordered is not known, and neither counts nor adds. Scaled, each
 * goal is for the meals counted (A32): the guides' are for every lunch and dinner of the week.
 */
export function weekNutrition(
  plan: Plan,
  week: readonly Day[],
  scale: { readonly scaled: boolean; readonly person: Person },
): WeekNutrition {
  const info = plan.people[scale.person]
  const vegetarian = info.vegetarian === true
  const t = emptyTally()
  const unknown = new Set<IngredientId>()
  const untabled = new Set<IngredientId>()
  const recipes = new Map<RecipeId, number>()
  let counted = 0
  let unknownMeals = 0
  let meatMeals = 0
  for (const day of week) {
    for (const meal of MEALS) {
      const entry = mealAt(plan, day, meal)
      const presence = entry.eaters[scale.person]
      if (presence === "skip") {
        counted++
        continue
      }
      if (presence === "out" || entry.where !== "home") {
        unknownMeals++
        continue
      }
      const plate = plateAt(plan, day, meal)
      if (!plate) continue
      counted++
      const w = weigh(plan, plate)
      if (vegetarian && MEATS.some((m) => sumOf(w.group, m) > 0)) meatMeals++
      addPlate(t, w)
      for (const u of w.unknown) unknown.add(u)
      for (const u of w.untabled) untabled.add(u)
      for (const r of new Set(recipesAt(plan, entry))) addTo(recipes, r, 1)
    }
    // Between meals counts every day, whatever the meals were (A38).
    const snacks = snackPlates(plan, snacksOn(plan, day, scale.person))
    for (const w of [weigh(plan, snacks.whole), blendedFruit(weigh(plan, snacks.blended))]) {
      addPlate(t, w)
      for (const u of w.unknown) unknown.add(u)
      for (const u of w.untabled) untabled.add(u)
    }
  }
  const values = valuesOf(t)
  const possible = week.length * MEALS.length
  const by = scale.scaled && counted > 0 ? counted / possible : WHOLE_WEEK
  const metrics = METRIC_KEYS.filter((k) => !(vegetarian && NOT_VEGETARIAN.includes(k))).map((k) =>
    metric(definitionOf(k, info), k, values[k], by),
  )
  const names = (ids: ReadonlySet<IngredientId>): readonly string[] =>
    [...ids].flatMap((id) => {
      const ing = plan.ingredients[id]
      return ing ? [ing.name] : []
    })
  return {
    metrics,
    counted,
    meals: possible,
    unknownMeals,
    meatMeals,
    recipes,
    missing: names(unknown),
    untabled: names(untabled),
  }
}
