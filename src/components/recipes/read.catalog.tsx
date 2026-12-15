// A recipe to read, over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { LENTEJAS, TARTA } from "@/catalogue/sample"
import { useSample } from "@/catalogue/use-sample"
import { recipeById } from "@/core/batches"
import type { RecipeId } from "@/core/model"
import { Text } from "../layout"
import { RecipeRead } from "./read"

function Read({ id }: { readonly id: RecipeId }) {
  const { plan } = useSample()
  const r = recipeById(plan, id)
  return r ? (
    <RecipeRead plan={plan} recipe={r} />
  ) : (
    <Text tone="muted">La muestra no tiene esa receta</Text>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Receta para leer",
  use: "La receta abierta en Recetas: su encabezado en el color de la receta con sus números, los ingredientes y utensilios, y los pasos con lo que esperan, usan y se adelanta.",
  variants: [
    {
      name: "Tarta",
      about: "Con una especia y un paso que corre solo.",
      draw: () => <Read id={TARTA} />,
    },
    {
      name: "Lentejas",
      about: "Con un paso que se hace el día antes.",
      draw: () => <Read id={LENTEJAS} />,
    },
  ],
}
