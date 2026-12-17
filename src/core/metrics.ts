// What the week measures (A10, A33, A37): each metric's name, unit, goal and source, from
// docs/research/nutricion.md, sections 5 and 6.
import type { PersonInfo } from "./model"

/** How sure the evidence is, as docs/research/nutricion.md grades it. */
export type Evidence = "fuerte" | "moderada" | "débil" | "opinión"

/** The metrics in the order the week shows them. */
export const METRIC_KEYS = [
  "veg",
  "darkGreen",
  "redOrange",
  "legume",
  "fish",
  "redMeat",
  "processedMeat",
  "wholeGrain",
  "egg",
  "nuts",
  "sugar",
  "fruit",
  "dairy",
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

export type Goal = { readonly min?: number; readonly max?: number }

/** What a metric is, apart from its value: the goals and sources of the research, section 5. */
export type Definition = Omit<Metric, "key" | "value" | "met" | "min" | "max"> & {
  readonly goal: Goal
}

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
    goal: { max: 0 },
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
  fruit: {
    name: "Fruta",
    unit: "porciones",
    goal: { min: 14 },
    source: "GAPA",
    evidence: "fuerte",
  },
  dairy: {
    name: "Lácteos",
    unit: "porciones",
    goal: { min: 14 },
    source: "GAPA",
    evidence: "moderada",
  },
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

/** The protein a day asks per kg of weight (EFSA 2012, rounded down from 0.83). */
const PROTEIN_G_PER_KG = 0.8

const DAYS_A_WEEK = 7

/**
 * A metric as a person's week measures it: a vegetarian's own goals (A33), and protein with a
 * goal from the weight when it is loaded (A37).
 */
export function definitionOf(key: MetricKey, info: PersonInfo): Definition {
  const def = (info.vegetarian === true && VEGETARIAN[key]) || DEFINITIONS[key]
  if (key !== "protein" || info.weight === undefined) return def
  return {
    ...def,
    goal: { min: Math.round(PROTEIN_G_PER_KG * info.weight * DAYS_A_WEEK) },
    source: `EFSA 2012, ${String(PROTEIN_G_PER_KG).replace(".", ",")} g por kg de ${info.weight} kg`,
  }
}

/** The metrics a vegetarian's week does not show: nothing of them is eaten. */
export const NOT_VEGETARIAN: readonly MetricKey[] = ["fish", "redMeat", "processedMeat"]

/**
 * The goals that stay whole when the week scales to its meals: a share has no amount to scale, and
 * fruit, nuts and dairy come mostly between meals, which every day has (A38).
 */
export const UNSCALED: readonly MetricKey[] = ["wholeGrain", "fruit", "nuts", "dairy"]
