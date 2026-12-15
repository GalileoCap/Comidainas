// Editar o cargar una receta: pegada como texto o en el formulario, con ingredientes nuevos que se
// crean en el catálogo y pasos que se reordenan arrastrando.
import { CalendarDaysIcon, CircleDotIcon, ClockIcon, HeartIcon, XIcon } from "lucide-react"
import { useState } from "react"
import {
  IconButton,
  LinkButton,
  NumberField,
  type Option,
  SelectField,
  TextArea,
  TextField,
} from "@/components/controls"
import { Button } from "@/components/ui/button"
import { recipeById } from "@/core/batches"
import { LIKING, timeText } from "@/core/format"
import { activeMinutes, recipeMinutes } from "@/core/kitchen"
import { ingredientId, type Liking, type Plan, plates, type RecipeId } from "@/core/model"
import { newIngredientCount, readRecipe } from "@/core/recipe-text"
import {
  createIngredient,
  type Draft,
  type DraftIngredient,
  draftOf,
  NEW_INGREDIENT,
  NEW_RECIPE,
  saveRecipe,
  UNITS,
} from "@/core/recipes"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"
import { editor as looks } from "@/looks/editor-looks"
import { layout } from "@/looks/layout-looks"
import { recipes as readLooks } from "@/looks/recipes-looks"
import { StepCards } from "./recipe-steps"

const KINDS: readonly Option[] = [
  ["meal", "Comida"],
  ["snack", "Snack"],
]
const LIKING_VALUES: readonly Liking[] = [1, 2, 3]
const LIKINGS: readonly Option[] = LIKING_VALUES.map((n) => [String(n), LIKING[n]])
/** The unit select's value that makes a new ingredient a spice. */
const SPICE = "especia"
const UNIT_OPTIONS: readonly Option[] = [...UNITS.map((u): Option => [u, u]), [SPICE, SPICE]]
/** The select's value that turns a row into a new ingredient. */
const NEW = "+"
/** The select's value of a row whose ingredient is still new. */
const UNSAVED = ""
/** What the select shows for a new ingredient with no name yet. */
const NEW_NAME = "Nuevo ingrediente"

const isLiking = (n: number): n is Liking => n === 1 || n === 2 || n === 3

export function RecipeEditor({
  plan,
  recipe,
}: {
  readonly plan: Plan
  readonly recipe: RecipeId | null
}) {
  const existing = recipe === null ? undefined : recipeById(plan, recipe)
  const [draft, setDraft] = useState<Draft>(() => (existing ? draftOf(existing) : NEW_RECIPE))
  const [pasting, setPasting] = useState(existing === undefined)
  const [text, setText] = useState("")
  const set = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }))
  const categories = [...new Set(plan.recipes.map((r) => r.category))].toSorted()
  const leave = (): void => go({ screen: "recipes", recipe: existing ? existing.id : null })
  const save = (): void => {
    const [id, next] = saveRecipe(plan, draft, existing ? existing.id : null)
    act(() => next, existing ? "Receta guardada" : "Receta cargada")
    go({ screen: "recipes", recipe: id })
  }
  return (
    <div className={layout.page}>
      <div className={looks.head}>
        <span className={layout.muted}>{existing ? "Editar receta" : "Nueva receta"}</span>
        <span className={layout.grow} />
        <Button
          variant="outline"
          aria-pressed={pasting}
          className={layout.pressed}
          onClick={() => setPasting(!pasting)}
        >
          Pegar texto
        </Button>
        <Button variant="outline" onClick={leave}>
          Cancelar
        </Button>
        <Button onClick={save}>Guardar</Button>
      </div>
      {pasting && (
        <Paste
          plan={plan}
          text={text}
          onText={setText}
          onUse={(d) => {
            setDraft({ ...d, name: d.name || draft.name })
            setPasting(false)
          }}
        />
      )}
      <TextField
        value={draft.name}
        onValue={(name) => set({ name })}
        placeholder="Nombre de la receta"
        aria-label="Nombre de la receta"
        className={looks.name}
      />
      <div className={looks.fields}>
        <span className={layout.iconText}>
          Tipo
          <SelectField
            label="Tipo"
            value={draft.kind}
            options={KINDS}
            onValue={(v) => set({ kind: v === "snack" ? "snack" : "meal" })}
          />
        </span>
        <span className={layout.iconText}>
          Categoría
          <TextField
            value={draft.category}
            onValue={(category) => set({ category })}
            suggestions={categories}
            aria-label="Categoría"
            className={looks.category}
          />
        </span>
        <span className={layout.iconText}>
          <HeartIcon />
          Me gusta
          <SelectField
            label="Me gusta"
            value={String(draft.liking)}
            options={LIKINGS}
            onValue={(v) => {
              const n = Number(v)
              if (isLiking(n)) set({ liking: n })
            }}
          />
        </span>
      </div>
      <div className={looks.fields}>
        <span className={layout.iconText}>
          <CircleDotIcon />
          Rinde
          <NumberField
            label="Rinde"
            value={draft.plates}
            min={1}
            onValue={(n) => set({ plates: plates(n) })}
          />
          {draft.kind === "snack" ? "porciones" : "platos"}
        </span>
        <span className={layout.iconText}>
          <CalendarDaysIcon />
          Dura
          <NumberField
            label="Dura"
            value={draft.keepsDays}
            min={1}
            onValue={(keepsDays) => set({ keepsDays })}
          />
          días
        </span>
        <span className={layout.iconText}>
          <ClockIcon />
          {timeText(recipeMinutes(draft, plan.utensils), activeMinutes(draft.steps))}
        </span>
      </div>
      <h2 className={layout.section}>Ingredientes</h2>
      <Ingredients plan={plan} draft={draft} onDraft={setDraft} />
      <h2 className={layout.section}>Pasos</h2>
      <StepCards plan={plan} draft={draft} onDraft={setDraft} />
    </div>
  )
}

function Paste({
  plan,
  text,
  onText,
  onUse,
}: {
  readonly plan: Plan
  readonly text: string
  readonly onText: (s: string) => void
  readonly onUse: (d: Draft) => void
}) {
  const reading = readRecipe(text, plan)
  const fresh = newIngredientCount(reading)
  const review = reading.warnings.length - fresh
  return (
    <div className={looks.paste}>
      <b>Pegar una receta</b>
      <ul className={looks.pasteList}>
        <li>Primera línea: el nombre.</li>
        <li>
          Ingredientes: una línea cada uno, con la cantidad adelante:{" "}
          <code>2 atados de espinaca</code> o <code>- 200 g queso</code>. Una especia va sin
          cantidad: <code>- pimentón a gusto</code>. Los que no estén en el catálogo se ofrecen para
          crear.
        </li>
        <li>
          Pasos: numerados, <code>1. Picar la cebolla</code>. Si querés, agregá datos separados por
          coma o por <code>|</code>: <code>1. Hervir el agua | 10 min | solo | olla grande</code>.
          Si se adelanta: <code>1 día antes</code> (no el mismo día) o{" "}
          <code>hasta 3 meses antes</code>.
        </li>
        <li>Lo que no entienda queda marcado para que lo completes en el formulario.</li>
      </ul>
      <TextArea
        value={text}
        onValue={onText}
        spellCheck={false}
        aria-label="Receta como texto"
        placeholder={
          "Tarta de espinaca\n- 1 paquete de tapas\n- 2 atados de espinaca\n1. Hervir el agua | 2 min | olla grande"
        }
      />
      <div className={looks.pasteActs}>
        <Button onClick={() => onUse(reading.draft)}>Pasar al formulario</Button>
        {text.trim() && (
          <span className={layout.muted}>
            {reading.draft.ingredients.length} ingredientes
            {fresh > 0 && ` (${fresh} nuevos)`} y {reading.draft.steps.length} pasos reconocidos
            {review > 0 && <span className={looks.warn}>, {review} para revisar</span>}
          </span>
        )}
      </div>
      {reading.warnings.length > 0 && text.trim() && (
        <ul className={looks.pasteList}>
          {reading.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Ingredients({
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
  const setRow = (i: number, row: DraftIngredient): void => {
    const old = draft.ingredients[i]?.ingredient
    const known = new Set(
      draft.ingredients.flatMap((x, k) =>
        k === i
          ? row.ingredient === null
            ? []
            : [row.ingredient]
          : x.ingredient === null
            ? []
            : [x.ingredient],
      ),
    )
    onDraft({
      ...draft,
      ingredients: draft.ingredients.map((x, k) => (k === i ? row : x)),
      steps: draft.steps.map((s) => ({
        ...s,
        ingredients: s.ingredients
          .map((x) => (x === old && row.ingredient !== null ? row.ingredient : x))
          .filter((x) => known.has(x)),
      })),
    })
  }
  const remove = (i: number): void => {
    const gone = draft.ingredients[i]?.ingredient
    onDraft({
      ...draft,
      ingredients: draft.ingredients.filter((_, k) => k !== i),
      steps: draft.steps.map((s) => ({
        ...s,
        ingredients: s.ingredients.filter((x) => x !== gone),
      })),
    })
  }
  const add = (): void => {
    const unused = Object.keys(plan.ingredients).find(
      (id) => !draft.ingredients.some((x) => x.ingredient === id),
    )
    const row: DraftIngredient =
      unused === undefined
        ? { ingredient: null, amount: 1, proposed: NEW_INGREDIENT }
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
    <>
      {draft.ingredients.map((row, i) => {
        const ing = row.ingredient === null ? undefined : plan.ingredients[row.ingredient]
        const pick = (v: string): void => {
          if (v === UNSAVED) return
          setRow(
            i,
            v === NEW
              ? { ingredient: null, amount: row.amount, proposed: NEW_INGREDIENT }
              : { ingredient: ingredientId(v), amount: row.amount },
          )
        }
        const spice = row.ingredient === null ? row.proposed.spice : ing?.kind === "spice"
        return (
          <div key={i}>
            <div className={looks.row}>
              {spice ? (
                <span className={looks.toTaste}>a gusto</span>
              ) : (
                <>
                  <NumberField
                    label="Cantidad"
                    value={row.amount}
                    min={0}
                    decimals
                    className={looks.amount}
                    onValue={(amount) => setRow(i, { ...row, amount })}
                  />
                  <span className={layout.muted}>
                    {row.ingredient === null ? row.proposed.unit : ing?.kind === "food" && ing.unit}
                  </span>
                </>
              )}
              <span className={looks.pick}>
                <SelectField
                  label="Ingrediente"
                  value={row.ingredient === null ? UNSAVED : row.ingredient}
                  options={[
                    ...(row.ingredient === null
                      ? [[UNSAVED, row.proposed.name || NEW_NAME] as Option]
                      : []),
                    ...catalog,
                    [NEW, "Nuevo ingrediente…"],
                  ]}
                  onValue={pick}
                />
                {ing?.incomplete && (
                  <span
                    className={readLooks.incomplete}
                    title="Falta cargar su nutrición y su precio"
                  >
                    incompleto
                  </span>
                )}
              </span>
              <IconButton icon={XIcon} label="Borrar" onClick={() => remove(i)} />
            </div>
            {row.ingredient === null && (
              <div className={looks.fresh}>
                <TextField
                  value={row.proposed.name}
                  onValue={(name) => setRow(i, { ...row, proposed: { ...row.proposed, name } })}
                  placeholder="Nombre del ingrediente"
                  aria-label="Nombre del ingrediente"
                  className={looks.freshName}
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
                  <span className={layout.iconText}>
                    dura
                    <NumberField
                      label="Días que dura"
                      value={row.proposed.keepsDays}
                      min={1}
                      onValue={(keepsDays) =>
                        setRow(i, { ...row, proposed: { ...row.proposed, keepsDays } })
                      }
                    />
                    días
                  </span>
                )}
                <Button variant="outline" onClick={() => create(i)}>
                  Crear
                </Button>
                <span>La nutrición y el precio se cargan después.</span>
              </div>
            )}
          </div>
        )
      })}
      <LinkButton className={looks.more} onClick={add}>
        + Ingrediente
      </LinkButton>
    </>
  )
}
