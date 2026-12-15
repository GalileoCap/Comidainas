// The drawer of recipes beside the week.
import type { Entry } from "@/catalogue/entry"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { RecipeDrawer } from "./drawer"

function Drawer() {
  const { plan } = useSample()
  return <RecipeDrawer plan={plan} onClose={NOTHING} />
}

export const entry: Entry = {
  tier: "special",
  name: "Cajón de recetas",
  use: "En la compu, las recetas al costado de la Semana para arrastrar a un día. DayRows es el marco de las filas de días.",
  variants: [{ name: "Abierto", about: "Con el filtro y las recetas.", tall: true, draw: Drawer }],
}
