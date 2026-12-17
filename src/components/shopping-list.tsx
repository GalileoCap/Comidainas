// What to buy on a day, to tick while shopping. Today shows it, and the week opens it from the cart.
import { cookingById, recipeById } from "@/core/batches"
import type { Day } from "@/core/days"
import { toggleBought } from "@/core/edits"
import { boughtQuantity } from "@/core/format"
import type { Plan } from "@/core/model"
import { boughtKey, type ShoppingItem } from "@/core/shopping"
import { act } from "@/effects/store"
import { CheckRow } from "./check-row"

/** The recipes an item is bought for, for its tooltip. */
const forWhat = (plan: Plan, item: ShoppingItem): string =>
  `Para ${[
    ...item.for.flatMap((id) => {
      const c = cookingById(plan, id)
      const r = c && recipeById(plan, c.recipe)
      return r ? [r.name] : []
    }),
    ...(item.snacks ? ["entre comidas"] : []),
  ].join(", ")}`

export function ShoppingList({
  plan,
  day,
  items,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly items: readonly ShoppingItem[]
}) {
  return (
    <div>
      {items.map((it) => {
        const key = boughtKey(day, it.ingredient)
        const ing = plan.ingredients[it.ingredient]
        return (
          <CheckRow
            key={it.ingredient}
            checked={plan.bought.includes(key)}
            onToggle={() => act((p) => toggleBought(p, key))}
            amount={boughtQuantity(ing, it.amount)}
            title={forWhat(plan, it)}
          >
            {ing ? ing.name : it.ingredient}
          </CheckRow>
        )
      })}
    </div>
  )
}
