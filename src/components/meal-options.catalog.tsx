// The options of a meal, open in place.
import type { Entry } from "@/catalogue/entry"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { addDays } from "@/core/days"
import { recipeId } from "@/core/model"
import { MealOptions, Ordered } from "./meal-options"

function Options({ ahead }: { readonly ahead: number }) {
  const { plan, today } = useSample()
  return <MealOptions plan={plan} day={addDays(today, ahead)} meal="dinner" close={NOTHING} />
}

function OrderedDish() {
  const { plan } = useSample()
  return <Ordered plan={plan} recipe={recipeId("tequenos")} />
}

export const entry: Entry = {
  tier: "special",
  name: "Opciones de una comida",
  use: "Qué tanda come o qué se pide, cuántas personas, en casa o afuera. Lo abren las comidas de Hoy y de la Semana.",
  variants: [
    { name: "En casa", about: "La cena de hoy.", draw: () => <Options ahead={0} /> },
    { name: "Afuera", about: "La cena de mañana.", draw: () => <Options ahead={1} /> },
    { name: "Pedido", about: "La cena de pasado mañana.", draw: () => <Options ahead={2} /> },
    { name: "Plato pedido", about: "Como lo muestran Hoy y la Semana.", draw: OrderedDish },
  ],
}
