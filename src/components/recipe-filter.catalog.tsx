// Finding a recipe.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { ANY_RECIPE, filterRecipes } from "@/core/search"
import { Text } from "./layout"
import { RecipeFilterBox } from "./recipe-filter"

function Filter() {
  const { plan } = useSample()
  const [filter, setFilter] = useState(ANY_RECIPE)
  return (
    <>
      <RecipeFilterBox plan={plan} value={filter} onValue={setFilter} />
      <Text tone="muted">
        {filterRecipes(plan, filter)
          .map((r) => r.name)
          .join(", ")}
      </Text>
    </>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Filtro de recetas",
  use: "Buscar por nombre, categoría o ingrediente, por tipo, y con más filtros por tiempo, rinde e ingrediente. Lo usan Recetas, el cajón y + Cocinar.",
  variants: [{ name: "Sobre la muestra", about: "Debajo, lo que encuentra.", draw: Filter }],
}
