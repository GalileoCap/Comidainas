// What the week's nutrition reads from a food, as Configuración edits it: the group, the
// vegetable subgroup, the grams of one unit and the ultra-processed mark (A10).
import { GROUP_NAME, VEG_NAME } from "@/core/format"
import { FOOD_GROUPS, type Food, type FoodGroup, VEG_GROUPS, type VegGroup } from "@/core/model"
import { DEFAULT_VEG, weighsItself, withGroup } from "@/core/nutrition"
import { Chip, NumberField, type Option, SelectField } from "../controls"

/** The group list's first line: a food with no group adds nothing to the week. */
const NO_GROUP = ""

/** What the grams field shows before they are loaded: the week counts the food as missing. */
const NOT_WEIGHED = 0

const GROUPS: readonly Option[] = [
  [NO_GROUP, "Sin grupo"],
  ...FOOD_GROUPS.map((g): Option => [g, GROUP_NAME[g]]),
]
const VEGS: readonly Option[] = VEG_GROUPS.map((v) => [v, VEG_NAME[v]])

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
    <span className="inline-flex flex-wrap items-center gap-1.5 text-muted-foreground">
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
    </span>
  )
}
