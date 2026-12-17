// A day of the week as its row, over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { addDays } from "@/core/days"
import { DayRow } from "./day-row"
import { DayRows } from "./drawer"
import { SnacksLine } from "./snacks-line"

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

function Snacks() {
  const { plan, today } = useSample()
  return (
    <div className="grid max-w-sm gap-2.5">
      <SnacksLine plan={plan} day={today} />
      <SnacksLine plan={plan} day={addDays(today, 1)} />
    </div>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Día de la Semana",
  use: "Una fila por día: el día con sus compras, las cocciones (decididas o propuestas, que se arrastran a otro día) las comidas, que reciben platos arrastrados, y lo de entre comidas, que se cambia para ese día. Sólo la Semana la usa.",
  variants: [
    {
      name: "Tres días",
      about: "Hoy con la tarta, mañana el budín y una cena afuera, pasado una propuesta.",
      draw: Rows,
    },
    {
      name: "Entre comidas",
      about: "La línea de lo de entre comidas de hoy y de mañana, que abre su menú.",
      draw: Snacks,
    },
  ],
}
