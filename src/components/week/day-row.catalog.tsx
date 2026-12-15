// A day of the week as its row, over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { addDays } from "@/core/days"
import { DayRow } from "./day-row"
import { DayRows } from "./drawer"

function Rows() {
  const { plan, today } = useSample()
  return (
    <DayRows>
      {[0, 1, 2].map((n) => (
        <DayRow
          key={n}
          plan={plan}
          day={addDays(today, n)}
          today={today}
          onCook={NOTHING}
          onOther={NOTHING}
        />
      ))}
    </DayRows>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Día de la Semana",
  use: "Una fila por día: el día con sus compras, las cocciones (decididas o propuestas, que se arrastran a otro día) y las comidas, que reciben platos arrastrados. Sólo la Semana la usa.",
  variants: [
    {
      name: "Tres días",
      about: "Hoy con la tarta, mañana el budín y una cena afuera, pasado una propuesta.",
      draw: Rows,
    },
  ],
}
