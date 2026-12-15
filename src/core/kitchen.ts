// The order to cook a day's steps in, minute by minute, with one cook (A11, A12).

import { batches } from "./batches"
import { addDays, type Day } from "./days"
import type { CookingId, Plan, Recipe, Step } from "./model"

/** The steps a step waits for, by index. */
export const stepDeps = (steps: readonly Step[], i: number): readonly number[] => {
  const after = steps[i]?.after
  if (after === undefined) return []
  if (after === "previous") return i > 0 ? [i - 1] : []
  return after
}

export type Task = Step & {
  readonly id: string
  readonly cooking: CookingId | null
  readonly recipe: string
  /** The day of the cooking it is for: a later day when done ahead. */
  readonly for: Day | null
  readonly deps: readonly string[]
}

export type Placed = Task & { readonly start: number; readonly end: number }

export type Schedule = {
  readonly placed: readonly Placed[]
  readonly total: number
  /** Tasks that could never start: a dependency outside the day, or a utensil that is missing. */
  readonly blocked: readonly Task[]
}

/**
 * The day each of a cooking's steps is done (A19). A step that can go ahead goes to the latest day
 * in its window, before the cooking, that has a cooking already, so its prep joins that session.
 * With none it goes as late as its window lets. It never goes before a step it waits for.
 */
export function stepDays(
  steps: readonly Step[],
  cookingDay: Day,
  cooks: ReadonlySet<Day>,
): readonly Day[] {
  const out: Day[] = []
  steps.forEach((s, i) => {
    let at = addDays(cookingDay, -s.ahead.min)
    for (let k = Math.max(1, s.ahead.min); k <= s.ahead.max; k++) {
      const d = addDays(cookingDay, -k)
      if (cooks.has(d)) {
        at = d
        break
      }
    }
    for (const j of stepDeps(steps, i)) {
      const dep = out[j]
      if (dep !== undefined && dep > at) at = dep
    }
    out.push(at)
  })
  return out
}

/** The days the plan cooks on. */
export const cookingDays = (plan: Plan): ReadonlySet<Day> =>
  new Set(plan.cookings.map((c) => c.day))

/** Every step that falls on `day`: those of its cookings and those done ahead for later ones. */
export function stepsOfDay(plan: Plan, day: Day): readonly Task[] {
  const tasks: Task[] = []
  const cooks = cookingDays(plan)
  for (const { cooking, recipe } of batches(plan)) {
    const days = stepDays(recipe.steps, cooking.day, cooks)
    const on = (i: number): boolean => days[i] === day
    recipe.steps.forEach((step, i) => {
      if (!on(i)) return
      tasks.push({
        ...step,
        id: `${cooking.id}:${i}`,
        cooking: cooking.id,
        recipe: recipe.name,
        for: cooking.day,
        deps: stepDeps(recipe.steps, i)
          .filter(on)
          .map((j) => `${cooking.id}:${j}`),
      })
    })
  }
  return tasks
}

/** The minutes that take the cook's hands: the steps that do not run on their own. */
export const activeMinutes = (steps: readonly Pick<Step, "minutes" | "passive">[]): number =>
  steps.reduce((n, s) => (s.passive ? n : n + s.minutes), 0)

/** A recipe's own steps as tasks, to time the recipe alone. A draft in the form times the same way. */
export const recipeTasks = (recipe: Pick<Recipe, "name" | "steps">): readonly Task[] =>
  recipe.steps.map((step, i) => ({
    ...step,
    id: String(i),
    cooking: null,
    recipe: recipe.name,
    for: null,
    deps: stepDeps(recipe.steps, i).map(String),
  }))

/** How many units of a utensil the plan does not list are taken to exist. */
export const UNLISTED_UTENSIL_UNITS = 1

/**
 * A step is ready when its dependencies have ended and its utensils have free units. Ready passive
 * steps start at once. A free cook takes the ready active step with the longest path left to the
 * end of its recipe.
 */
export function schedule(
  tasks: readonly Task[],
  utensils: Readonly<Record<string, number>>,
): Schedule {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const tailMemo = new Map<string, number>()
  const tail = (t: Task): number => {
    const known = tailMemo.get(t.id)
    if (known !== undefined) return known
    const next = tasks.filter((x) => x.deps.includes(t.id)).map(tail)
    const n = t.minutes + Math.max(0, ...next)
    tailMemo.set(t.id, n)
    return n
  }
  const units = (u: string): number => utensils[u] ?? UNLISTED_UTENSIL_UNITS
  const inUse = new Map<string, number>()
  const using = (u: string): number => inUse.get(u) ?? NONE
  const placed = new Map<string, Placed>()
  let running: Placed[] = []
  let pending = [...tasks]
  let now = 0
  const ready = (t: Task): boolean =>
    t.deps.every((id) => {
      const p = placed.get(id)
      return p !== undefined && p.end <= now
    }) && t.utensils.every((u) => using(u) < units(u))
  const take = (t: Task): void => {
    const p: Placed = { ...t, start: now, end: now + t.minutes }
    placed.set(t.id, p)
    running.push(p)
    for (const u of t.utensils) inUse.set(u, using(u) + 1)
    pending = pending.filter((x) => x.id !== t.id)
  }
  while (pending.length > 0) {
    for (const t of running.filter((x) => x.end <= now))
      for (const u of t.utensils) inUse.set(u, using(u) - 1)
    running = running.filter((x) => x.end > now)
    for (const t of pending.filter((x) => x.passive)) if (ready(t)) take(t)
    if (!running.some((t) => !t.passive)) {
      const active = pending
        .filter((t) => !t.passive && ready(t))
        .toSorted((a, b) => tail(b) - tail(a))[0]
      if (active) take(active)
    }
    if (running.length === 0) break
    now = Math.min(...running.map((t) => t.end))
  }
  const all = [...placed.values()]
  return {
    placed: all.toSorted((a, b) => a.start - b.start || Number(b.passive) - Number(a.passive)),
    total: Math.max(0, ...all.map((t) => t.end)),
    blocked: pending.filter((t) => byId.has(t.id)),
  }
}

const NONE = 0

export const recipeMinutes = (
  recipe: Pick<Recipe, "name" | "steps">,
  utensils: Readonly<Record<string, number>>,
): number => schedule(recipeTasks(recipe), utensils).total

export const dayMinutes = (plan: Plan, day: Day): number =>
  schedule(stepsOfDay(plan, day), plan.utensils).total

/** Every utensil the tasks use, sorted. */
export const utensilsOf = (tasks: readonly Task[]): readonly string[] =>
  [...new Set(tasks.flatMap((t) => t.utensils))].toSorted()
