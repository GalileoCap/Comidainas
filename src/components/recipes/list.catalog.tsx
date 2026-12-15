// Recetas as a split: the list beside the recipe open.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { TARTA } from "@/catalogue/sample"
import { useSample } from "@/catalogue/use-sample"
import { ANY_RECIPE, filterRecipes } from "@/core/search"
import { NoRecipe, RecipeList, RecipesSplit } from "./list"

function Split() {
  const { plan } = useSample()
  const [filter, setFilter] = useState(ANY_RECIPE)
  return (
    <RecipesSplit
      reading={false}
      list={
        <RecipeList
          plan={plan}
          filter={filter}
          onFilter={setFilter}
          found={filterRecipes(plan, filter)}
          open={TARTA}
        />
      }
    >
      <NoRecipe>Acá va la receta abierta.</NoRecipe>
    </RecipesSplit>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Lista de recetas",
  use: "Recetas en dos paneles: la lista (Nueva receta, el filtro, las recetas por categoría) al lado de la abierta. En el teléfono se ve uno u otro.",
  variants: [
    {
      name: "Con la tarta abierta",
      about: "Buscá o filtrá: la lista cambia.",
      tall: true,
      draw: Split,
    },
  ],
}
