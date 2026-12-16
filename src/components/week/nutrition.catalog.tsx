// The week's nutrition over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { weekOf, weekStart } from "@/core/days"
import { NutritionSection } from "./nutrition"

function Week() {
  const { plan, today } = useSample()
  return <NutritionSection plan={plan} week={weekOf(weekStart(today))} today={today} />
}

export const entry: Entry = {
  tier: "special",
  name: "Nutrición de la semana",
  use: "Debajo de los días de la Semana: las dos personas lado a lado, cada métrica como una barra, primero lo que falta o sobra con las recetas que lo corrigen.",
  variants: [
    {
      name: "Semana de muestra",
      about: "Con una comida afuera, un pedido y unas tapas sin gramos por paquete.",
      draw: Week,
    },
  ],
}
