// Los pasos de una receta en el editor: cada uno en una tarjeta, reordenados con su agarradera.

import { GripVerticalIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { stepDeps } from "@/core/kitchen"
import type { AheadDays, IngredientId, Plan, Step } from "@/core/model"
import { type Draft, draftIngredients, NEW_STEP, reorderSteps } from "@/core/recipes"
import { cn } from "@/lib/cn"
import { StepNumber } from "../card"
import {
  Chip,
  IconButton,
  LinkButton,
  NumberField,
  type Option,
  SelectField,
  TextField,
} from "../controls"
import { dragFrom, useDrop } from "../drag"
import { Labeled, Text } from "../layout"
import { MultiSelect } from "../multi-select"

/** What a step with no text is called where it is listed. */
const UNTITLED = "sin texto"

export function StepCards({
  plan,
  draft,
  onDraft,
}: {
  readonly plan: Plan
  readonly draft: Draft
  readonly onDraft: (d: Draft) => void
}) {
  const steps = draft.steps
  const order = (): number[] => steps.map((_, k) => k)
  const setSteps = (next: readonly Step[]): void => onDraft({ ...draft, steps: next })
  const setStep = (i: number, patch: Partial<Step>): void =>
    setSteps(steps.map((s, k) => (k === i ? { ...s, ...patch } : s)))
  const move = (from: number, to: number): void => {
    const o = order()
    o.splice(from, 1)
    o.splice(to, 0, from)
    setSteps(reorderSteps(steps, o))
  }
  const ingredients = draftIngredients(plan, draft)
  const utensils: readonly Option[] = Object.keys(plan.utensils).map((u) => [u, u])
  return (
    <>
      {steps.map((s, i) => (
        <StepCard
          // The drag moves a step by its place in the recipe, so the place is its key.
          key={i}
          index={i}
          step={s}
          steps={steps}
          ingredients={ingredients}
          utensils={utensils}
          onStep={(patch) => setStep(i, patch)}
          onRemove={() =>
            setSteps(
              reorderSteps(
                steps,
                order().filter((k) => k !== i),
              ),
            )
          }
          onDropStep={(from) => move(from, i)}
        />
      ))}
      <div>
        <LinkButton onClick={() => setSteps([...steps, NEW_STEP])}>+ Paso</LinkButton>
      </div>
    </>
  )
}

const AHEAD_UNITS: readonly Option[] = [
  ["1", "días"],
  ["7", "semanas"],
  ["30", "meses"],
]

/** The unit a window reads best in: months or weeks when its days are whole ones. */
const unitOf = (days: number): number =>
  days > 0 && days % 30 === 0 ? 30 : days > 0 && days % 7 === 0 ? 7 : 1

/** "Se puede hacer hasta N días antes", and whether it must be done before the cooking day. */
function Ahead({
  ahead,
  onAhead,
}: {
  readonly ahead: AheadDays
  readonly onAhead: (a: AheadDays) => void
}) {
  const [unit, setUnit] = useState(() => unitOf(ahead.max))
  const setMax = (max: number): void => onAhead({ min: Math.min(ahead.min, max), max })
  return (
    <Labeled>
      Se puede hacer hasta
      <NumberField
        label="Cuánto antes"
        value={ahead.max / unit}
        min={0}
        onValue={(n) => setMax(n * unit)}
      />
      <SelectField
        label="Unidad"
        value={String(unit)}
        options={AHEAD_UNITS}
        onValue={(v) => {
          const next = Number(v)
          setUnit(next)
          setMax((ahead.max / unit) * next)
        }}
      />
      antes
      {ahead.max > 0 && (
        <Chip
          on={ahead.min > 0}
          title="Remojar, marinar: tiene que estar hecho antes del día de la cocción"
          onClick={() => onAhead({ ...ahead, min: ahead.min > 0 ? 0 : 1 })}
        >
          No el mismo día
        </Chip>
      )}
    </Labeled>
  )
}

function StepCard({
  index: i,
  step: s,
  steps,
  ingredients,
  utensils,
  onStep,
  onRemove,
  onDropStep,
}: {
  readonly index: number
  readonly step: Step
  readonly steps: readonly Step[]
  readonly ingredients: readonly (readonly [IngredientId, string])[]
  readonly utensils: readonly Option[]
  readonly onStep: (patch: Partial<Step>) => void
  readonly onRemove: () => void
  readonly onDropStep: (from: number) => void
}) {
  const drop = useDrop(["step"], (_, value) => onDropStep(Number(value)))
  const deps = stepDeps(steps, i)
  const before: readonly Option[] = steps
    .slice(0, i)
    .map((q, j) => [String(j), `${j + 1}. ${q.text || UNTITLED}`])
  return (
    <div
      className={cn(
        "rounded-xl border bg-card px-4 py-3.5",
        drop.over && "outline-2 -outline-offset-2 outline-primary",
      )}
      {...drop.props}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex cursor-grab py-0.5 text-muted-foreground/60 hover:text-muted-foreground [&>svg]:size-4"
          title="Arrastrá para reordenar"
          {...dragFrom("step", String(i))}
        >
          <GripVerticalIcon />
        </span>
        <StepNumber n={i + 1} />
        <TextField
          value={s.text}
          onValue={(text) => onStep({ text })}
          placeholder="Qué hay que hacer"
          aria-label={`Paso ${i + 1}`}
          className="min-w-0 flex-1"
        />
        <NumberField
          label="Minutos"
          value={s.minutes}
          min={1}
          onValue={(minutes) => onStep({ minutes })}
        />
        <Text tone="muted">min</Text>
        <Chip
          on={s.passive}
          title="Hervir, hornear, remojar: no ocupa las manos"
          onClick={() => onStep({ passive: !s.passive })}
        >
          Corre solo
        </Chip>
        <IconButton icon={XIcon} label="Borrar paso" onClick={onRemove} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4.5 gap-y-2 text-small text-muted-foreground">
        {i > 0 && (
          <Labeled>
            Después de
            <MultiSelect
              label="Después de"
              options={before}
              chosen={deps.map(String)}
              empty=""
              summary={
                deps.length > 0
                  ? `paso ${deps.map((j) => j + 1).join(", ")}`
                  : "ninguno, en paralelo"
              }
              onChosen={(vs) => onStep({ after: vs.map(Number).toSorted((a, b) => a - b) })}
            />
          </Labeled>
        )}
        <Labeled>
          Ingredientes
          <MultiSelect
            label="Ingredientes"
            options={ingredients}
            chosen={s.ingredients}
            empty="ninguno"
            onChosen={(vs) =>
              onStep({ ingredients: ingredients.flatMap(([id]) => (vs.includes(id) ? [id] : [])) })
            }
          />
        </Labeled>
        <Labeled>
          Usa
          <MultiSelect
            label="Usa"
            options={utensils}
            chosen={s.utensils}
            empty="nada"
            onChosen={(chosen) => onStep({ utensils: chosen })}
          />
        </Labeled>
        <Ahead ahead={s.ahead} onAhead={(ahead) => onStep({ ahead })} />
      </div>
    </div>
  )
}
