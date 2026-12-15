// Configuración: el tema, las personas de cada comida por día, los días sin compras, los utensilios,
// los ingredientes, y el plan como archivo.
import { DownloadIcon, UploadIcon, XIcon } from "lucide-react"
import { useState } from "react"
import {
  Chip,
  CommitField,
  FilePicker,
  IconButton,
  NumberField,
  type Option,
  SelectField,
  TextField,
} from "@/components/controls"
import { Button } from "@/components/ui/button"
import type { Day, Weekday } from "@/core/days"
import { MEAL_NAME, plural, WEEKDAY_LONG, WEEKDAY_SHORT } from "@/core/format"
import {
  emptyPlan,
  type Ingredient,
  type IngredientId,
  ingredientId,
  MEALS,
  type Plan,
} from "@/core/model"
import { NEW_INGREDIENT, UNITS } from "@/core/recipes"
import {
  removeIngredient,
  removeUtensil,
  renameIngredient,
  setIngredient,
  setUsualDiners,
  setUtensil,
  toggleNoShop,
} from "@/core/settings"
import { downloadPlan, type ImportProblem, readPlanFile } from "@/effects/file"
import { act, notify, replace } from "@/effects/store"
import { setTheme, type Theme, useTheme } from "@/effects/theme"
import { layout } from "@/looks/layout-looks"
import { recipes as readLooks } from "@/looks/recipes-looks"
import { settings as looks } from "@/looks/settings-looks"

/** The week as the Semana shows it, Monday first. */
const WEEK: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0]

const THEMES: readonly (readonly [Theme, string])[] = [
  ["light", "Día"],
  ["dark", "Noche"],
  ["system", "Como el sistema"],
]

const KINDS: readonly Option[] = [
  ["food", "Se compra"],
  ["spice", "Especia"],
]

/** What went wrong with a file, and where in it. */
const problemText = (p: ImportProblem): string => {
  switch (p.kind) {
    case "unreadable":
      return "No se pudo leer el archivo"
    case "not-json":
      return "El archivo no es JSON"
    case "not-an-object":
      return "El archivo no es un plan de Comidainas"
    case "unknown-version":
      return `El archivo es de una versión que no conozco (${p.version})`
    case "invalid":
      return `El archivo tiene un dato que no sirve en ${p.at}`
  }
}

async function importFile(f: File): Promise<void> {
  const read = await readPlanFile(f)
  if (read.ok) replace(read.value, `Importado ${f.name}`)
  else notify(problemText(read.error))
}

export function SettingsView({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const theme = useTheme()
  return (
    <div className={layout.page}>
      <h1 className={layout.title}>Configuración</h1>
      <h2 className={layout.section}>Tema</h2>
      <div className={looks.chips}>
        {THEMES.map(([t, text]) => (
          <Chip key={t} on={theme === t} onClick={() => setTheme(t)}>
            {text}
          </Chip>
        ))}
      </div>
      <h2 className={layout.section}>Personas por comida</h2>
      <p className={looks.text}>
        Las de cada día de la semana, salvo que cambies una comida en Hoy o en la Semana.
      </p>
      <div className={looks.diners}>
        <span />
        {MEALS.map((m) => (
          <span key={m} className={layout.muted}>
            {MEAL_NAME[m]}
          </span>
        ))}
        {WEEK.map((w) => (
          <DinersRow key={w} plan={plan} day={w} />
        ))}
      </div>
      <h2 className={layout.section}>Días que no voy a comprar</h2>
      <div className={looks.chips}>
        {WEEK.map((w) => (
          <Chip
            key={w}
            on={plan.noShopWeekdays.includes(w)}
            onClick={() => act((p) => toggleNoShop(p, w))}
          >
            {WEEKDAY_SHORT[w]}
          </Chip>
        ))}
      </div>
      <Utensils plan={plan} />
      <Ingredients plan={plan} />
      <DataBlock plan={plan} today={today} />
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

function Utensils({ plan }: { readonly plan: Plan }) {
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
    <>
      <h2 className={layout.section}>Utensilios</h2>
      <p className={looks.text}>
        Los que hay en la cocina y cuántos. Ordenan los pasos: dos pasos con la misma olla no van a
        la vez.
      </p>
      <div className={looks.utensils}>
        {Object.entries(plan.utensils)
          .toSorted(([a], [b]) => a.localeCompare(b, "es"))
          .map(([u, n]) => (
            <div key={u} className={looks.row}>
              <span className={layout.grow}>{u}</span>
              <NumberField
                label={`Cuántos: ${u}`}
                value={n}
                min={1}
                onValue={(count) => act((p) => setUtensil(p, u, count) ?? p)}
              />
              <IconButton icon={XIcon} label={`Sacar ${u}`} onClick={() => remove(u)} />
            </div>
          ))}
        <form
          className={looks.row}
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
            className={layout.grow}
          />
          <Button type="submit" variant="outline">
            Agregar
          </Button>
        </form>
      </div>
    </>
  )
}

function Ingredients({ plan }: { readonly plan: Plan }) {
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
  return (
    <>
      <h2 className={layout.section}>Ingredientes</h2>
      <p className={looks.text}>
        Una especia no tiene cantidad ni vencimiento, y no entra en las compras. Lo que se compra
        dura los días que dice desde que se compra.
      </p>
      {entries.length === 0 && <p className={looks.text}>Se agregan al cargar recetas.</p>}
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
    </>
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
  return (
    <div className={looks.ingredient}>
      <span className={looks.ingredientName}>
        <CommitField
          value={ing.name}
          onCommit={onRename}
          aria-label={`Nombre de ${ing.name}`}
          className={looks.nameField}
        />
        {ing.incomplete && (
          <span className={readLooks.incomplete} title="Falta cargar su nutrición y su precio">
            incompleto
          </span>
        )}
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
        <span className={looks.food}>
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
        <span className={looks.food}>a gusto</span>
      )}
      <IconButton
        icon={XIcon}
        label={`Sacar ${ing.name}`}
        className={looks.remove}
        onClick={onRemove}
      />
    </div>
  )
}

function DataBlock({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [erasing, setErasing] = useState(false)
  return (
    <>
      <h2 className={layout.section}>Archivo</h2>
      <p className={looks.text}>
        Todo se guarda en este navegador: hay {plural(plan.recipes.length, "receta", "recetas")},{" "}
        {plural(Object.keys(plan.ingredients).length, "ingrediente", "ingredientes")} y{" "}
        {plural(plan.cookings.length, "cocción", "cocciones")}. Exportá un archivo para tener una
        copia o pasarlo a otro dispositivo, e importalo ahí: reemplaza lo que haya, y se puede
        deshacer.
      </p>
      <div className={looks.acts}>
        <Button variant="outline" onClick={() => downloadPlan(plan, today)}>
          <DownloadIcon />
          Exportar
        </Button>
        <FilePicker accept="application/json,.json" onFile={(f) => void importFile(f)}>
          <UploadIcon />
          Importar
        </FilePicker>
      </div>
      <h2 className={layout.section}>Empezar de cero</h2>
      <p className={looks.text}>
        Borra las recetas, los ingredientes, las cocciones y las compras. El tema queda.
      </p>
      {erasing ? (
        <div className={looks.confirm}>
          <span className={layout.grow}>¿Borrar todo? Se puede deshacer hasta cerrar la app.</span>
          <Button variant="outline" onClick={() => setErasing(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              replace(emptyPlan(), "Datos borrados")
              setErasing(false)
            }}
          >
            Borrar todo
          </Button>
        </div>
      ) : (
        <Button variant="destructive" onClick={() => setErasing(true)}>
          Borrar todo
        </Button>
      )}
    </>
  )
}
