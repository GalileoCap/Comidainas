// The week's nutrition for the owner (A10): what one plate of each meal at home brings, by food
// group, against the weekly goals of docs/research/nutricion.md, section 5.

import { mealAt, recipeById } from "./batches"
import type { Day } from "./days"
import {
  type Food,
  type FoodGroup,
  type IngredientId,
  MEALS,
  type Plan,
  type VegGroup,
} from "./model"

/** Grams of one portion of vegetable or fruit: the WHO's 400 g a day are about 5 portions. */
export const PORTION_GRAMS = 80

/** A plate "has" a group when it brings at least this many grams of it. */
export const MEAL_GRAMS = 50

/** Grams of one egg. */
export const EGG_GRAMS = 50

/** Grams of a handful of nuts or seeds. */
export const HANDFUL_GRAMS = 30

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

/** What the owner's plate of a meal brings, ingredient by ingredient. */
type Plate = ReadonlyMap<IngredientId, number>

/**
 * The owner's plate of a meal at home: one plate, the average of the servings. Null for a meal
 * out, ordered, or with nothing served.
 */
function plateAt(plan: Plan, day: Day, meal: (typeof MEALS)[number]): Plate | null {
  const entry = mealAt(plan, day, meal)
  if (entry.where !== "home") return null
  const total = entry.servings.reduce((n, s) => n + s.plates, 0)
  if (total === 0) return null
  const out = new Map<IngredientId, number>()
  for (const s of entry.servings) {
    const cooking = plan.cookings.find((c) => c.id === s.cooking)
    const recipe = cooking && recipeById(plan, cooking.recipe)
    if (!recipe) continue
    const share = s.plates / total
    for (const ri of recipe.ingredients) {
      const amount = (ri.amount / recipe.plates) * share
      addTo(out, ri.ingredient, amount)
    }
  }
  return out
}

/** A plate's grams by group and vegetable subgroup, with the foods it could not weigh. */
type Weighed = {
  readonly group: ReadonlyMap<FoodGroup, number>
  readonly veg: ReadonlyMap<VegGroup, number>
  readonly ultra: boolean
  readonly plants: readonly IngredientId[]
  readonly unknown: readonly IngredientId[]
}

const PLANTS: readonly FoodGroup[] = ["veg", "starchy", "fruit", "legume", "nuts", "wholeGrain"]

function weigh(plan: Plan, plate: Plate): Weighed {
  const group = new Map<FoodGroup, number>()
  const veg = new Map<VegGroup, number>()
  const plants: IngredientId[] = []
  const unknown: IngredientId[] = []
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
    addTo(group, n.group, g)
    if (n.group === "veg" && n.veg) addTo(veg, n.veg, g)
    if (PLANTS.includes(n.group)) plants.push(id)
  }
  return { group, veg, ultra, plants, unknown }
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
  /** Meals eaten out or ordered: nothing is known of them. */
  readonly unknownMeals: number
  /** Foods eaten this week with no nutrition loaded, or no grams for their unit, by name. */
  readonly missing: readonly string[]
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
}

/** A metric with its value, or with none when there is nothing to measure it on yet. */
function metric(key: MetricKey, value: number | null): Metric {
  const { goal, ...d } = DEFINITIONS[key]
  if (value === null) return { key, ...d, ...goal, value, met: null }
  const has = goal.min !== undefined || goal.max !== undefined
  const met = has
    ? (goal.min === undefined || value >= goal.min) && (goal.max === undefined || value <= goal.max)
    : null
  return { key, ...d, ...goal, value, met }
}

const round = (n: number): number => Math.round(n * 10) / 10

/** The week's nutrition for the owner, a plate per meal at home. */
export function weekNutrition(plan: Plan, week: readonly Day[]): WeekNutrition {
  const sum = new Map<FoodGroup, number>()
  const veg = new Map<VegGroup, number>()
  const meals = new Map<FoodGroup, number>()
  const plants = new Set<IngredientId>()
  const unknown = new Set<IngredientId>()
  let counted = 0
  let unknownMeals = 0
  let ultraMeals = 0
  for (const day of week) {
    for (const meal of MEALS) {
      const entry = mealAt(plan, day, meal)
      if (entry.where !== "home") unknownMeals++
      const plate = plateAt(plan, day, meal)
      if (!plate) continue
      counted++
      const w = weigh(plan, plate)
      for (const [g, n] of w.group) {
        addTo(sum, g, n)
        if (n >= MEAL_GRAMS) addTo(meals, g, 1)
      }
      for (const [v, n] of w.veg) addTo(veg, v, n)
      for (const p of w.plants) plants.add(p)
      for (const u of w.unknown) unknown.add(u)
      if (w.ultra) ultraMeals++
    }
  }
  const g = (k: FoodGroup): number => sumOf(sum, k)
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
  }
  const metrics = METRIC_KEYS.map((k) => metric(k, values[k]))
  const missing = [...unknown].flatMap((id) => {
    const ing = plan.ingredients[id]
    return ing ? [ing.name] : []
  })
  return { metrics, counted, unknownMeals, missing }
}
