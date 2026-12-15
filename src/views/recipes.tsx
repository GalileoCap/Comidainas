// Recetas: buscarlas, leer una y pasar a editarla. En el teléfono se ve la lista o la receta.

import { CalendarDaysIcon, CircleDotIcon, ClockIcon, HeartIcon } from "lucide-react"
import { Fragment, useState } from "react"
import { LinkButton } from "@/components/controls"
import { Dish } from "@/components/quantities"
import { RecipeFilterBox } from "@/components/recipe-filter"
import { Button } from "@/components/ui/button"
import { recipeById } from "@/core/batches"
import { amount, hm, LIKING } from "@/core/format"
import { recipeMinutes, stepDeps } from "@/core/kitchen"
import type { Plan, Recipe, RecipeId, Step } from "@/core/model"
import { routeHash } from "@/core/route"
import { ANY_RECIPE, filterRecipes, grouped } from "@/core/search"
import { go } from "@/effects/location"
import { cn } from "@/lib/cn"
import { layout } from "@/looks/layout-looks"
import { tint } from "@/looks/palette"
import { recipes as looks } from "@/looks/recipes-looks"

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
    <div className={looks.shell}>
      <div className={cn(looks.list, recipe !== null && looks.listReading)}>
        <Button
          className={looks.newButton}
          onClick={() => go({ screen: "recipe-edit", recipe: null })}
        >
          Nueva receta
        </Button>
        <RecipeFilterBox plan={plan} value={filter} onValue={setFilter} />
        {grouped(found).map(([group, rs]) => (
          <Fragment key={group}>
            <div className={looks.group}>{group}</div>
            {rs.map((r) => (
              <a
                key={r.id}
                href={routeHash({ screen: "recipes", recipe: r.id })}
                aria-current={r.id === open?.id ? "page" : undefined}
                className={cn(looks.item, r.id === open?.id && looks.itemOn)}
              >
                <Dish plan={plan} recipe={r.id} />
              </a>
            ))}
          </Fragment>
        ))}
        {found.length === 0 && (
          <p className={looks.empty}>
            {plan.recipes.length === 0 ? "Todavía no hay recetas" : "Ninguna receta"}
          </p>
        )}
      </div>
      <div className={cn(looks.read, recipe === null && looks.readIdle)}>
        <LinkButton className={looks.back} onClick={() => go({ screen: "recipes", recipe: null })}>
          ‹ Recetas
        </LinkButton>
        {open ? (
          <RecipeRead plan={plan} recipe={open} />
        ) : (
          <p className={looks.idle}>
            {plan.recipes.length === 0
              ? "Cargá la primera con Nueva receta: se puede pegar como texto."
              : "Elegí una receta de la lista."}
          </p>
        )}
      </div>
    </div>
  )
}

/** What a step adds to its text: what it waits for, what it uses, and how early it can be done. */
function stepNote(plan: Plan, steps: readonly Step[], i: number): string {
  const s = steps[i]
  if (!s) return ""
  const deps = stepDeps(steps, i)
  const order =
    i > 0 && deps.length === 0
      ? "en paralelo con el anterior"
      : deps.length > 1 || (deps.length === 1 && deps[0] !== i - 1)
        ? `después del ${deps.map((j) => j + 1).join(" y ")}`
        : ""
  return [
    order,
    s.ingredients
      .flatMap((x) => {
        const known = plan.ingredients[x]
        return known ? [known.name.toLowerCase()] : []
      })
      .join(", "),
    s.aheadDays > 0 ? `se puede hacer ${s.aheadDays} día${s.aheadDays > 1 ? "s" : ""} antes` : "",
    s.utensils.join(", "),
  ]
    .filter(Boolean)
    .join(" · ")
}

function RecipeRead({ plan, recipe: r }: { readonly plan: Plan; readonly recipe: Recipe }) {
  const utensils = [...new Set(r.steps.flatMap((s) => s.utensils))].toSorted()
  return (
    <div style={tint(plan, r.id)}>
      <div className={looks.hero}>
        <div className={layout.note}>
          {r.kind === "snack" ? "Snack" : "Comida"}, {r.category}
        </div>
        <div className={layout.head}>
          <h1 className={looks.title}>{r.name}</h1>
          <span className={layout.grow} />
          <Button variant="outline" onClick={() => go({ screen: "recipe-edit", recipe: r.id })}>
            Editar
          </Button>
        </div>
        <div className={looks.stats}>
          <span className={layout.iconText}>
            <CircleDotIcon />
            <b>{r.plates}</b> {r.kind === "snack" ? "porciones" : "platos"}
          </span>
          <span className={layout.iconText}>
            <CalendarDaysIcon />
            <b>{r.keepsDays}</b> días
          </span>
          <span className={layout.iconText}>
            <ClockIcon />
            <b>{hm(recipeMinutes(r, plan.utensils))}</b>
          </span>
          <span className={layout.iconText}>
            <HeartIcon />
            me gusta <b>{LIKING[r.liking]}</b>
          </span>
        </div>
      </div>
      <div className={looks.body}>
        <div>
          <h2 className={layout.section}>Ingredientes</h2>
          {r.ingredients.map((i) => {
            const ing = plan.ingredients[i.ingredient]
            return (
              <div key={i.ingredient} className={looks.ingredient}>
                <b>
                  {amount(i.amount)} {ing?.unit}
                </b>
                <span>
                  {ing ? ing.name : i.ingredient}
                  {ing?.incomplete && (
                    <span
                      className={looks.incomplete}
                      title="Falta cargar su nutrición y su precio"
                    >
                      incompleto
                    </span>
                  )}
                </span>
              </div>
            )
          })}
          <h2 className={layout.section}>Utensilios</h2>
          <div className={layout.muted}>
            {utensils.length > 0 ? utensils.join(", ") : "Ninguno"}
          </div>
        </div>
        <div>
          <h2 className={layout.section}>Pasos</h2>
          {r.steps.map((s, i) => {
            const note = stepNote(plan, r.steps, i)
            return (
              <div key={i} className={looks.step}>
                <span className={looks.number}>{i + 1}</span>
                <span>
                  {s.text}
                  {note && <small className={looks.stepNote}>{note}</small>}
                </span>
                <span className={cn(looks.tag, s.passive && looks.tagAlone)}>
                  <ClockIcon />
                  {s.minutes} min{s.passive && ", solo"}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
