// Recetas: buscarlas, leer una y pasar a editarla. En el teléfono se ve la lista o la receta.

import { useState } from "react"
import { NoRecipe, RecipeList, RecipesSplit } from "@/components/recipes/list"
import { RecipeRead } from "@/components/recipes/read"
import { recipeById } from "@/core/batches"
import type { Plan, RecipeId } from "@/core/model"
import { ANY_RECIPE, filterRecipes } from "@/core/search"

export function RecipesView({
  plan,
  recipe,
}: {
  readonly plan: Plan
  /** The recipe the route opens; on the computer the first one found opens without it. */
  readonly recipe: RecipeId | null
}) {
  const [filter, setFilter] = useState(ANY_RECIPE)
  const found = filterRecipes(plan, filter)
  const open = recipe === null ? found[0] : recipeById(plan, recipe)
  return (
    <RecipesSplit
      reading={recipe !== null}
      list={
        <RecipeList
          plan={plan}
          filter={filter}
          onFilter={setFilter}
          found={found}
          open={open ? open.id : null}
        />
      }
    >
      {open ? (
        <RecipeRead plan={plan} recipe={open} />
      ) : (
        <NoRecipe>
          {plan.recipes.length === 0
            ? "Cargá la primera con Nueva receta: se puede pegar como texto."
            : "Elegí una receta de la lista."}
        </NoRecipe>
      )}
    </RecipesSplit>
  )
}
