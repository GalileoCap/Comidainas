// A food's units as Configuración edits them (A42): the one it counts in, what one weighs, the
// others a recipe can write, and the one it is bought in.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { tableRow } from "@/core/composition"
import { amount } from "@/core/format"
import type { Food, IngredientId, Plan } from "@/core/model"
import { UNITS } from "@/core/recipes"
import { setOwnUnit, setUnits } from "@/core/unit-edits"
import { converts, otherUnits, weighsItself } from "@/core/units"
import { act, notify } from "@/effects/store"
import { Chip, NumberField, type Option, RemovablePill, SelectField, TextField } from "../controls"
import { FormLine } from "../layout"

/** What the grams field shows before they are loaded. */
const NOT_WEIGHED = 0

/** The "Se compra" value of a food bought loose, in any amount of its unit. */
const LOOSE = ""

/** A refusal's message: the recipes, or the snacks, that write the unit. */
const usedBy = (uses: readonly string[]): string =>
  `Lo usa${uses.length > 1 ? "n" : ""}: ${uses.join(", ")}`

export function UnitFields({
  plan,
  id,
  food,
}: {
  readonly plan: Plan
  readonly id: IngredientId
  readonly food: Food
}) {
  const [name, setName] = useState("")
  const [grams, setGrams] = useState(NOT_WEIGHED)
  const apply = (next: Food): void => {
    const r = setUnits(plan, id, next)
    if (r.ok) act(() => r.value)
    else notify(usedBy(r.error))
  }
  const own: readonly Option[] = [
    ...new Set([...UNITS, food.unit, ...otherUnits(food).map((u) => u.name)]),
  ].map((u) => [u, u])
  const others = otherUnits(food)
  const buy: readonly Option[] = [
    [LOOSE, "suelto"],
    ...others
      .filter((u) => converts(food, u.name))
      .map((u): Option => [u.name, `por ${u.name}, ${amount(u.grams)} g`]),
  ]
  const piece = food.nutrition?.fdc === undefined ? undefined : tableRow(food.nutrition.fdc)?.piece
  const add = (): void => {
    const n = name.trim()
    if (!n || grams <= 0 || n === food.unit || weighsItself(n)) return
    apply({ ...food, units: [...others.filter((u) => u.name !== n), { name: n, grams }] })
    setName("")
    setGrams(NOT_WEIGHED)
  }
  return (
    <>
      <FormLine label="Unidad">
        <SelectField
          label={`Unidad de ${food.name}`}
          value={food.unit}
          options={own}
          onValue={(unit) => {
            const r = setOwnUnit(plan, id, unit)
            if (r.ok) act(() => r.value)
            else notify(`${usedBy(r.error)}. Cargá cuánto pesa cada unidad para cambiarla.`)
          }}
        />
      </FormLine>
      {!weighsItself(food.unit) && (
        <FormLine label={`1 ${food.unit} pesa`}>
          <NumberField
            label={`Gramos de 1 ${food.unit} de ${food.name}`}
            value={food.grams ?? NOT_WEIGHED}
            min={0}
            onValue={(g) => {
              const { grams: _old, ...rest } = food
              apply(g > 0 ? { ...food, grams: g } : rest)
            }}
          />
          g
          {piece && food.grams !== piece.grams && (
            <Chip on={false} onClick={() => apply({ ...food, grams: piece.grams })}>
              Usar {piece.grams} g, {piece.name} en la tabla
            </Chip>
          )}
        </FormLine>
      )}
      <FormLine label="Otras">
        {others.map((u) => (
          <RemovablePill
            key={u.name}
            label={`Sacar ${u.name}`}
            onRemove={() => {
              const rest = others.filter((x) => x.name !== u.name)
              const { units: _old, ...bare } = food
              apply(rest.length > 0 ? { ...food, units: rest } : bare)
            }}
          >
            {u.name}, {amount(u.grams)} g
          </RemovablePill>
        ))}
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <TextField
            value={name}
            onValue={setName}
            placeholder="atado"
            aria-label={`Otra unidad de ${food.name}`}
            className="w-24"
          />
          <NumberField
            label={`Gramos de la otra unidad de ${food.name}`}
            value={grams}
            min={0}
            onValue={setGrams}
          />
          g
          <Button type="submit" variant="outline">
            Agregar
          </Button>
        </form>
      </FormLine>
      {others.length > 0 && (
        <FormLine label="Se compra">
          <SelectField
            label={`Cómo se compra ${food.name}`}
            value={food.buyIn ?? LOOSE}
            options={buy}
            onValue={(v) => {
              const { buyIn: _old, ...loose } = food
              apply(v === LOOSE ? loose : { ...food, buyIn: v })
            }}
          />
        </FormLine>
      )}
    </>
  )
}
