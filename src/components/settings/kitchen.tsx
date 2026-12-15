// The kitchen as Configuración edits it: the diners of each meal, the utensils and the ingredients.
import { XIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import type { Weekday } from "@/core/days"
import { MEAL_NAME, WEEKDAY_LONG } from "@/core/format"
import { type Ingredient, type IngredientId, ingredientId, MEALS, type Plan } from "@/core/model"
import { NEW_INGREDIENT, UNITS } from "@/core/recipes"
import {
  removeIngredient,
  removeUtensil,
  renameIngredient,
  setIngredient,
  setUsualDiners,
  setUtensil,
} from "@/core/settings"
import { act, notify } from "@/effects/store"
import { Tag } from "../card"
import {
  CommitField,
  IconButton,
  NumberField,
  type Option,
  SelectField,
  TextField,
} from "../controls"
import { Explain, Text } from "../layout"

/** The week as the Semana shows it, Monday first. */
export const WEEK: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0]

const KINDS: readonly Option[] = [
  ["food", "Se compra"],
  ["spice", "Especia"],
]

/** The usual diners of each meal, a row per weekday. */
export function DinersTable({ plan }: { readonly plan: Plan }) {
  return (
    <div className="grid max-w-xs grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1.5">
      <span />
      {MEALS.map((m) => (
        <Text key={m} tone="muted">
          {MEAL_NAME[m]}
        </Text>
      ))}
      {WEEK.map((w) => (
        <DinersRow key={w} plan={plan} day={w} />
      ))}
    </div>
  )
}

function DinersRow({ plan, day }: { readonly plan: Plan; readonly day: Weekday }) {
  return (
    <>
      <span>{WEEKDAY_LONG[day]}</span>
      {MEALS.map((m) => (
        <NumberField
          key={m}
          label={`${MEAL_NAME[m]} del ${WEEKDAY_LONG[day]}`}
          value={plan.diners[day][m]}
          min={0}
          onValue={(n) => act((p) => setUsualDiners(p, day, m, n))}
        />
      ))}
    </>
  )
}

/** A line of the utensil list: its name grows, its controls follow. */
const ITEM_ROW = "flex items-center gap-2 py-1 [&>:first-child]:flex-1"

function ItemRow({ children }: { readonly children: ReactNode }) {
  return <div className={ITEM_ROW}>{children}</div>
}

/** The utensils and how many, each removable unless a recipe uses it, and a field to add one. */
export function UtensilList({ plan }: { readonly plan: Plan }) {
  const [name, setName] = useState("")
  const add = (): void => {
    const next = setUtensil(plan, name, 1)
    if (next === null) return
    act(() => next)
    setName("")
  }
  const remove = (u: string): void => {
    const r = removeUtensil(plan, u)
    if (r.ok) act(() => r.value, `Sin ${u}`)
    else notify(`Lo usa${r.error.length > 1 ? "n" : ""}: ${r.error.join("; ")}`)
  }
  return (
    <div className="max-w-sm">
      {Object.entries(plan.utensils)
        .toSorted(([a], [b]) => a.localeCompare(b, "es"))
        .map(([u, n]) => (
          <ItemRow key={u}>
            <span>{u}</span>
            <NumberField
              label={`Cuántos: ${u}`}
              value={n}
              min={1}
              onValue={(count) => act((p) => setUtensil(p, u, count) ?? p)}
            />
            <IconButton icon={XIcon} label={`Sacar ${u}`} onClick={() => remove(u)} />
          </ItemRow>
        ))}
      <form
        className={ITEM_ROW}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <TextField
          value={name}
          onValue={setName}
          placeholder="Otro utensilio, como wok"
          aria-label="Nuevo utensilio"
        />
        <Button type="submit" variant="outline">
          Agregar
        </Button>
      </form>
    </div>
  )
}

/** The ingredient catalog, a row each: name, kind, unit and how long it keeps. */
export function IngredientList({ plan }: { readonly plan: Plan }) {
  const entries = Object.entries(plan.ingredients).toSorted(([, a], [, b]) =>
    a.name.localeCompare(b.name, "es"),
  )
  const rename = (id: IngredientId, name: string): void => {
    const r = renameIngredient(plan, id, name)
    if (r.ok) act(() => r.value)
    else
      notify(r.error === "blank" ? "El nombre no puede quedar vacío" : `Ya hay un ${name.trim()}`)
  }
  const remove = (id: IngredientId, name: string): void => {
    const r = removeIngredient(plan, id)
    if (r.ok) act(() => r.value, `${name} salió del catálogo`)
    else notify(`Lo usa${r.error.length > 1 ? "n" : ""}: ${r.error.join(", ")}`)
  }
  if (entries.length === 0) return <Explain>Se agregan al cargar recetas.</Explain>
  return (
    <div>
      {entries.map(([key, ing]) => {
        const id = ingredientId(key)
        return (
          <IngredientRow
            key={key}
            ingredient={ing}
            onIngredient={(next) => act((p) => setIngredient(p, id, next))}
            onRename={(name) => rename(id, name)}
            onRemove={() => remove(id, ing.name)}
          />
        )
      })}
    </div>
  )
}

function IngredientRow({
  ingredient: ing,
  onIngredient,
  onRename,
  onRemove,
}: {
  readonly ingredient: Ingredient
  readonly onIngredient: (i: Ingredient) => void
  readonly onRename: (name: string) => void
  readonly onRemove: () => void
}) {
  const mark = ing.incomplete ? { incomplete: true as const } : {}
  const units: readonly Option[] = [
    ...new Set([...UNITS, ...(ing.kind === "food" ? [ing.unit] : [])]),
  ].map((u) => [u, u])
  const food = "inline-flex items-center gap-1.5 text-muted-foreground max-md:col-span-2"
  return (
    <div className="grid max-w-2xl grid-cols-[auto_1fr_2rem] items-center gap-x-2.5 gap-y-1 border-b py-1.5 md:grid-cols-[1fr_auto_minmax(14rem,auto)_2rem]">
      <span className="flex min-w-0 items-center max-md:col-span-2">
        <CommitField
          value={ing.name}
          onCommit={onRename}
          aria-label={`Nombre de ${ing.name}`}
          className="min-w-0 flex-1 border-transparent bg-transparent px-1.5 shadow-none hover:border-input"
        />
        {ing.incomplete && <Tag title="Falta cargar su nutrición y su precio">incompleto</Tag>}
      </span>
      <SelectField
        label={`Tipo de ${ing.name}`}
        value={ing.kind}
        options={KINDS}
        onValue={(v) =>
          onIngredient(
            v === "spice"
              ? { kind: "spice", name: ing.name, ...mark }
              : {
                  kind: "food",
                  name: ing.name,
                  unit: NEW_INGREDIENT.unit,
                  keepsDays: NEW_INGREDIENT.keepsDays,
                  ...mark,
                },
          )
        }
      />
      {ing.kind === "food" ? (
        <span className={food}>
          <SelectField
            label={`Unidad de ${ing.name}`}
            value={ing.unit}
            options={units}
            onValue={(unit) => onIngredient({ ...ing, unit })}
          />
          dura
          <NumberField
            label={`Días que dura ${ing.name}`}
            value={ing.keepsDays}
            min={1}
            onValue={(keepsDays) => onIngredient({ ...ing, keepsDays })}
          />
          días
        </span>
      ) : (
        <span className={food}>a gusto</span>
      )}
      {/* On the phone the remove button goes up beside the name, and the fields get a line. */}
      <IconButton
        icon={XIcon}
        label={`Sacar ${ing.name}`}
        className="max-md:col-start-3 max-md:row-start-1"
        onClick={onRemove}
      />
    </div>
  )
}
