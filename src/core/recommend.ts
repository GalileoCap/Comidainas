// The recommender (A4): fill the week's holes with cookings, one at a time, best score first.

import { batches, holes, lost, mealAt, missingPlates, recipeById, sidesOf } from "./batches"
import { type Day, diffDays } from "./days"
import { removeCooking } from "./edits"
import { countsToward, weekGoals } from "./goals"
import {
  type Cooking,
  type CookingId,
  cookingId,
  MEALS,
  nextId,
  PEOPLE,
  type Person,
  type Plan,
  type Recipe,
} from "./model"
import { weekNutrition } from "./nutrition"
import { share } from "./share"
import { proposeSnacks, snackGaps } from "./snack-cookings"

export type Score = { readonly score: number; readonly reasons: readonly string[] }

/**
 * The weights of the score, kept together so they can be tuned. A plate thrown away costs five
 * plates eaten: a smaller batch that wastes nothing wins over a bigger one that covers more.
 */
export const WEIGHTS = {
  platePlaced: 3,
  plateLost: 15,
  goalHelped: 8,
  goalOverMax: 20,
  guideHelped: 4,
  guideOverMax: 10,
  liking: 2,
  noCookDay: 10,
  repeatedRecipe: 6,
  sameCategory: 2,
} as const

/** Multipliers the recommender tries for each recipe. */
export const MULTS = [1, 2] as const

/** A cooking this close to another of the same recipe, in days, counts as a repeat. */
const REPEAT_WINDOW = 7

/** At most this many cookings proposed per run, one per meal slot of the week. */
const MAX_ROUNDS = 14

const SIMULATED = cookingId("simulated")

const totalLost = (plan: Plan): number => batches(plan).reduce((n, b) => n + lost(plan, b), 0)

/** Score a recipe cooked on `day` times `mult` by sharing all plates out again with it added. */
export function score(
  plan: Plan,
  week: readonly Day[],
  recipe: Recipe,
  day: Day,
  mult: number,
): Score | null {
  const before = missingPlates(holes(plan, week))
  const lostBefore = totalLost(plan)
  const sim = share({
    ...plan,
    cookings: [...plan.cookings, { id: SIMULATED, recipe: recipe.id, day, mult }],
  })
  const placed = before - missingPlates(holes(sim, week))
  if (placed === 0) return null
  const wasted = totalLost(sim) - lostBefore
  const reasons = [`cubre ${placed} plato${placed > 1 ? "s" : ""}`]
  let s = WEIGHTS.platePlaced * placed - WEIGHTS.plateLost * Math.max(0, wasted)
  if (wasted > 0) reasons.push(`se tirarían ${wasted}`)
  for (const g of weekGoals(plan, week)) {
    if (!countsToward(g, recipe)) continue
    if (g.min !== undefined && g.count < g.min) {
      s += WEIGHTS.goalHelped
      reasons.push(`cumple ${g.which} ≥ ${g.min}`)
    }
    if (g.max !== undefined && g.count >= g.max) {
      s -= WEIGHTS.goalOverMax
      reasons.push(`pasa ${g.which} ≤ ${g.max}`)
    }
  }
  s += guides(plan, sim, week, reasons)
  s += WEIGHTS.liking * recipe.liking
  if (recipe.liking === 3) reasons.push("te gusta mucho")
  if (plan.noCookDays.includes(day)) s -= WEIGHTS.noCookDay
  const near = batches(plan).filter((b) => Math.abs(diffDays(b.cooking.day, day)) < REPEAT_WINDOW)
  const repeats = near.filter((b) => b.recipe.id === recipe.id).length
  if (repeats > 0) {
    s -= WEIGHTS.repeatedRecipe * repeats
    reasons.push("repetida esta semana")
  }
  s -= WEIGHTS.sameCategory * near.filter((b) => b.recipe.category === recipe.category).length
  return { score: s, reasons }
}

/** Where a metric with no value before the candidate starts. */
const NOTHING_BEFORE = 0

/**
 * What the week's nutrition gives a candidate (A10), for each of the two (A34): each goal below its
 * minimum that it raises adds, and each maximum it pushes past takes away. The reasons name them.
 */
const guides = (plan: Plan, sim: Plan, week: readonly Day[], reasons: string[]): number =>
  PEOPLE.reduce((s, person) => s + guidesFor(plan, sim, week, person, reasons), 0)

function guidesFor(
  plan: Plan,
  sim: Plan,
  week: readonly Day[],
  person: Person,
  reasons: string[],
): number {
  const before = weekNutrition(plan, week, { scaled: true, person }).metrics
  let s = 0
  for (const after of weekNutrition(sim, week, { scaled: true, person }).metrics) {
    const was = before.find((m) => m.key === after.key)
    if (after.value === null) continue
    // A metric with no value before, such as the share of whole grains, starts from nothing.
    const from = was?.value ?? NOTHING_BEFORE
    if (after.value <= from) continue
    // The partner's reasons say whose they are: the owner's are the owner's own.
    const whose = person === "owner" ? "" : ` (${plan.people[person].name})`
    const name = `${after.name.toLowerCase()}${whose}`
    if (after.min !== undefined && from < after.min) {
      s += WEIGHTS.guideHelped
      reasons.push(`suma ${name}`)
    }
    if (after.max !== undefined && after.value > after.max) {
      s -= WEIGHTS.guideOverMax
      reasons.push(`pasa ${name} ≤ ${after.max}`)
    }
  }
  return s
}

type Candidate = Score & { readonly recipe: Recipe; readonly day: Day; readonly mult: number }

/** The recipes Completar can propose: the dishes that fill a meal by themselves. */
const mains = (plan: Plan): readonly Recipe[] =>
  plan.recipes.filter((r) => r.kind === "meal" && !r.side)

function best(
  plan: Plan,
  week: readonly Day[],
  days: readonly Day[],
  skip: (c: Candidate) => boolean,
  recipes: readonly Recipe[] = mains(plan),
): Candidate | null {
  let top: Candidate | null = null
  for (const day of days) {
    for (const recipe of recipes) {
      for (const mult of MULTS) {
        const s = score(plan, week, recipe, day, mult)
        if (!s) continue
        const c = { ...s, recipe, day, mult }
        if (!skip(c) && (!top || c.score > top.score)) top = c
      }
    }
  }
  return top
}

function addProposal(plan: Plan, c: Candidate): Plan {
  const [id, next] = nextId(plan, "c")
  const cooking: Cooking = {
    id: cookingId(id),
    recipe: c.recipe.id,
    day: c.day,
    mult: c.mult,
    proposal: { reasons: c.reasons },
  }
  return share({ ...next, cookings: [...next.cookings, cooking] })
}

/**
 * Propose cookings for the week's days after `today` until no hole is left or no recipe covers a
 * plate. A low score only ranks: the best candidate fills the hole, with its reasons saying what
 * it costs. Then sides while the week is short of vegetables (A41), and the snack recipes eaten
 * between meals get the cookings they lack (A38).
 */
export function propose(plan: Plan, week: readonly Day[], today: Day): Plan {
  let out = share(plan)
  const days = week.filter((d) => d > today)
  for (let round = 0; round < MAX_ROUNDS && holes(out, week).length > 0; round++) {
    const c = best(out, week, days, () => false)
    if (!c) break
    out = addProposal(out, c)
  }
  return proposeSnacks(proposeSides(out, week, days), days)
}

/** At most this many sides proposed per run for the week's vegetables, one a day. */
const MAX_SIDES = 7

/** The portions of vegetables the week leaves short of their goal, the two people's summed. */
function vegShort(plan: Plan, week: readonly Day[]): number {
  let short = 0
  for (const person of PEOPLE) {
    const m = weekNutrition(plan, week, { scaled: true, person }).metrics.find(
      (x) => x.key === "veg",
    )
    if (m?.value != null && m.min !== undefined) short += Math.max(0, m.min - m.value)
  }
  return short
}

/**
 * While the week is short of vegetables, add the side recipe and day that bring the most of them
 * (A41). A side the week does not cook yet wins a tie, so the week gets variety.
 */
function proposeSides(plan: Plan, week: readonly Day[], days: readonly Day[]): Plan {
  let out = plan
  for (let round = 0; round < MAX_SIDES; round++) {
    const short = vegShort(out, week)
    if (short <= 0) break
    const cooked = (r: Recipe): number => out.cookings.filter((c) => c.recipe === r.id).length
    const sides = out.recipes
      .filter((r) => r.kind === "meal" && r.side)
      .toSorted((a, b) => cooked(a) - cooked(b))
    let top: { readonly c: Candidate; readonly gain: number } | null = null
    for (const recipe of sides)
      for (const day of days) {
        const sim = share({
          ...out,
          cookings: [...out.cookings, { id: SIMULATED, recipe: recipe.id, day, mult: 1 }],
        })
        const gain = short - vegShort(sim, week)
        if (gain <= 0 || (top && gain <= top.gain)) continue
        const n = sidePortions(sim, week)
        const reasons = [`acompaña ${n} plato${n > 1 ? "s" : ""}`, "suma verdura"]
        top = { gain, c: { score: gain, reasons, recipe, day, mult: 1 } }
      }
    if (!top) break
    out = addProposal(out, top.c)
  }
  return out
}

/** What the seen list of `another` records: the recipe, since the same one doubled is not another. */
export const proposalKey = (c: Pick<Cooking, "recipe">): string => c.recipe

/**
 * Replace a proposal with the next best for the same day, skipping recipes already seen there.
 * Returns the plan without it, and no replacement, when every candidate has been seen.
 */
export function another(
  plan: Plan,
  week: readonly Day[],
  id: CookingId,
  seen: readonly string[],
): { readonly plan: Plan; readonly replaced: string | null } {
  const old = plan.cookings.find((c) => c.id === id)
  // A snack's cooking is the recipe eaten between meals: there is no other to offer (A38).
  if (!old || recipeById(plan, old.recipe)?.kind === "snack") return { plan, replaced: null }
  const without = share(removeCooking(plan, id))
  const c = best(without, week, [old.day], (x) =>
    seen.includes(proposalKey({ recipe: x.recipe.id })),
  )
  if (!c) return { plan: without, replaced: null }
  return {
    plan: addProposal(without, c),
    replaced: proposalKey({ recipe: c.recipe.id }),
  }
}

/** Whether proposing would add anything to the week. */
export const canPropose = (plan: Plan, week: readonly Day[], today: Day): boolean =>
  (holes(share(plan), week).length > 0 ||
    (plan.recipes.some((r) => r.side) && vegShort(share(plan), week) > 0) ||
    snackGaps(
      plan,
      week.filter((d) => d > today),
    ).length > 0) &&
  propose(plan, week, today).cookings.some(
    (c) => c.proposal !== undefined && !plan.cookings.some((p) => p.id === c.id),
  )

/** How many portions of the simulated side the week's meals take. */
function sidePortions(sim: Plan, week: readonly Day[]): number {
  let n = 0
  for (const day of week)
    for (const meal of MEALS)
      for (const s of sidesOf(mealAt(sim, day, meal))) if (s.cooking === SIMULATED) n += s.plates
  return n
}

/** The day a side goes with the most meals, as Completar's candidate. */
function bestSide(
  plan: Plan,
  week: readonly Day[],
  days: readonly Day[],
  recipe: Recipe,
): Candidate | null {
  let top: Candidate | null = null
  for (const day of days) {
    const sim = share({
      ...plan,
      cookings: [...plan.cookings, { id: SIMULATED, recipe: recipe.id, day, mult: 1 }],
    })
    const n = sidePortions(sim, week)
    if (n > 0 && (!top || n > top.score))
      top = { score: n, reasons: [`acompaña ${n} plato${n > 1 ? "s" : ""}`], recipe, day, mult: 1 }
  }
  return top
}

/**
 * Propose one recipe on the day after `today` where it does the most (A35): a dish where Completar
 * would score it best, a side where it goes with the most meals. Null when no day has room for it.
 */
export function proposeRecipe(
  plan: Plan,
  week: readonly Day[],
  today: Day,
  recipe: Recipe,
): Plan | null {
  const shared = share(plan)
  const days = week.filter((d) => d > today)
  const c = recipe.side
    ? bestSide(shared, week, days, recipe)
    : best(shared, week, days, () => false, [recipe])
  return c ? addProposal(shared, c) : null
}
