// What a person eats between meals on a day (A38): ingredients in their unit and portions of snack
// recipes. Configuración edits the usual of each weekday with it, and Hoy the day's own.
import { XIcon } from "lucide-react"
import { ingredientId, type Plan, recipeId, type Snack } from "@/core/model"
import { weighsItself } from "@/core/nutrition"
import { createIngredient, NEW_INGREDIENT } from "@/core/recipes"
import { howMuch, sameSnack, withHowMuch } from "@/core/snacks"
import { act } from "@/effects/store"
import { Combobox } from "./combobox"
import { IconButton, NumberField, type Option } from "./controls"
import { Row, Stack, Text } from "./layout"
import { Stepper } from "./quantities"

/** What the add field shows: no snack chosen. */
const NONE = ""

/** The grams a weighed ingredient starts with when added. */
const FIRST_GRAMS = 100

/** A snack counted in whole units or portions starts with one. */
const FIRST_UNITS = 1

/** The least of a snack kept: less is taken out with its button. */
const LEAST = 1

const ingredientValue = (id: string): string => `i:${id}`
const recipeValue = (id: string): string => `r:${id}`

/** A snack's name and its unit, as the list shows them. */
function named(plan: Plan, s: Snack): { readonly name: string; readonly unit: string } | null {
  if ("ingredient" in s) {
    const ing = plan.ingredients[s.ingredient]
    return ing?.kind === "food" ? { name: ing.name, unit: ing.unit } : null
  }
  const r = plan.recipes.find((x) => x.id === s.recipe)
  return r ? { name: r.name, unit: "porción" } : null
}

/** Whether a snack's amount goes by grams or millilitres instead of whole units. */
function weighed(plan: Plan, s: Snack): boolean {
  if (!("ingredient" in s)) return false
  const ing = plan.ingredients[s.ingredient]
  return ing?.kind === "food" && weighsItself(ing.unit)
}

/** The snack an add-field value names, with its first amount. */
function snackOf(plan: Plan, v: string): Snack | null {
  const id = v.slice(PREFIX)
  if (v.startsWith("r:")) {
    const r = plan.recipes.find((x) => x.id === recipeId(id))
    return r ? { recipe: r.id, portions: FIRST_UNITS } : null
  }
  const ingredient = ingredientId(id)
  const ing = plan.ingredients[ingredient]
  if (ing?.kind !== "food") return null
  return { ingredient, amount: weighsItself(ing.unit) ? FIRST_GRAMS : FIRST_UNITS }
}

/** The length of the kind before an add-field value's id, "i:" or "r:". */
const PREFIX = 2

export function SnacksFields({
  plan,
  snacks,
  edit,
  label,
}: {
  readonly plan: Plan
  readonly snacks: readonly Snack[]
  /** The plan with these snacks changed: Configuración changes the usual, Hoy the day's own. */
  readonly edit: (plan: Plan, snacks: readonly Snack[]) => Plan
  /** Whose day it is, which each field's label names. */
  readonly label: string
}) {
  const options: readonly Option[] = [
    ...plan.recipes
      .filter((r) => r.kind === "snack" && !snacks.some((s) => "recipe" in s && s.recipe === r.id))
      .map((r): Option => [recipeValue(r.id), `${r.name} (receta)`]),
    ...Object.entries(plan.ingredients)
      .filter(
        ([id, ing]) =>
          ing.kind === "food" && !snacks.some((s) => "ingredient" in s && s.ingredient === id),
      )
      .map(([id, ing]): Option => [ingredientValue(id), ing.name])
      .toSorted((a, b) => a[1].localeCompare(b[1])),
  ]
  const onSnacks = (next: readonly Snack[]): void => act((p) => edit(p, next))
  // A new ingredient goes to the catalog incomplete, for Configuración to give it its group.
  const create = (name: string): void =>
    act((p) => {
      const made = createIngredient(p, { ...NEW_INGREDIENT, name })
      return made ? edit(made[1], [...snacks, { ingredient: made[0], amount: FIRST_UNITS }]) : p
    })
  const set = (s: Snack, n: number): void =>
    onSnacks(snacks.map((x) => (sameSnack(x, s) ? withHowMuch(x, n) : x)))
  return (
    <Stack gap="xs">
      {snacks.map((s) => {
        const n = named(plan, s)
        if (!n) return null
        const what = `${n.name}, ${label}`
        return (
          <Row
            key={"ingredient" in s ? ingredientValue(s.ingredient) : recipeValue(s.recipe)}
            gap="sm"
          >
            {weighed(plan, s) ? (
              <NumberField
                value={howMuch(s)}
                min={LEAST}
                label={`Cantidad de ${what}`}
                onValue={(v) => set(s, v)}
              />
            ) : (
              <Stepper value={howMuch(s)} min={LEAST} label={what} onValue={(v) => set(s, v)} />
            )}
            <Text tone="muted">{n.unit}</Text>
            <Text>{n.name}</Text>
            <IconButton
              icon={XIcon}
              label={`Sacar ${what}`}
              onClick={() => onSnacks(snacks.filter((x) => !sameSnack(x, s)))}
            />
          </Row>
        )
      })}
      <Combobox
        value={NONE}
        options={options}
        placeholder="Agregar…"
        label={`Agregar entre comidas, ${label}`}
        create={{ text: (typed) => `Nuevo ingrediente: ${typed}`, onCreate: create }}
        onValue={(v) => {
          const s = snackOf(plan, v)
          if (s) onSnacks([...snacks, s])
        }}
        className="w-56"
      />
    </Stack>
  )
}
