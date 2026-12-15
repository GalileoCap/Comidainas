// The menus of a cooking and of "+ Cocinar", open in place.
import type { Entry } from "@/catalogue/entry"
import { COOKED, PROPOSED } from "@/catalogue/sample"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { batchOf, cookingById } from "@/core/batches"
import type { CookingId } from "@/core/model"
import { Text } from "../layout"
import { AddMenu, CookingMenu } from "./menus"

function Cooking({ id }: { readonly id: CookingId }) {
  const { plan, today } = useSample()
  const c = cookingById(plan, id)
  const b = c && batchOf(plan, c)
  if (!b) return <Text tone="muted">La muestra no tiene esa cocción</Text>
  return <CookingMenu plan={plan} batch={b} today={today} onOther={NOTHING} close={NOTHING} />
}

function Add() {
  const { plan, today } = useSample()
  return <AddMenu plan={plan} day={today} close={NOTHING} />
}

export const entry: Entry = {
  tier: "special",
  name: "Menús de la Semana",
  use: "Lo que abre una cocción (cantidad, platos, aceptar u otra) y el menú de + Cocinar, que busca una receta para el día.",
  variants: [
    { name: "Una cocción", about: "La tarta, decidida.", draw: () => <Cooking id={COOKED} /> },
    {
      name: "Una propuesta",
      about: "Las lentejas, con sus razones.",
      draw: () => <Cooking id={PROPOSED} />,
    },
    { name: "+ Cocinar", about: "Las recetas de comida, por categoría.", draw: Add },
  ],
}
