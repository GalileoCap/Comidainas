// What to buy on a day, to tick while shopping, with what is already there (A43) and what lasts
// and may be running out (A44). Today shows it, and the week opens it from the cart.
import { cookingById, recipeById } from "@/core/batches"
import type { Day } from "@/core/days"
import { boughtQuantity, quantity } from "@/core/format"
import { sayLasting } from "@/core/lasting"
import type { Plan } from "@/core/model"
import type { ShoppingItem } from "@/core/shopping"
import { boughtKey } from "@/core/stock"
import { toggleBought } from "@/core/stock-edits"
import { act } from "@/effects/store"
import { CheckRow } from "./check-row"
import { LinkButton } from "./controls"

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

/** What the amount column says of something that lasts (A44). */
const ASK = { look: "fijate", out: "falta" } as const

const ASK_TITLE = {
  look: "Se termina pronto: fijate si queda",
  out: "Dijiste que se terminó",
} as const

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
            onToggle={() => act((p) => toggleBought(p, key, it.amount))}
            amount={it.lasting === null ? boughtQuantity(ing, it.amount) : ASK[it.lasting]}
            title={it.lasting === null ? forWhat(plan, it) : ASK_TITLE[it.lasting]}
          >
            {ing ? ing.name : it.ingredient}
            {it.have > 0 && (
              <span className="text-muted-foreground"> · ya hay {quantity(ing, it.have)}</span>
            )}
            {it.lasting === "look" && !plan.bought.includes(key) && (
              <>
                {" · "}
                <LinkButton
                  quiet
                  onClick={(e) => {
                    e.preventDefault()
                    act((p) => sayLasting(p, it.ingredient, "still", day))
                  }}
                >
                  Todavía hay
                </LinkButton>
              </>
            )}
          </CheckRow>
        )
      })}
    </div>
  )
}
