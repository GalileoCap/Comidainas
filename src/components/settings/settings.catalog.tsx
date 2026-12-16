// Configuración's pieces over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { EraseAll, FileActs } from "./data"
import { GoalList } from "./goals"
import { DinersTable, IngredientList, UtensilList } from "./kitchen"

function Kitchen({ part }: { readonly part: "diners" | "utensils" | "ingredients" }) {
  const { plan } = useSample()
  if (part === "diners") return <DinersTable plan={plan} />
  if (part === "utensils") return <UtensilList plan={plan} />
  return <IngredientList plan={plan} />
}

function Goals() {
  const { plan } = useSample()
  return <GoalList plan={plan} />
}

function File() {
  const { plan, today } = useSample()
  return <FileActs plan={plan} today={today} />
}

export const entry: Entry = {
  tier: "special",
  name: "Configuración",
  use: "Lo que edita Configuración: las personas de cada comida por día, las metas de variedad, los utensilios, el catálogo de ingredientes, el plan como archivo y borrar todo (que pregunta antes).",
  variants: [
    {
      name: "Personas",
      about: "Una fila por día de la semana.",
      draw: () => <Kitchen part="diners" />,
    },
    {
      name: "Metas",
      about: "Una por categoría y otra por receta, con sus límites.",
      draw: Goals,
    },
    {
      name: "Utensilios",
      about: "Uno en uso no se puede sacar.",
      draw: () => <Kitchen part="utensils" />,
    },
    {
      name: "Ingredientes",
      about: "Con una especia.",
      draw: () => <Kitchen part="ingredients" />,
    },
    { name: "Archivo", about: "Exportar e importar.", draw: File },
    { name: "Borrar todo", about: "Tocá y aparece la confirmación.", draw: EraseAll },
  ],
}
