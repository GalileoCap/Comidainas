// What the week's nutrition reads from a food, as Configuración edits it: its row of the
// composition table, the group and the vegetable subgroup (A10, A30). The
// ultra-processed mark stays in the data, though no metric reads it (A36).
import { TABLE, type TableFood, tableRow, withoutRow, withRow } from "@/core/composition"
import { amount, GROUP_NAME, STATE_NAME, VEG_NAME } from "@/core/format"
import {
  FOOD_GROUPS,
  type Food,
  type FoodGroup,
  type Per100g,
  VEG_GROUPS,
  type VegGroup,
} from "@/core/model"
import { DEFAULT_VEG, withGroup } from "@/core/nutrition"
import { Combobox } from "../combobox"
import { type Option, SelectField } from "../controls"
import { FormLine, Text } from "../layout"

/** The group list's first line: a food with no group adds nothing to the week. */
const NO_GROUP = ""

const GROUPS: readonly Option[] = [
  [NO_GROUP, "Sin grupo"],
  ...FOOD_GROUPS.map((g): Option => [g, GROUP_NAME[g]]),
]
const VEGS: readonly Option[] = VEG_GROUPS.map((v) => [v, VEG_NAME[v]])

/** The table's first line: a food with no row adds nothing to fiber, protein, kcal or sodium. */
const NO_ROW = ""

const rowName = (r: TableFood): string =>
  r.state === undefined ? r.name : `${r.name}, ${STATE_NAME[r.state]}`

const ROWS: readonly Option[] = [
  [NO_ROW, "Sin fila de la tabla"],
  ...TABLE.map((r): Option => [String(r.id), rowName(r)]),
]

/** What 100 g bring, as the row says it, with the table its fiber comes from when FDC has none. */
const perText = (p: Per100g, fiberFrom: string | undefined): string =>
  `100 g: ${p.kcal} kcal, ${amount(p.protein)} g de proteína, ${amount(p.fiber)} g de fibra${fiberFrom === undefined ? "" : ` (${fiberFrom})`}, ${p.sodium} mg de sodio`

const isGroup = (v: string): v is FoodGroup => FOOD_GROUPS.some((g) => g === v)
const isVeg = (v: string): v is VegGroup => VEG_GROUPS.some((g) => g === v)

export function NutritionFields({
  food,
  onFood,
}: {
  readonly food: Food
  readonly onFood: (f: Food) => void
}) {
  const n = food.nutrition
  return (
    <>
      <FormLine label="Tabla">
        <Combobox
          value={n?.fdc === undefined ? NO_ROW : String(n.fdc)}
          options={ROWS}
          onValue={(v) => {
            const row = v === NO_ROW ? undefined : tableRow(Number(v))
            onFood(row ? withRow(food, row) : withoutRow(food))
          }}
          placeholder="Buscar en la tabla…"
          label={`Fila de la tabla de ${food.name}`}
          className="w-64"
        />
        {n?.per100g && (
          <Text tone="faint" small>
            {perText(n.per100g, n.fdc === undefined ? undefined : tableRow(n.fdc)?.fiberFrom)}
          </Text>
        )}
      </FormLine>
      <FormLine label="Grupo">
        <SelectField
          label={`Grupo de ${food.name}`}
          value={n ? n.group : NO_GROUP}
          options={GROUPS}
          onValue={(v) => onFood(withGroup(food, isGroup(v) ? v : null))}
        />
        {n?.group === "veg" && (
          <SelectField
            label={`Color de ${food.name}`}
            value={n.veg ?? DEFAULT_VEG}
            options={VEGS}
            onValue={(v) => {
              if (isVeg(v)) onFood({ ...food, nutrition: { ...n, veg: v } })
            }}
          />
        )}
      </FormLine>
    </>
  )
}
