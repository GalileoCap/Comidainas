// The week's nutrition of each person (A10, A34): what one plate of each meal they eat from home
// brings, by food group, against the weekly goals of docs/research/nutricion.md, sections 5 and 6.

import { mealAt, recipeById, sidesOf } from "./batches"
import type { Day } from "./days"
import {
  type Food,
  type FoodGroup,
  type IngredientId,
  MEALS,
  type Per100g,
  type Person,
  type Plan,
  type Serving,
  type VegGroup,
} from "./model"
import { dinersOf, MEATS } from "./people"

/** Grams of one portion of vegetable or fruit: the WHO's 400 g a day are about 5 portions. */
export const PORTION_GRAMS = 80

/** A plate "has" a group when it brings at least this many grams of it. */
export const MEAL_GRAMS = 50

/** Grams of one egg. */
export const EGG_GRAMS = 50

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
  readonly ultra: boolean
  readonly plants: readonly IngredientId[]
  readonly unknown: readonly IngredientId[]
  readonly untabled: readonly IngredientId[]
}

const PLANTS: readonly FoodGroup[] = ["veg", "starchy", "fruit", "legume", "nuts", "wholeGrain"]

function weigh(plan: Plan, plate: Plate): Weighed {
  const group = new Map<FoodGroup, number>()
  const veg = new Map<VegGroup, number>()
  const nutrients = new Map<Nutrient, number>()
  const plants: IngredientId[] = []
  const unknown: IngredientId[] = []
  const untabled: IngredientId[] = []
  let ultra = false
  for (const [id, amount] of plate) {
    const ing = plan.ingredients[id]
    if (ing === undefined || ing.kind === "spice") continue
    const n = ing.nutrition
    if (n?.ultra) ultra = true
    const g = gramsOf(ing, amount)
    if (n === undefined || g === null) {
      unknown.push(id)
      continue
    }
    const eaten = n.state === "dry" && SWELLS.includes(n.group) ? g * COOKED_PER_DRY : g
    addTo(group, n.group, eaten)
    if (n.group === "veg" && n.veg) addTo(veg, n.veg, eaten)
    if (PLANTS.includes(n.group)) plants.push(id)
    const per = n.per100g
    if (per) for (const k of NUTRIENTS) addTo(nutrients, k, (g * per[k]) / 100)
    else untabled.push(id)
  }
  return { group, veg, nutrients, ultra, plants, unknown, untabled }
}

/** How sure the evidence is, as docs/research/nutricion.md grades it. */
export type Evidence = "fuerte" | "moderada" | "débil" | "opinión"

/** The metrics in the order the week shows them. */
export const METRIC_KEYS = [
  "veg",
  "darkGreen",
  "redOrange",
  "plants",
  "legume",
  "fish",
  "redMeat",
  "processedMeat",
  "wholeGrain",
  "ultra",
  "egg",
  "nuts",
  "sugar",
  "fruit",
  "fiber",
  "protein",
  "kcal",
  "sodium",
] as const
export type MetricKey = (typeof METRIC_KEYS)[number]

/** A weekly measure. A goal has a minimum, a maximum or neither, when it is only shown. */
export type Metric = {
  readonly key: MetricKey
  readonly name: string
  /** Null when there is nothing to measure it on yet, as a share of cereals with no cereals. */
  readonly value: number | null
  /** What the value counts, after the number: "porciones", "g", "comidas". */
  readonly unit: string
  readonly min?: number
  readonly max?: number
  /** Null for a metric with no goal, or with no value yet. */
  readonly met: boolean | null
  readonly source: string
  readonly evidence: Evidence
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
  /** Foods eaten this week with no nutrition loaded, or no grams for their unit, by name. */
  readonly missing: readonly string[]
  /** Foods weighed this week with no row of the table: fiber, protein, kcal and sodium miss them. */
  readonly untabled: readonly string[]
}

type Goal = { readonly min?: number; readonly max?: number }

/** What a metric is, apart from its value: the goals and sources of the research, section 5. */
type Definition = Omit<Metric, "key" | "value" | "met" | "min" | "max"> & { readonly goal: Goal }

const DEFINITIONS: Readonly<Record<MetricKey, Definition>> = {
  veg: {
    name: "Verdura",
    unit: "porciones",
    goal: { min: 21 },
    source: "GAPA, OMS",
    evidence: "fuerte",
  },
  darkGreen: {
    name: "Verdura verde oscura",
    unit: "g",
    goal: { min: 225 },
    source: "DGA 2020-2025",
    evidence: "débil",
  },
  redOrange: {
    name: "Verdura roja o naranja",
    unit: "g",
    goal: { min: 800 },
    source: "DGA 2020-2025",
    evidence: "débil",
  },
  plants: {
    name: "Vegetales distintos",
    unit: "",
    goal: {},
    source: "McDonald 2018",
    evidence: "débil",
  },
  legume: {
    name: "Legumbres",
    unit: "comidas",
    goal: { min: 3 },
    source: "DGA 2020-2025, EAT-Lancet",
    evidence: "moderada",
  },
  fish: {
    name: "Pescado",
    unit: "comidas",
    goal: { min: 2 },
    source: "GAPA, AHA 2018",
    evidence: "moderada",
  },
  redMeat: {
    name: "Carne roja",
    unit: "comidas",
    goal: { max: 3 },
    source: "GAPA, WCRF",
    evidence: "moderada",
  },
  processedMeat: {
    name: "Carne procesada",
    unit: "comidas",
    goal: {},
    source: "IARC 2015",
    evidence: "fuerte",
  },
  wholeGrain: {
    name: "Cereales integrales",
    unit: "% de los cereales",
    goal: { min: 50 },
    source: "Aune 2016, GAPA",
    evidence: "moderada",
  },
  ultra: {
    name: "Comidas con ultraprocesados",
    unit: "comidas",
    goal: {},
    source: "Lane 2024, GAPA",
    evidence: "moderada",
  },
  egg: { name: "Huevo", unit: "unidades", goal: { max: 7 }, source: "GAPA", evidence: "opinión" },
  nuts: {
    name: "Frutos secos o semillas",
    unit: "puñados",
    goal: { min: 1 },
    source: "GAPA",
    evidence: "moderada",
  },
  sugar: {
    name: "Azúcar agregada",
    unit: "g",
    goal: { max: 350 },
    source: "OMS 2015",
    evidence: "fuerte",
  },
  fruit: { name: "Fruta", unit: "porciones", goal: {}, source: "GAPA", evidence: "fuerte" },
  fiber: {
    name: "Fibra",
    unit: "g",
    goal: { min: 175 },
    source: "OMS 2023, Reynolds 2019",
    evidence: "fuerte",
  },
  protein: { name: "Proteína", unit: "g", goal: {}, source: "EFSA 2012", evidence: "fuerte" },
  kcal: { name: "Energía", unit: "kcal", goal: {}, source: "GAPA", evidence: "opinión" },
  sodium: { name: "Sodio", unit: "g", goal: { max: 14 }, source: "OMS 2012", evidence: "fuerte" },
}

/**
 * What a vegetarian's week changes (A33), from the DGA 2020-2025 vegetarian pattern: twice the
 * legumes and more nuts and seeds, since they take the place of meat and fish.
 */
const VEGETARIAN: Partial<Readonly<Record<MetricKey, Definition>>> = {
  legume: {
    ...DEFINITIONS.legume,
    goal: { min: 6 },
    source: "DGA 2020-2025, patrón vegetariano",
    evidence: "débil",
  },
  nuts: {
    ...DEFINITIONS.nuts,
    goal: { min: 3 },
    source: "DGA 2020-2025, patrón vegetariano",
    evidence: "débil",
  },
}

/** The metrics a vegetarian's week does not show: nothing of them is eaten. */
const NOT_VEGETARIAN: readonly MetricKey[] = ["fish", "redMeat", "processedMeat"]

/** A share has no amount to scale: half the cereals is half whatever the meals counted. */
const UNSCALED: readonly MetricKey[] = ["wholeGrain"]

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
  const vegetarian = plan.people[scale.person].vegetarian === true
  const sum = new Map<FoodGroup, number>()
  const veg = new Map<VegGroup, number>()
  const meals = new Map<FoodGroup, number>()
  const plants = new Set<IngredientId>()
  const unknown = new Set<IngredientId>()
  const nutrients = new Map<Nutrient, number>()
  const untabled = new Set<IngredientId>()
  let tabled = false
  let counted = 0
  let unknownMeals = 0
  let ultraMeals = 0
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
      for (const [g, n] of w.group) {
        addTo(sum, g, n)
        if (n >= MEAL_GRAMS) addTo(meals, g, 1)
      }
      for (const [v, n] of w.veg) addTo(veg, v, n)
      for (const p of w.plants) plants.add(p)
      for (const u of w.unknown) unknown.add(u)
      for (const [k, n] of w.nutrients) addTo(nutrients, k, n)
      for (const u of w.untabled) untabled.add(u)
      if (w.nutrients.size > 0) tabled = true
      if (w.ultra) ultraMeals++
    }
  }
  const g = (k: FoodGroup): number => sumOf(sum, k)
  // Nothing to say of a nutrient until some food eaten has numbers from the table.
  const t = (k: Nutrient): number | null => (tabled ? sumOf(nutrients, k) : null)
  const grains = g("wholeGrain") + g("refinedGrain")
  const values: Readonly<Record<MetricKey, number | null>> = {
    veg: round(g("veg") / PORTION_GRAMS),
    darkGreen: Math.round(sumOf(veg, "darkGreen")),
    redOrange: Math.round(sumOf(veg, "redOrange")),
    plants: plants.size,
    legume: sumOf(meals, "legume"),
    fish: sumOf(meals, "fish"),
    redMeat: sumOf(meals, "redMeat"),
    processedMeat: sumOf(meals, "processedMeat"),
    wholeGrain: grains === 0 ? null : Math.round((g("wholeGrain") / grains) * 100),
    ultra: ultraMeals,
    egg: round(g("egg") / EGG_GRAMS),
    nuts: round(g("nuts") / HANDFUL_GRAMS),
    sugar: Math.round(g("sugar")),
    fruit: round(g("fruit") / PORTION_GRAMS),
    fiber: whole(t("fiber")),
    protein: whole(t("protein")),
    kcal: whole(t("kcal")),
    sodium: grams(t("sodium")),
  }
  const possible = week.length * MEALS.length
  const by = scale.scaled && counted > 0 ? counted / possible : WHOLE_WEEK
  const metrics = METRIC_KEYS.filter((k) => !(vegetarian && NOT_VEGETARIAN.includes(k))).map((k) =>
    metric((vegetarian && VEGETARIAN[k]) || DEFINITIONS[k], k, values[k], by),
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
    missing: names(unknown),
    untabled: names(untabled),
  }
}
