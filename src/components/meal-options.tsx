// The menu of a meal: which batch it eats and which goes along (A31), or which dish is ordered, who
// has it and how (A34), at home or out.
import { BikeIcon, CircleDotIcon } from "lucide-react"
import { choosable, free, mealAt, sidesOf } from "@/core/batches"
import type { Day } from "@/core/days"
import { accompany, autoShare, choose, eatHome, eatOut, order, setEaters } from "@/core/edits"
import { MEAL_NAME, short } from "@/core/format"
import type { Meal, Plan, RecipeId } from "@/core/model"
import { act } from "@/effects/store"
import { EatersFields } from "./eaters"
import { MenuItem, MenuLine, MenuSep, MenuTitle } from "./pop-menu"
import { Dish, Qty } from "./quantities"

export function MealOptions({
  plan,
  day,
  meal,
  close,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly meal: Meal
  readonly close: () => void
}) {
  const entry = mealAt(plan, day, meal)
  const title = (
    <MenuTitle>
      {short(day)}, {MEAL_NAME[meal].toLowerCase()}
    </MenuTitle>
  )
  if (entry.where !== "home") {
    return (
      <>
        {title}
        {entry.where === "order" && (
          <MenuLine quiet>
            <Ordered plan={plan} recipe={entry.recipe} />
          </MenuLine>
        )}
        <MenuItem onClick={() => act((p) => eatHome(p, day, meal))}>
          {entry.where === "order" ? "No pedimos" : "Comemos en casa"}
        </MenuItem>
      </>
    )
  }
  const batches = choosable(plan, day, meal)
  const orders = plan.recipes.filter((r) => r.kind === "order")
  return (
    <>
      {title}
      {batches.map((b) => (
        <MenuItem
          key={b.cooking.id}
          on={entry.servings.some((s) => s.cooking === b.cooking.id)}
          onClick={() => act((p) => choose(p, day, meal, b.cooking.id, free(p, b)))}
        >
          <Dish plan={plan} recipe={b.recipe.id} />
          <Qty n={free(plan, b)} icon={CircleDotIcon} title="platos libres" />
        </MenuItem>
      ))}
      {batches.length === 0 && <MenuLine quiet>No queda nada libre en la heladera</MenuLine>}
      {batches.length > 0 && (
        <>
          <MenuSep />
          <MenuLine quiet>Para acompañar</MenuLine>
        </>
      )}
      {batches.map((b) => (
        <MenuItem
          key={b.cooking.id}
          on={sidesOf(entry).some((s) => s.cooking === b.cooking.id)}
          onClick={() => act((p) => accompany(p, day, meal, b.cooking.id, free(p, b)))}
        >
          <Dish plan={plan} recipe={b.recipe.id} />
          <Qty n={free(plan, b)} icon={CircleDotIcon} title="porciones libres" />
        </MenuItem>
      ))}
      {orders.length > 0 && (
        <>
          <MenuSep />
          <MenuLine quiet>Pedimos</MenuLine>
        </>
      )}
      {orders.map((r) => (
        <MenuItem
          key={r.id}
          onClick={() => {
            act((p) => order(p, day, meal, r.id))
            close()
          }}
        >
          <Ordered plan={plan} recipe={r.id} />
        </MenuItem>
      ))}
      <MenuSep />
      <div className="px-2 py-1.5">
        <EatersFields
          plan={plan}
          eaters={entry.eaters}
          label={`${short(day)}, ${MEAL_NAME[meal].toLowerCase()}`}
          onEaters={(e) => act((p) => setEaters(p, day, meal, e))}
        />
      </div>
      <MenuItem
        onClick={() => {
          act((p) => eatOut(p, day, meal))
          close()
        }}
      >
        Comemos afuera
      </MenuItem>
      {entry.manual && (
        <MenuItem onClick={() => act((p) => autoShare(p, day, meal))}>Reparto automático</MenuItem>
      )}
    </>
  )
}

/** An ordered dish: its name, with the delivery icon. */
export function Ordered({ plan, recipe }: { readonly plan: Plan; readonly recipe: RecipeId }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 font-medium">
      <Dish plan={plan} recipe={recipe} />
      <BikeIcon className="size-4 shrink-0 text-muted-foreground" aria-label="pedido" />
    </span>
  )
}
