// A recipe pasted as text, read into a draft. A step's data goes after "|" or a comma.
import { ingredientId, type Plan, plates, type Step } from "./model"
import { type Draft, type DraftIngredient, NEW_RECIPE, NEW_STEP } from "./recipes"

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
const STEP_DATA = /\s*\|\s*|,\s+(?=\d+\s*min|solo|después|en paralelo|\d+ días? antes)/

function readStep(body: string, n: number, plan: Plan, warnings: string[]): Step {
  const [text = "", ...tokens] = body.split(STEP_DATA).map((x) => x.trim())
  let step: Step = { ...NEW_STEP, text, minutes: UNTIMED_MINUTES }
  const utensils: string[] = []
  for (const tok of tokens) {
    const minutes = tok.match(/^(\d+)\s*min$/)
    const ahead = tok.match(/^(\d+) días? antes$/)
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
    } else if (ahead?.[1]) step = { ...step, aheadDays: Number(ahead[1]) }
    else {
      for (const u of tok
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)) {
        if (u in plan.utensils) utensils.push(u)
        else warnings.push(`Paso ${n}: no conozco el utensilio "${u}"`)
      }
    }
  }
  return { ...step, utensils }
}

function readIngredient(line: string, plan: Plan, warnings: string[]): DraftIngredient | null {
  const m = line.replace(/^[-*•]\s*/, "").match(/^([\d.,/]+)\s+(.*)$/)
  if (!m?.[1] || m[2] === undefined) {
    warnings.push(`No entendí "${line}"`)
    return null
  }
  const amount = Number(m[1].replace(",", "."))
  const lower = m[2].toLowerCase()
  const unit = lower.match(UNIT)?.[1]
  const rest = lower.replace(UNIT, "")
  const first = rest.split(" ")[0] ?? rest
  const hit = Object.entries(plan.ingredients).find(([k, v]) => {
    const name = v.name.toLowerCase()
    return rest.includes(name) || rest.startsWith(k) || name.startsWith(first)
  })
  if (hit) return { ingredient: ingredientId(hit[0]), amount }
  warnings.push(`"${rest}" es nuevo`)
  const proposed = {
    name: rest.charAt(0).toUpperCase() + rest.slice(1),
    unit: unit === undefined ? UNNAMED_UNIT : (UNIT_NAMES[unit] ?? unit),
    keepsDays: NEW_KEEPS_DAYS,
  }
  return { ingredient: null, amount, proposed }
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
      const i = readIngredient(line, plan, warnings)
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
