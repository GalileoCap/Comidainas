// The composition table (A30): the foods of USDA FoodData Central that Configuración offers, with
// their nutrients per 100 g. `scripts/fdc/table.py` writes the file from `scripts/fdc/foods.tsv`.
import table from "../../generated/fdc-foods.json"
import {
  FOOD_GROUPS,
  FOOD_STATES,
  type Food,
  type FoodGroup,
  type FoodState,
  type Nutrition,
  type Per100g,
  VEG_GROUPS,
  type VegGroup,
} from "./model"

/** A row of the table: a food in one state. */
export type TableFood = {
  /** Its id in FoodData Central. */
  readonly id: number
  readonly name: string
  /** Absent for a food bought and eaten as it is, such as oil or cheese. */
  readonly state?: FoodState
  readonly group: FoodGroup
  readonly veg?: VegGroup
  readonly ultra?: true
  readonly per100g: Per100g
  /** A piece of it as FDC weighs it, such as a medium potato, to offer as the grams of a unit. */
  readonly piece?: Piece
  /** The table its fiber comes from when FDC has none, with the credit its license asks for. */
  readonly fiberFrom?: string
}

export type Piece = { readonly name: string; readonly grams: number }

/** Where the numbers come from, as the license asks to cite it. */
export const TABLE_SOURCE: string = table.source

type Raw = (typeof table.foods)[number]

const pick = <T extends string>(options: readonly T[], v: unknown): T | undefined =>
  options.find((o) => o === v)

/** A row as the generator wrote it, or null when it has a state or group the app does not know. */
function decode(r: Raw): TableFood | null {
  const group = pick(FOOD_GROUPS, r.group)
  const state = "state" in r ? pick(FOOD_STATES, r.state) : undefined
  const veg = "veg" in r ? pick(VEG_GROUPS, r.veg) : undefined
  if (group === undefined || ("state" in r && state === undefined)) return null
  if ("veg" in r && veg === undefined) return null
  return {
    id: r.id,
    name: r.name,
    ...(state === undefined ? {} : { state }),
    group,
    ...(veg === undefined ? {} : { veg }),
    ...("ultra" in r && r.ultra ? { ultra: true as const } : {}),
    per100g: { kcal: r.kcal, protein: r.protein, fiber: r.fiber, sodium: r.sodium },
    ...("piece" in r && "pieceGrams" in r ? { piece: { name: r.piece, grams: r.pieceGrams } } : {}),
    ...("fiberFrom" in r ? { fiberFrom: r.fiberFrom } : {}),
  }
}

/** Every row of the table. A row that does not decode is left out, and a test holds that none is. */
export const TABLE: readonly TableFood[] = table.foods.flatMap((r) => {
  const f = decode(r)
  return f ? [f] : []
})

/** How many rows the generator wrote, for the test that every one decodes. */
export const TABLE_ROWS: number = table.foods.length

export const tableRow = (id: number): TableFood | undefined => TABLE.find((f) => f.id === id)

/**
 * A food with a row of the table: its nutrients, its state and the row's id. The group and the
 * vegetable subgroup become the row's. An ultra-processed mark stays, and the row can also bring
 * one.
 */
export function withRow(food: Food, row: TableFood): Food {
  const old = food.nutrition
  const n: Nutrition = {
    group: row.group,
    ...(row.veg === undefined ? {} : { veg: row.veg }),
    ...(old?.ultra || row.ultra ? { ultra: true as const } : {}),
    fdc: row.id,
    ...(row.state === undefined ? {} : { state: row.state }),
    per100g: row.per100g,
  }
  return { ...food, nutrition: n }
}

/** A food without its row: the group and the rest the owner loaded stay. */
export function withoutRow(food: Food): Food {
  if (!food.nutrition) return food
  const { fdc: _fdc, state: _state, per100g: _per, ...rest } = food.nutrition
  return { ...food, nutrition: rest }
}
