// Recetas as a split: the list of recipes, found with the filter, beside the one open to read. On
// the phone it is one or the other.

import { Fragment, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import type { Plan, Recipe, RecipeId } from "@/core/model"
import { routeHash } from "@/core/route"
import { grouped, type RecipeFilter } from "@/core/search"
import { go } from "@/effects/location"
import { cn } from "@/lib/cn"
import { LinkButton } from "../controls"
import { Dish } from "../quantities"
import { RecipeFilterBox } from "../recipe-filter"

/** The two panes. `reading` shows the open recipe on the phone, otherwise the list. */
export function RecipesSplit({
  reading,
  list,
  children,
}: {
  readonly reading: boolean
  readonly list: ReactNode
  readonly children: ReactNode
}) {
  return (
    <div className="md:grid md:h-full md:grid-cols-[300px_1fr]">
      <div
        className={cn(
          "relative px-4 py-6 md:overflow-auto md:border-r",
          reading && "max-md:hidden",
        )}
      >
        {list}
      </div>
      <div className={cn("relative @container md:overflow-auto", !reading && "max-md:hidden")}>
        <div className="mx-4 mt-3.5 md:hidden">
          <LinkButton onClick={() => go({ screen: "recipes", recipe: null })}>‹ Recetas</LinkButton>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Nueva receta, the filter, and the recipes found by category, the open one marked. */
export function RecipeList({
  plan,
  filter,
  onFilter,
  found,
  open,
}: {
  readonly plan: Plan
  readonly filter: RecipeFilter
  readonly onFilter: (f: RecipeFilter) => void
  readonly found: readonly Recipe[]
  readonly open: RecipeId | null
}) {
  return (
    <>
      <Button className="mb-3 w-full" onClick={() => go({ screen: "recipe-edit", recipe: null })}>
        Nueva receta
      </Button>
      <RecipeFilterBox plan={plan} value={filter} onValue={onFilter} />
      {grouped(found).map(([group, rs]) => (
        <Fragment key={group}>
          <div className="mx-3 mt-5 mb-1.5 text-xs text-muted-foreground">{group}</div>
          {rs.map((r) => (
            <a
              key={r.id}
              href={routeHash({ screen: "recipes", recipe: r.id })}
              aria-current={r.id === open ? "page" : undefined}
              className={cn(
                "block rounded-lg px-3 py-2.25 hover:bg-muted",
                r.id === open && "bg-muted font-medium",
              )}
            >
              <Dish plan={plan} recipe={r.id} />
            </a>
          ))}
        </Fragment>
      ))}
      {found.length === 0 && (
        <p className="px-2.5 text-muted-foreground">
          {plan.recipes.length === 0 ? "Todavía no hay recetas" : "Ninguna receta"}
        </p>
      )}
    </>
  )
}

/** What the reading pane says with no recipe open. */
export function NoRecipe({ children }: { readonly children: ReactNode }) {
  return <p className="px-4 pt-11 text-muted-foreground md:px-13">{children}</p>
}
