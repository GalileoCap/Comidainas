// The recipe's own data in the editor: its name as a big field, then its kind, category, liking,
// yield, how long it keeps, and the time its steps take.
import { CalendarDaysIcon, CircleDotIcon, ClockIcon, HeartIcon } from "lucide-react"
import type { ReactNode } from "react"
import { LIKING, timeText } from "@/core/format"
import { activeMinutes, recipeMinutes } from "@/core/kitchen"
import { type Liking, type Plan, plates } from "@/core/model"
import type { Draft } from "@/core/recipes"
import { NumberField, type Option, SelectField, TextField } from "../controls"
import { Labeled } from "../layout"

const KINDS: readonly Option[] = [
  ["meal", "Comida"],
  ["snack", "Snack"],
]
const LIKING_VALUES: readonly Liking[] = [1, 2, 3]
const LIKINGS: readonly Option[] = LIKING_VALUES.map((n) => [String(n), LIKING[n]])

const isLiking = (n: number): n is Liking => n === 1 || n === 2 || n === 3

function FieldLine({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4.5 gap-y-2 text-muted-foreground">
      {children}
    </div>
  )
}

export function DraftFields({
  plan,
  draft,
  onPatch,
}: {
  readonly plan: Plan
  readonly draft: Draft
  readonly onPatch: (patch: Partial<Draft>) => void
}) {
  const categories = [...new Set(plan.recipes.map((r) => r.category))].toSorted()
  return (
    <div className="flex flex-col gap-3">
      <TextField
        value={draft.name}
        onValue={(name) => onPatch({ name })}
        placeholder="Nombre de la receta"
        aria-label="Nombre de la receta"
        className="h-auto rounded-none border-0 border-b px-0 py-1 font-heading text-name font-semibold shadow-none focus-visible:ring-0 md:text-name"
      />
      <FieldLine>
        <Labeled>
          Tipo
          <SelectField
            label="Tipo"
            value={draft.kind}
            options={KINDS}
            onValue={(v) => onPatch({ kind: v === "snack" ? "snack" : "meal" })}
          />
        </Labeled>
        <Labeled>
          Categoría
          <TextField
            value={draft.category}
            onValue={(category) => onPatch({ category })}
            suggestions={categories}
            aria-label="Categoría"
            className="w-36"
          />
        </Labeled>
        <Labeled>
          <HeartIcon />
          Me gusta
          <SelectField
            label="Me gusta"
            value={String(draft.liking)}
            options={LIKINGS}
            onValue={(v) => {
              const n = Number(v)
              if (isLiking(n)) onPatch({ liking: n })
            }}
          />
        </Labeled>
      </FieldLine>
      <FieldLine>
        <Labeled>
          <CircleDotIcon />
          Rinde
          <NumberField
            label="Rinde"
            value={draft.plates}
            min={1}
            onValue={(n) => onPatch({ plates: plates(n) })}
          />
          {draft.kind === "snack" ? "porciones" : "platos"}
        </Labeled>
        <Labeled>
          <CalendarDaysIcon />
          Dura
          <NumberField
            label="Dura"
            value={draft.keepsDays}
            min={1}
            onValue={(keepsDays) => onPatch({ keepsDays })}
          />
          días
        </Labeled>
        <Labeled>
          <ClockIcon />
          {timeText(recipeMinutes(draft, plan.utensils), activeMinutes(draft.steps))}
        </Labeled>
      </FieldLine>
    </div>
  )
}
