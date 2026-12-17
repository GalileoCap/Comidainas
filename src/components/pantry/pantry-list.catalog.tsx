// What is in the kitchen, counted.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { PantryList } from "./pantry-list"

function Sample() {
  const { plan, today } = useSample()
  return <PantryList plan={plan} today={today} />
}

export const entry: Entry = {
  tier: "special",
  name: "Despensa",
  use: "Lo que hay de cada ingrediente contado, hasta cuándo dura, y el campo para contarlo de vuelta (A43).",
  variants: [
    {
      name: "Huevos contados y bananas tildadas",
      about: "La muestra contó huevos ayer y tildó bananas hace dos días.",
      draw: Sample,
    },
  ],
}
