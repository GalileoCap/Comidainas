// What the week's nutrition reads from a food, as Configuración edits it: its row of the
// composition table, the group, the vegetable subgroup, the grams of one unit and the
// ultra-processed mark (A10, A30).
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
import { DEFAULT_VEG, weighsItself, withGroup } from "@/core/nutrition"
import { Combobox } from "../combobox"
import { Chip, NumberField, type Option, SelectField } from "../controls"
import { Text } from "../layout"

/** The group list's first line: a food with no group adds nothing to the week. */
const NO_GROUP = ""

/** What the grams field shows before they are loaded: the week counts the food as missing. */
const NOT_WEIGHED = 0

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

/** What 100 g bring, as the row says it. */
const perText = (p: Per100g): string =>
  `100 g: ${p.kcal} kcal, ${amount(p.protein)} g de proteína, ${amount(p.fiber)} g de fibra, ${p.sodium} mg de sodio`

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
  const chosen = n?.fdc === undefined ? undefined : tableRow(n.fdc)
  // The table's piece, offered while the grams of a unit are not already its grams.
  const piece =
    chosen?.piece && !weighsItself(food.unit) && n?.gramsPerUnit !== chosen.piece.grams
      ? chosen.piece
      : undefined
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-muted-foreground">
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
      {n && !weighsItself(food.unit) && (
        <>
          1 {food.unit} pesa
          <NumberField
            label={`Gramos de 1 ${food.unit} de ${food.name}`}
            value={n.gramsPerUnit ?? NOT_WEIGHED}
            min={1}
            onValue={(gramsPerUnit) => onFood({ ...food, nutrition: { ...n, gramsPerUnit } })}
          />
          g
        </>
      )}
      {n && (
        <Chip
          on={n.ultra === true}
          onClick={() => {
            const { ultra, ...rest } = n
            onFood({ ...food, nutrition: ultra ? rest : { ...rest, ultra: true } })
          }}
        >
          Ultraprocesado
        </Chip>
      )}
      {piece && (
        <>
          <Text tone="faint" small>
            En la tabla, {piece.name} pesa {piece.grams} g
          </Text>
          <Chip
            on={false}
            onClick={() => n && onFood({ ...food, nutrition: { ...n, gramsPerUnit: piece.grams } })}
          >
            Usar {piece.grams} g
          </Chip>
        </>
      )}
      {n?.per100g && (
        <Text tone="faint" small>
          {perText(n.per100g)}
        </Text>
      )}
    </span>
  )
}
