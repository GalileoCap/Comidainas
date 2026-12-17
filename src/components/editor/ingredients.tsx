// The ingredients of a recipe being edited: a row each, with a new one created in the catalog.
import { XIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { type Food, type IngredientId, ingredientId, type Plan } from "@/core/model"
import {
  createIngredient,
  type Draft,
  type DraftIngredient,
  freshKey,
  NEW_INGREDIENT,
  NEW_NAME,
  rowKey,
  UNITS,
} from "@/core/recipes"
import { setUnits } from "@/core/unit-edits"
import { otherUnits, unitsOf, unweighedUnit } from "@/core/units"
import { act, notify } from "@/effects/store"
import { Combobox } from "../combobox"
import {
  IconButton,
  LinkButton,
  NumberField,
  type Option,
  SelectField,
  TextField,
} from "../controls"
import { Labeled } from "../layout"

/** The unit select's value that makes a new ingredient a spice. */
const SPICE = "especia"
const UNIT_OPTIONS: readonly Option[] = [...UNITS.map((u): Option => [u, u]), [SPICE, SPICE]]
/** The value of a row whose ingredient is still new, which no option has. */
const UNSAVED = ""

/** The gray panel under a row, for what the row still needs. */
const ROW_PANEL =
  "mb-1.5 flex flex-wrap items-center gap-2 rounded-lg bg-muted px-2.5 py-2 text-muted-foreground md:ml-33"

/** The units a row can pick for a food: the ones that convert, then the rest of the usual. */
const rowUnits = (food: Food): readonly Option[] =>
  [...new Set([...unitsOf(food), ...UNITS])].map((u): Option => [u, u])

/** A row of a known food in a unit, which the row leaves out when it is the food's own. */
const inUnit = (
  ingredient: IngredientId,
  amount: number,
  food: Food,
  unit: string,
): DraftIngredient => (unit === food.unit ? { ingredient, amount } : { ingredient, amount, unit })

/** What the grams field shows before they are typed. */
const NOT_WEIGHED = 0

/**
 * The grams that let a row's unit convert to the food's own (A42), asked for only while they are
 * missing: of the row's unit, or of the food's own when the row writes a weight. They go to the
 * catalog at once.
 */
function MissingGrams({
  plan,
  id,
  food,
  unit,
}: {
  readonly plan: Plan
  readonly id: IngredientId
  readonly food: Food
  readonly unit: string | undefined
}) {
  const [grams, setGrams] = useState(NOT_WEIGHED)
  const missing = unweighedUnit(food, unit)
  if (missing === null) return null
  const load = (): void => {
    if (grams <= 0) return
    const next: Food =
      missing === food.unit
        ? { ...food, grams }
        : { ...food, units: [...otherUnits(food), { name: missing, grams }] }
    const r = setUnits(plan, id, next)
    if (r.ok) act(() => r.value, `1 ${missing} de ${food.name.toLowerCase()} pesa ${grams} g`)
    else notify(`Lo usa${r.error.length > 1 ? "n" : ""}: ${r.error.join(", ")}`)
    setGrams(NOT_WEIGHED)
  }
  return (
    <div className={ROW_PANEL}>
      <Labeled>
        1 {missing} de {food.name.toLowerCase()} pesa
        <NumberField
          label={`Gramos de 1 ${missing} de ${food.name}`}
          value={grams}
          min={0}
          onValue={setGrams}
        />
        g
      </Labeled>
      <Button variant="outline" onClick={load}>
        Cargar
      </Button>
    </div>
  )
}

export function IngredientRows({
  plan,
  draft,
  onDraft,
}: {
  readonly plan: Plan
  readonly draft: Draft
  readonly onDraft: (d: Draft) => void
}) {
  const catalog: readonly Option[] = Object.entries(plan.ingredients)
    .map(([id, ing]): Option => [id, ing.name])
    .toSorted((a, b) => a[1].localeCompare(b[1], "es"))
  /** Put a row in place, and carry the steps that used the old row over to the new one. */
  const setRow = (i: number, row: DraftIngredient): void => {
    const prev = draft.ingredients[i]
    const old = prev === undefined ? undefined : rowKey(prev)
    const now = rowKey(row)
    const rows = draft.ingredients.map((x, k) => (k === i ? row : x))
    const known = new Set(rows.map(rowKey))
    onDraft({
      ...draft,
      ingredients: rows,
      steps: draft.steps.map((s) => ({
        ...s,
        ingredients: s.ingredients.map((x) => (x === old ? now : x)).filter((x) => known.has(x)),
      })),
    })
  }
  const remove = (i: number): void => {
    const row = draft.ingredients[i]
    const gone = row === undefined ? undefined : rowKey(row)
    onDraft({
      ...draft,
      ingredients: draft.ingredients.filter((_, k) => k !== i),
      steps: draft.steps.map((s) => ({
        ...s,
        ingredients: s.ingredients.filter((x) => x !== gone),
      })),
    })
  }
  const fresh = (amount: number, name: string): DraftIngredient => ({
    ingredient: null,
    key: freshKey(draft.ingredients),
    amount,
    proposed: { ...NEW_INGREDIENT, name },
  })
  const add = (): void => {
    const unused = Object.keys(plan.ingredients).find(
      (id) => !draft.ingredients.some((x) => x.ingredient === id),
    )
    const row: DraftIngredient =
      unused === undefined
        ? fresh(1, NEW_INGREDIENT.name)
        : { ingredient: ingredientId(unused), amount: 1 }
    onDraft({ ...draft, ingredients: [...draft.ingredients, row] })
  }
  const create = (i: number): void => {
    const row = draft.ingredients[i]
    if (row?.ingredient !== null || row === undefined) return
    const made = createIngredient(plan, row.proposed)
    if (made === null) {
      notify("Falta el nombre del ingrediente")
      return
    }
    act(() => made[1], `${row.proposed.name.trim()} está en el catálogo`)
    setRow(i, { ingredient: made[0], amount: row.amount })
  }
  return (
    <div>
      {draft.ingredients.map((row, i) => {
        const ing = row.ingredient === null ? undefined : plan.ingredients[row.ingredient]
        const spice = row.ingredient === null ? row.proposed.spice : ing?.kind === "spice"
        return (
          <div key={i}>
            <div className="grid grid-cols-[60px_88px_1fr_32px] items-center gap-2.5 py-1.5 md:grid-cols-[74px_100px_1fr_32px]">
              {spice ? (
                <span className="col-span-2 text-muted-foreground">a gusto</span>
              ) : (
                <>
                  <NumberField
                    label="Cantidad"
                    value={row.amount}
                    min={0}
                    decimals
                    className="w-full"
                    onValue={(amount) => setRow(i, { ...row, amount })}
                  />
                  {row.ingredient !== null && ing?.kind === "food" ? (
                    <SelectField
                      label={`Unidad de ${ing.name}`}
                      value={row.unit ?? ing.unit}
                      options={rowUnits(ing)}
                      className="w-full"
                      onValue={(u) => setRow(i, inUnit(row.ingredient, row.amount, ing, u))}
                    />
                  ) : (
                    <span className="text-muted-foreground">
                      {row.ingredient === null && row.proposed.unit}
                    </span>
                  )}
                </>
              )}
              <span className="flex min-w-0 items-center gap-1.5">
                <Combobox
                  label="Ingrediente"
                  value={row.ingredient ?? UNSAVED}
                  options={catalog}
                  onValue={(v) => setRow(i, { ingredient: ingredientId(v), amount: row.amount })}
                  create={{
                    text: (typed) => `Nuevo ingrediente: ${typed}`,
                    onCreate: (name) => setRow(i, fresh(row.amount, name)),
                  }}
                  placeholder={row.ingredient === null ? row.proposed.name || NEW_NAME : ""}
                  className="min-w-0 flex-1"
                />
              </span>
              <IconButton icon={XIcon} label="Borrar" onClick={() => remove(i)} />
            </div>
            {row.ingredient !== null && ing?.kind === "food" && (
              <MissingGrams plan={plan} id={row.ingredient} food={ing} unit={row.unit} />
            )}
            {row.ingredient === null && (
              <div className={ROW_PANEL}>
                <TextField
                  value={row.proposed.name}
                  onValue={(name) => setRow(i, { ...row, proposed: { ...row.proposed, name } })}
                  placeholder="Nombre del ingrediente"
                  aria-label="Nombre del ingrediente"
                  className="w-44 bg-card"
                />
                <SelectField
                  label="Unidad"
                  value={row.proposed.spice ? SPICE : row.proposed.unit}
                  options={UNIT_OPTIONS}
                  onValue={(unit) =>
                    setRow(i, {
                      ...row,
                      proposed:
                        unit === SPICE
                          ? { ...row.proposed, spice: true }
                          : { ...row.proposed, spice: false, unit },
                    })
                  }
                />
                {!row.proposed.spice && (
                  <Labeled>
                    se conserva
                    <NumberField
                      label="Días que se conserva"
                      value={row.proposed.keepsDays}
                      min={1}
                      onValue={(keepsDays) =>
                        setRow(i, { ...row, proposed: { ...row.proposed, keepsDays } })
                      }
                    />
                    días
                  </Labeled>
                )}
                <Button variant="outline" onClick={() => create(i)}>
                  Crear
                </Button>
              </div>
            )}
          </div>
        )
      })}
      <div>
        <LinkButton onClick={add}>+ Ingrediente</LinkButton>
      </div>
    </div>
  )
}
