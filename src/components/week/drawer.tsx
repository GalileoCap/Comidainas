// The drawer of recipes beside the week, to drag one onto a day. Only on the computer.
import { CircleDotIcon, XIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import type { Plan } from "@/core/model"
import { ANY_RECIPE, filterRecipes } from "@/core/search"
import { IconButton } from "../controls"
import { dragFrom } from "../drag"
import { Text } from "../layout"
import { Dish, Qty } from "../quantities"
import { RecipeFilterBox } from "../recipe-filter"

export function RecipeDrawer({
  plan,
  onClose,
}: {
  readonly plan: Plan
  readonly onClose: () => void
}) {
  const [filter, setFilter] = useState(ANY_RECIPE)
  const found = filterRecipes(plan, filter)
  return (
    <aside className="fixed top-0 right-0 bottom-0 z-10 w-80 overflow-auto border-l bg-card p-5.5 shadow-drawer max-md:hidden">
      <div className="mb-2.5 flex items-center font-semibold [&>:first-child]:flex-1">
        <span>Recetas</span>
        <IconButton icon={XIcon} label="Cerrar" onClick={onClose} />
      </div>
      <RecipeFilterBox plan={plan} value={filter} onValue={setFilter} />
      <p className="mb-1.5 text-xs text-muted-foreground">Arrastrá una receta a un día.</p>
      {found.map((r) => (
        <div
          key={r.id}
          className="flex cursor-grab items-center gap-2 rounded-md px-2 py-2.25 hover:bg-muted [&>:first-child]:flex-1"
          {...dragFrom("recipe", r.id)}
        >
          <Dish plan={plan} recipe={r.id} />
          <Qty n={r.plates} icon={CircleDotIcon} title="platos" />
        </div>
      ))}
      {found.length === 0 && <Text tone="muted">Ninguna receta</Text>}
    </aside>
  )
}

/** The days of the week, one under the other, in one frame. */
export function DayRows({ children }: { readonly children: ReactNode }) {
  return <div className="overflow-hidden rounded-xl border">{children}</div>
}
