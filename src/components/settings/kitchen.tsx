// The kitchen as Configuración edits it: the utensils and the ingredients, with what the week's
// nutrition reads from each.
import { XIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import { GROUP_NAME, plural } from "@/core/format"
import { type Ingredient, type IngredientId, ingredientId, type Plan } from "@/core/model"
import { NEW_INGREDIENT, UNITS } from "@/core/recipes"
import {
  addUtensil,
  removeIngredient,
  removeUtensil,
  renameIngredient,
  setIngredient,
} from "@/core/settings"
import { act, notify } from "@/effects/store"
import {
  CommitField,
  IconButton,
  LinkButton,
  NumberField,
  type Option,
  PlainButton,
  SearchField,
  SelectField,
  TextField,
} from "../controls"
import { Explain, Form, FormLine, Text } from "../layout"
import { NutritionFields } from "./nutrition-fields"

const KINDS: readonly Option[] = [
  ["food", "Se compra"],
  ["spice", "Especia"],
]

/** A line of the utensil list: its name grows, its controls follow. */
const ITEM_ROW = "flex items-center gap-2 py-1 [&>:first-child]:flex-1"

function ItemRow({ children }: { readonly children: ReactNode }) {
  return <div className={ITEM_ROW}>{children}</div>
}

/** The utensils, each removable unless a recipe uses it, and a field to add one. */
export function UtensilList({ plan }: { readonly plan: Plan }) {
  const [name, setName] = useState("")
  const add = (): void => {
    const next = addUtensil(plan, name)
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
      {plan.utensils.map((u) => (
        <ItemRow key={u}>
          <span>{u}</span>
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

/** No ingredient open. */
const NONE_OPEN = ""

/** Whether an ingredient's name has what was typed, with or without accents. */
const matches = (name: string, typed: string): boolean => fold(name).includes(fold(typed.trim()))
const fold = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

/**
 * The ingredient catalog: a line each with what it is, and a search over the names. A tap opens one
 * ingredient's form under its line, and closes the one open before.
 */
export function IngredientList({ plan }: { readonly plan: Plan }) {
  const [typed, setTyped] = useState("")
  const [open, setOpen] = useState(NONE_OPEN)
  const entries = Object.entries(plan.ingredients)
    .filter(([, ing]) => matches(ing.name, typed))
    .toSorted(([, a], [, b]) => a.name.localeCompare(b.name, "es"))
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
  if (Object.keys(plan.ingredients).length === 0)
    return <Explain>Se agregan al cargar recetas.</Explain>
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <SearchField value={typed} onValue={setTyped} label="Buscar un ingrediente" />
      <div>
        {entries.map(([key, ing]) => {
          const id = ingredientId(key)
          const opened = open === key
          return (
            <div key={key} className="border-b">
              <PlainButton
                aria-expanded={opened}
                className="flex w-full items-baseline gap-3 py-2 text-left hover:text-primary"
                onClick={() => setOpen(opened ? NONE_OPEN : key)}
              >
                <span className="font-medium">{ing.name}</span>
                <Text tone="muted" small>
                  {summary(ing)}
                </Text>
                {lacks(ing) && (
                  <Text tone="bad" small>
                    sin grupo
                  </Text>
                )}
              </PlainButton>
              {opened && (
                <IngredientForm
                  ingredient={ing}
                  onIngredient={(next) => act((p) => setIngredient(p, id, next))}
                  onRename={(name) => rename(id, name)}
                  onRemove={() => remove(id, ing.name)}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** What an ingredient is, on its line: "u, dura 31 días, verdura", or "especia". */
function summary(ing: Ingredient): string {
  if (ing.kind === "spice") return "especia"
  const group = ing.nutrition ? `, ${GROUP_NAME[ing.nutrition.group].toLowerCase()}` : ""
  return `${ing.unit}, dura ${plural(ing.keepsDays, "día", "días")}${group}`
}

/** A food the week's nutrition cannot count yet. */
const lacks = (ing: Ingredient): boolean => ing.kind === "food" && ing.nutrition === undefined

function IngredientForm({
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
  return (
    <div className="flex flex-col gap-3 pb-4">
      <Form>
        <FormLine label="Nombre">
          <CommitField value={ing.name} onCommit={onRename} aria-label={`Nombre de ${ing.name}`} />
        </FormLine>
        <FormLine label="Tipo">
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
        </FormLine>
        {ing.kind === "food" && (
          <>
            <FormLine label="Unidad">
              <SelectField
                label={`Unidad de ${ing.name}`}
                value={ing.unit}
                options={units}
                onValue={(unit) => onIngredient({ ...ing, unit })}
              />
            </FormLine>
            <FormLine label="Dura">
              <NumberField
                label={`Días que dura ${ing.name}`}
                value={ing.keepsDays}
                min={1}
                onValue={(keepsDays) => onIngredient({ ...ing, keepsDays })}
              />
              días
            </FormLine>
            <NutritionFields food={ing} onFood={onIngredient} />
          </>
        )}
      </Form>
      <LinkButton quiet onClick={onRemove}>
        Sacar del catálogo
      </LinkButton>
    </div>
  )
}
