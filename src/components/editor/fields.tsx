// The recipe's own data in the editor: its name as a big field, then its kind, category, liking,
// whether it usually goes along with another dish, its yield, how long it keeps, and the time its
// steps take. An order has no yield, keeping or time.
import { CalendarDaysIcon, CircleDotIcon, ClockIcon } from "lucide-react"
import type { ReactNode } from "react"
import { KIND_NAME, timeText } from "@/core/format"
import { activeMinutes, recipeMinutes } from "@/core/kitchen"
import { type Plan, plates, type RecipeKind } from "@/core/model"
import type { Draft } from "@/core/recipes"
import { Combobox } from "../combobox"
import { Chip, NumberField, type Option, SelectField, TextField } from "../controls"
import { Labeled } from "../layout"
import { LikingBadge } from "../liking"

const KINDS: readonly Option[] = (["meal", "snack", "order"] as const).map((k) => [k, KIND_NAME[k]])
const kindOf = (v: string): RecipeKind => (v === "snack" || v === "order" ? v : "meal")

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
  const categories = [
    ...new Set([...plan.recipes.map((r) => r.category), draft.category].filter((c) => c !== "")),
  ].toSorted((a, b) => a.localeCompare(b, "es"))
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
            onValue={(v) => onPatch({ kind: kindOf(v) })}
          />
        </Labeled>
        {draft.kind === "meal" && (
          <Chip
            on={draft.side === true}
            title="Completar la propone cuando falta verdura, y el reparto la sirve al lado de los platos de cada comida"
            onClick={() => onPatch({ side: draft.side !== true })}
          >
            Suele acompañar
          </Chip>
        )}
        {draft.kind === "snack" && (
          <Chip
            on={draft.blended === true}
            title="Su fruta cuenta como una porción por día como mucho: la licuada no reemplaza a la entera"
            onClick={() => onPatch({ blended: draft.blended !== true })}
          >
            Fruta licuada
          </Chip>
        )}
        <Labeled>
          Categoría
          <Combobox
            value={draft.category}
            options={categories.map((c) => [c, c])}
            onValue={(category) => onPatch({ category })}
            create={{
              text: (typed) => `Nueva categoría: ${typed}`,
              onCreate: (category) => onPatch({ category }),
            }}
            placeholder="Elegir"
            label="Categoría"
            className="w-40"
          />
        </Labeled>
        <LikingBadge liking={draft.liking} onLiking={(liking) => onPatch({ liking })} />
      </FieldLine>
      {draft.kind !== "order" && (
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
            {timeText(recipeMinutes(draft), activeMinutes(draft.steps))}
          </Labeled>
        </FieldLine>
      )}
    </div>
  )
}
