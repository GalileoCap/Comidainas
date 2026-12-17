// A recipe pasted as text, read into a draft. A step's data goes after "|" or a comma.
import { type IngredientId, ingredientId, type Plan, plates, type Step, TO_TASTE } from "./model"
import {
  capitalized,
  type Draft,
  type DraftIngredient,
  freshKey,
  NEW_INGREDIENT,
  NEW_RECIPE,
  NEW_STEP,
} from "./recipes"
import { unweighedUnit } from "./units"

export type Reading = {
  readonly draft: Draft
  /** The lines it could not read and the new ingredients, for the owner to check. */
  readonly warnings: readonly string[]
}

const UNIT = /^(u|g|kg|ml|l|paq|paquetes?|atados?|latas?|plantas?|cdas?|cditas?)\s+(de\s+)?/
const UNIT_NAMES: Readonly<Record<string, string>> = {
  paquete: "paq",
  paquetes: "paq",
  atados: "atado",
  latas: "lata",
  plantas: "planta",
  cdas: "cda",
  cdita: "cda",
  cditas: "cda",
}
/** A unit the text does not name is a unit count. */
const UNNAMED_UNIT = "u"
/** Days a new ingredient keeps until the form says otherwise. */
const NEW_KEEPS_DAYS = 7
/** Minutes of a step the text does not time. */
const UNTIMED_MINUTES = 5

const STEP_LINE = /^(\d+)[.)]\s+(.*)$/
const STEP_DATA =
  /\s*\|\s*|,\s+(?=\d+\s*min|solo|después|en paralelo|(?:hasta )?\d+ (?:días?|semanas?|meses|mes) antes)/
/** The days in a week or a month, as a step's ahead window can be written. */
const unitDays = (unit: string): number =>
  unit.startsWith("s") ? 7 : unit.startsWith("m") ? 30 : 1

function readStep(body: string, n: number, plan: Plan, warnings: string[]): Step {
  const [text = "", ...tokens] = body.split(STEP_DATA).map((x) => x.trim())
  let step: Step = { ...NEW_STEP, text, minutes: UNTIMED_MINUTES }
  const utensils: string[] = []
  for (const tok of tokens) {
    const minutes = tok.match(/^(\d+)\s*min$/)
    const ahead = tok.match(/^(hasta )?(\d+) (días?|semanas?|meses|mes) antes$/)
    if (minutes?.[1]) step = { ...step, minutes: Number(minutes[1]) }
    else if (tok === "solo") step = { ...step, passive: true }
    else if (tok === "en paralelo") step = { ...step, after: [] }
    else if (tok.startsWith("después de")) {
      const after = tok
        .replace("después de", "")
        .split(/[ ,y]+/)
        .filter(Boolean)
        .map((x) => Number(x) - 1)
      step = { ...step, after }
    } else if (ahead?.[2] && ahead[3]) {
      // "hasta 3 días antes" is a window that ends on the cooking day; "1 día antes" is that day.
      const days = Number(ahead[2]) * unitDays(ahead[3])
      step = { ...step, ahead: { min: ahead[1] ? 0 : days, max: days } }
    } else {
      for (const u of tok
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)) {
        if (plan.utensils.includes(u)) utensils.push(u)
        else warnings.push(`Paso ${n}: no conozco el utensilio "${u}"`)
      }
    }
  }
  return { ...step, utensils }
}

/** A line with no quantity that says "a gusto", or names a spice in the catalog, is a spice. */
const TO_TASTE_WORDS = /\s*,?\s*a gusto$/

function readSpice(
  line: string,
  plan: Plan,
  warnings: string[],
  key: IngredientId,
): DraftIngredient | null {
  const name = line.replace(TO_TASTE_WORDS, "").trim()
  const lower = name.toLowerCase()
  const hit = Object.entries(plan.ingredients).find(([, v]) => v.name.toLowerCase() === lower)
  if (hit) return { ingredient: ingredientId(hit[0]), amount: TO_TASTE }
  if (!TO_TASTE_WORDS.test(line) || !name) {
    warnings.push(`No entendí "${line}"`)
    return null
  }
  warnings.push(`"${lower}" es nuevo`)
  const proposed = { ...NEW_INGREDIENT, name: capitalized(name), spice: true }
  return { ingredient: null, key, amount: TO_TASTE, proposed }
}

function readIngredient(
  line: string,
  plan: Plan,
  warnings: string[],
  key: IngredientId,
): DraftIngredient | null {
  const bare = line.replace(/^[-*•]\s*/, "")
  const m = bare.match(/^([\d.,/]+)\s+(.*)$/)
  if (!m?.[1] || m[2] === undefined) return readSpice(bare, plan, warnings, key)
  const amount = Number(m[1].replace(",", "."))
  const lower = m[2].toLowerCase()
  const unit = lower.match(UNIT)?.[1]
  const rest = lower.replace(UNIT, "")
  const first = rest.split(" ")[0] ?? rest
  const hit = Object.entries(plan.ingredients).find(([k, v]) => {
    const name = v.name.toLowerCase()
    return rest.includes(name) || rest.startsWith(k) || name.startsWith(first)
  })
  const named = unit === undefined ? undefined : (UNIT_NAMES[unit] ?? unit)
  if (hit) {
    const [id, ing] = hit
    if (ing.kind !== "food" || named === undefined || named === ing.unit)
      return { ingredient: ingredientId(id), amount }
    const missing = unweighedUnit(ing, named)
    if (missing !== null) warnings.push(`falta cuánto pesa 1 ${missing} de ${rest}`)
    return { ingredient: ingredientId(id), amount, unit: named }
  }
  warnings.push(`"${rest}" es nuevo`)
  const proposed = {
    ...NEW_INGREDIENT,
    name: capitalized(rest),
    unit: named ?? UNNAMED_UNIT,
    keepsDays: NEW_KEEPS_DAYS,
  }
  return { ingredient: null, key, amount, proposed }
}

/**
 * The first line is the name. Numbered lines are steps, with optional data after "|" or a comma:
 * minutes, "solo", "en paralelo", "después de 1 y 2", "N días antes" and utensils. Any other
 * line with a quantity in front is an ingredient, and one missing from the catalog is proposed as new.
 */
export function readRecipe(text: string, plan: Plan): Reading {
  const warnings: string[] = []
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
  const ingredients: DraftIngredient[] = []
  const steps: Step[] = []
  for (const line of lines.slice(1)) {
    const step = line.match(STEP_LINE)
    if (step?.[2] !== undefined) steps.push(readStep(step[2], steps.length + 1, plan, warnings))
    else {
      const i = readIngredient(line, plan, warnings, freshKey(ingredients))
      if (i) ingredients.push(i)
    }
  }
  const draft: Draft = {
    ...NEW_RECIPE,
    name: lines[0] ?? NEW_RECIPE.name,
    category: "",
    plates: plates(NEW_RECIPE.plates),
    ingredients,
    steps,
  }
  return { draft, warnings }
}

export const newIngredientCount = (r: Reading): number =>
  r.draft.ingredients.filter((i) => i.ingredient === null).length
