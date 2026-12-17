// What a person eats between meals: ingredients and portions of snack recipes.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { setDaySnacks, snacksOn } from "@/core/snacks"
import { SnacksFields } from "./snacks"

function Day() {
  const { plan, today } = useSample()
  return (
    <div className="max-w-md">
      <SnacksFields
        plan={plan}
        snacks={snacksOn(plan, today, "owner")}
        edit={(p, s) => setDaySnacks(p, today, "owner", s)}
        label="Vos, hoy"
      />
    </div>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Entre comidas",
  use: "En Hoy y en Configuración: lo que una persona come fuera del almuerzo y la cena un día, con su cantidad, y un buscador para agregar un ingrediente, una receta de snack o un ingrediente nuevo.",
  variants: [
    { name: "Un día", about: "Lo de hoy de la muestra y el buscador para agregar.", draw: Day },
  ],
}
