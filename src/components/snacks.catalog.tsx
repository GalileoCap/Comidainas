// What a person eats between meals: ingredients and portions of snack recipes.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { setDaySnacks, snacksOn, withHowMuch } from "@/core/snacks"
import { act } from "@/effects/store"
import { AddSnack, SnackAmount, SnacksFields } from "./snacks"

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

function Pieces() {
  const { plan, today } = useSample()
  const first = snacksOn(plan, today, "owner")[0]
  return (
    <div className="flex max-w-md flex-col gap-2">
      {first && (
        <SnackAmount
          plan={plan}
          snack={first}
          label="Vos, hoy"
          onAmount={(n) => act((p) => setDaySnacks(p, today, "owner", [withHowMuch(first, n)]))}
        />
      )}
      <AddSnack plan={plan} taken={[]} label="Vos" add={(p) => p} />
    </div>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Entre comidas",
  use: "En el menú de entre comidas de un día de la Semana: lo que una persona come fuera del almuerzo y la cena ese día, con su cantidad, y un buscador para agregar un ingrediente, una receta de snack o un ingrediente nuevo. Configuración usa sus piezas para lo habitual.",
  variants: [
    { name: "Un día", about: "Lo de hoy de la muestra y el buscador para agregar.", draw: Day },
    {
      name: "Piezas",
      about: "La cantidad de una cosa y el buscador, que lo habitual de Configuración usa sueltos.",
      draw: Pieces,
    },
  ],
}
