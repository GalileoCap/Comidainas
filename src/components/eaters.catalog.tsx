// Who has a meal: each of the two, and the guests.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import type { Eaters } from "@/core/model"
import { EatersFields } from "./eaters"

function Lunch() {
  const { plan } = useSample()
  const [eaters, setEaters] = useState<Eaters>({ owner: "home", partner: "vianda", guests: 0 })
  return (
    <div className="max-w-xs">
      <EatersFields plan={plan} eaters={eaters} onEaters={setEaters} label="almuerzo" />
    </div>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Quién come",
  use: "En el menú de una comida y en las comidas de cada día de Configuración: cómo come cada uno de los dos (en casa, vianda, afuera o no come) y cuántos invitados hay.",
  variants: [
    { name: "Almuerzo con vianda", about: "Ella se lleva un plato al trabajo.", draw: Lunch },
  ],
}
