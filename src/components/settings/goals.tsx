// The variety goals as Configuración edits them: a row per goal, and a field to add one.
import { XIcon } from "lucide-react"
import {
  addGoal,
  type Bounds,
  boundsOf,
  goalName,
  goalTargets,
  lowestMax,
  removeGoal,
  setGoal,
  withBounds,
} from "@/core/goals"
import type { Goal, Plan } from "@/core/model"
import { act, notify } from "@/effects/store"
import { Combobox } from "../combobox"
import { IconButton, NumberField, type Option, SelectField } from "../controls"
import { Explain } from "../layout"

const BOUNDS: readonly Option[] = [
  ["min", "al menos"],
  ["max", "como mucho"],
  ["both", "entre"],
]

const isBounds = (v: string): v is Bounds => v === "min" || v === "max" || v === "both"

/** A target as the add field lists it: its kind before its name, so the two are told apart. */
const key = (t: Pick<Goal, "counts" | "which">): string => `${t.counts}:${t.which}`

/** The goals of the week, each with its bounds, and a field that adds one over a category or a recipe. */
export function GoalList({ plan }: { readonly plan: Plan }) {
  const targets = goalTargets(plan)
  const options: readonly Option[] = targets.map((t) => [
    key(t),
    t.counts === "category" ? t.name : `${t.name} (receta)`,
  ])
  const add = (v: string): void => {
    const t = targets.find((x) => key(x) === v)
    if (!t) return
    const r = addGoal(plan, t)
    if (r.ok) act(() => r.value)
    else notify(`Ya hay una meta para ${t.name}`)
  }
  if (targets.length === 0 && plan.goals.length === 0)
    return <Explain>Se pueden poner metas cuando haya recetas.</Explain>
  return (
    <div className="grid max-w-2xl grid-cols-[auto_1fr_2rem] md:grid-cols-[1fr_auto_auto_2rem]">
      {plan.goals.map((g, i) => (
        <GoalRow key={key(g)} plan={plan} goal={g} at={i} />
      ))}
      {targets.length > 0 && (
        <div className="col-span-full flex items-center gap-2 py-1.5">
          <Combobox
            value=""
            options={options}
            onValue={add}
            placeholder="Agregar una meta para…"
            label="Nueva meta"
            className="w-64"
          />
        </div>
      )}
    </div>
  )
}

function GoalRow({
  plan,
  goal,
  at,
}: {
  readonly plan: Plan
  readonly goal: Goal
  readonly at: number
}) {
  const name = goalName(plan, goal)
  const set = (next: Goal): void => act((p) => setGoal(p, at, next))
  const bounds = boundsOf(goal)
  return (
    <div className="col-span-full grid grid-cols-subgrid items-center gap-x-2.5 gap-y-1 border-b py-1.5">
      <span className="truncate max-md:col-span-2">
        {name}
        {goal.counts === "recipe" && <span className="text-muted-foreground"> (receta)</span>}
      </span>
      {/* On the phone the remove button goes up beside the name, and the bounds get a line. */}
      <IconButton
        icon={XIcon}
        label={`Sacar la meta de ${name}`}
        className="max-md:col-start-3 max-md:row-start-1 md:col-start-4"
        onClick={() => act((p) => removeGoal(p, at), `Sin la meta de ${name}`)}
      />
      <SelectField
        label={`Límite de ${name}`}
        value={bounds}
        options={BOUNDS}
        onValue={(v) => {
          if (isBounds(v)) set(withBounds(goal, v))
        }}
        className="w-36 md:col-start-2 md:row-start-1"
      />
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted-foreground max-md:col-span-2 md:col-start-3 md:row-start-1">
        {goal.min !== undefined && (
          <NumberField
            label={`Mínimo de ${name}`}
            value={goal.min}
            min={0}
            onValue={(min) =>
              set({
                ...goal,
                min,
                ...(goal.max !== undefined && goal.max < min ? { max: min } : {}),
              })
            }
          />
        )}
        {bounds === "both" && "y"}
        {goal.max !== undefined && (
          <NumberField
            label={`Máximo de ${name}`}
            value={goal.max}
            min={lowestMax(goal)}
            onValue={(max) => set({ ...goal, max })}
          />
        )}
        {/* The section says it is weekly: on the phone the words make room for the fields. */}
        <span className="max-md:hidden">por semana</span>
      </span>
    </div>
  )
}
