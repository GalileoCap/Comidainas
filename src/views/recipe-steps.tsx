// Los pasos de una receta en el editor: cada uno en una tarjeta, reordenados con su agarradera.

import { GripVerticalIcon, XIcon } from "lucide-react"
import {
  Chip,
  IconButton,
  LinkButton,
  NumberField,
  type Option,
  TextField,
} from "@/components/controls"
import { dragFrom, useDrop } from "@/components/drag"
import { MultiSelect } from "@/components/multi-select"
import { stepDeps } from "@/core/kitchen"
import type { IngredientId, Plan, Step } from "@/core/model"
import { type Draft, knownIngredients, NEW_STEP, reorderSteps } from "@/core/recipes"
import { cn } from "@/lib/cn"
import { editor as looks } from "@/looks/editor-looks"
import { layout } from "@/looks/layout-looks"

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
  const ingredients = knownIngredients(plan, draft)
  const utensils: readonly Option[] = Object.keys(plan.utensils).map((u) => [u, u])
  return (
    <>
      {steps.map((s, i) => (
        <StepCard
          // A step is its place in the recipe, which is what the drag moves.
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
      <LinkButton className={looks.more} onClick={() => setSteps([...steps, NEW_STEP])}>
        + Paso
      </LinkButton>
    </>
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
    <div className={cn(looks.card, drop.over && looks.cardOver)} {...drop.props}>
      <div className={looks.cardHead}>
        <span
          className={looks.grip}
          title="Arrastrá para reordenar"
          {...dragFrom("step", String(i))}
        >
          <GripVerticalIcon />
        </span>
        <span className={looks.number}>{i + 1}</span>
        <TextField
          value={s.text}
          onValue={(text) => onStep({ text })}
          placeholder="Qué hay que hacer"
          aria-label={`Paso ${i + 1}`}
          className={looks.stepText}
        />
        <NumberField
          label="Minutos"
          value={s.minutes}
          min={1}
          onValue={(minutes) => onStep({ minutes })}
        />
        <span className={layout.muted}>min</span>
        <Chip
          on={s.passive}
          title="Hervir, hornear, remojar: no ocupa las manos"
          onClick={() => onStep({ passive: !s.passive })}
        >
          Corre solo
        </Chip>
        <IconButton icon={XIcon} label="Borrar paso" onClick={onRemove} />
      </div>
      <div className={looks.cardMore}>
        {i > 0 && (
          <span className={layout.iconText}>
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
          </span>
        )}
        <span className={layout.iconText}>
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
        </span>
        <span className={layout.iconText}>
          Usa
          <MultiSelect
            label="Usa"
            options={utensils}
            chosen={s.utensils}
            empty="nada"
            onChosen={(chosen) => onStep({ utensils: chosen })}
          />
        </span>
        <span className={layout.iconText}>
          Se puede hacer
          <NumberField
            label="Días antes"
            value={s.aheadDays}
            min={0}
            onValue={(aheadDays) => onStep({ aheadDays })}
          />
          días antes
        </span>
      </div>
    </div>
  )
}
