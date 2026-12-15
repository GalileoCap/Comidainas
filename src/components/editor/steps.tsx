// The steps of a recipe in the editor: a line each, reordered by its handle, and edited one at a
// time in a dialog.

import { GripVerticalIcon, PencilIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { stepDeps } from "@/core/kitchen"
import type { AheadDays, IngredientId, Plan, Step } from "@/core/model"
import { type Draft, draftIngredients, NEW_STEP, reorderSteps } from "@/core/recipes"
import { cn } from "@/lib/cn"
import { StepNumber } from "../card"
import { MultiSelect } from "../combobox"
import {
  Chip,
  LinkButton,
  NumberField,
  type Option,
  PlainButton,
  SelectField,
  TextField,
} from "../controls"
import { dragFrom, useDrop } from "../drag"
import { Labeled, Text } from "../layout"
import { ICON } from "../shared-looks"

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
  const [editing, setEditing] = useState<number | null>(null)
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
  const utensils: readonly Option[] = plan.utensils.map((u) => [u, u])
  const open = editing === null ? undefined : steps[editing]
  return (
    <>
      {steps.map((s, i) => (
        <StepLine
          // The drag moves a step by its place in the recipe, so the place is its key.
          key={i}
          index={i}
          step={s}
          steps={steps}
          onOpen={() => setEditing(i)}
          onDropStep={(from) => move(from, i)}
        />
      ))}
      <div>
        <LinkButton
          onClick={() => {
            setSteps([...steps, NEW_STEP])
            setEditing(steps.length)
          }}
        >
          + Paso
        </LinkButton>
      </div>
      <Dialog open={open !== undefined} onOpenChange={(o) => o || setEditing(null)}>
        {editing !== null && open && (
          <StepDialog
            index={editing}
            step={open}
            steps={steps}
            ingredients={ingredients}
            utensils={utensils}
            onStep={(patch) => setStep(editing, patch)}
            onRemove={() => {
              setSteps(
                reorderSteps(
                  steps,
                  order().filter((k) => k !== editing),
                ),
              )
              setEditing(null)
            }}
          />
        )}
      </Dialog>
    </>
  )
}

/** What a step says in its line: minutes, whether it runs alone, what it uses, how far ahead. */
function stepNote(s: Step, steps: readonly Step[], i: number): string {
  const deps = stepDeps(steps, i)
  return [
    `${s.minutes} min`,
    s.passive && "corre solo",
    i > 0 && deps.length === 0 && "en paralelo",
    i > 0 &&
      deps.length > 0 &&
      !(deps.length === 1 && deps[0] === i - 1) &&
      `después del ${deps.map((j) => j + 1).join(" y ")}`,
    s.utensils.length > 0 && s.utensils.join(", "),
    s.ahead.max > 0 && `hasta ${s.ahead.max} días antes`,
  ]
    .filter((x) => typeof x === "string")
    .join(" · ")
}

/** A step as a line: its handle, its number, its text and its numbers. It opens to edit. */
function StepLine({
  index: i,
  step: s,
  steps,
  onOpen,
  onDropStep,
}: {
  readonly index: number
  readonly step: Step
  readonly steps: readonly Step[]
  readonly onOpen: () => void
  readonly onDropStep: (from: number) => void
}) {
  const drop = useDrop(["step"], (_, value) => onDropStep(Number(value)))
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border bg-card px-3 py-2",
        drop.over && "outline-2 -outline-offset-2 outline-primary",
      )}
      {...drop.props}
    >
      <span
        className="inline-flex cursor-grab py-0.5 text-muted-foreground/60 hover:text-muted-foreground [&>svg]:size-4"
        title="Arrastrá para reordenar"
        {...dragFrom("step", String(i))}
      >
        <GripVerticalIcon />
      </span>
      <StepNumber n={i + 1} />
      <PlainButton
        aria-label={`Editar el paso ${i + 1}`}
        className="flex min-w-0 flex-1 flex-col"
        onClick={onOpen}
      >
        <span className={cn("truncate", s.text === "" && "text-muted-foreground")}>
          {s.text || UNTITLED}
        </span>
        <Text tone="muted" small>
          {stepNote(s, steps, i)}
        </Text>
      </PlainButton>
      <PencilIcon className={cn(ICON, "text-muted-foreground")} />
    </div>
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

/** A label and its control, a row of the step's dialog. */
function Field({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <>
      <Text tone="muted">{label}</Text>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
    </>
  )
}

/** Everything about one step. Changes go to the draft as they are made, and Listo closes. */
function StepDialog({
  index: i,
  step: s,
  steps,
  ingredients,
  utensils,
  onStep,
  onRemove,
}: {
  readonly index: number
  readonly step: Step
  readonly steps: readonly Step[]
  readonly ingredients: readonly (readonly [IngredientId, string])[]
  readonly utensils: readonly Option[]
  readonly onStep: (patch: Partial<Step>) => void
  readonly onRemove: () => void
}) {
  const deps = stepDeps(steps, i)
  const before: readonly Option[] = steps
    .slice(0, i)
    .map((q, j) => [String(j), `${j + 1}. ${q.text || UNTITLED}`])
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Paso {i + 1}</DialogTitle>
        <DialogDescription>Lo que cambies queda en la receta al guardarla.</DialogDescription>
      </DialogHeader>
      <TextField
        value={s.text}
        onValue={(text) => onStep({ text })}
        placeholder="Qué hay que hacer"
        aria-label={`Paso ${i + 1}`}
      />
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3">
        <Field label="Tarda">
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
        </Field>
        {i > 0 && (
          <Field label="Después de">
            <MultiSelect
              label="Después de"
              options={before}
              chosen={deps.map(String)}
              empty="ninguno, en paralelo"
              className="flex-1"
              onChosen={(vs) => onStep({ after: vs.map(Number).toSorted((a, b) => a - b) })}
            />
          </Field>
        )}
        <Field label="Ingredientes">
          <MultiSelect
            label="Ingredientes"
            options={ingredients}
            chosen={s.ingredients}
            empty="ninguno"
            className="flex-1"
            onChosen={(vs) =>
              onStep({ ingredients: ingredients.flatMap(([id]) => (vs.includes(id) ? [id] : [])) })
            }
          />
        </Field>
        <Field label="Usa">
          <MultiSelect
            label="Usa"
            options={utensils}
            chosen={s.utensils}
            empty="nada"
            className="flex-1"
            onChosen={(chosen) => onStep({ utensils: chosen })}
          />
        </Field>
        <Field label="Adelantar">
          <Ahead ahead={s.ahead} onAhead={(ahead) => onStep({ ahead })} />
        </Field>
      </div>
      <DialogFooter>
        <LinkButton quiet onClick={onRemove}>
          Borrar paso
        </LinkButton>
        <DialogClose asChild>
          <Button>Listo</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}
