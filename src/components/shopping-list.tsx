// What to buy on a day, to tick while shopping, with what is already there (A43), what lasts and
// may be running out (A44), and with stores, what the trip costs and what each ticked item cost
// (A46). Today shows it, and the week opens it from the cart.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cookingById, recipeById } from "@/core/batches"
import type { Day } from "@/core/days"
import { boughtQuantity, money, quantity } from "@/core/format"
import { sayLasting } from "@/core/lasting"
import { boughtKey, type IngredientId, type Plan, type StoreId, storeId } from "@/core/model"
import { costOf, latestPrice, mainStore, paidOn, setPaid, storesInOrder } from "@/core/prices"
import type { ShoppingItem } from "@/core/shopping"
import { toggleBought } from "@/core/stock-edits"
import { act } from "@/effects/store"
import { CheckRow } from "./check-row"
import { LinkButton, NumberField, SelectField } from "./controls"
import { Form, FormLine, Text } from "./layout"
import { Modal, ModalClose } from "./modal"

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
  const [paying, setPaying] = useState<IngredientId | null>(null)
  const priced = Object.keys(plan.stores).length > 0
  return (
    <div>
      {items.map((it) => {
        const key = boughtKey(day, it.ingredient)
        const ing = plan.ingredients[it.ingredient]
        const ticked = plan.bought.includes(key)
        const paid = paidOn(plan, day, it.ingredient)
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
            {priced && ticked && plan.purchases[key] !== undefined && (
              <>
                {" · "}
                <LinkButton
                  quiet
                  onClick={(e) => {
                    e.preventDefault()
                    setPaying(it.ingredient)
                  }}
                >
                  {paid === undefined ? "¿Cuánto pagaste?" : money(paid.total)}
                </LinkButton>
              </>
            )}
          </CheckRow>
        )
      })}
      {priced && <TripCost plan={plan} items={items} />}
      {paying !== null && (
        <PaidModal plan={plan} day={day} ingredient={paying} onClose={() => setPaying(null)} />
      )}
    </div>
  )
}

/** What the trip costs with the prices there are, and how many things have none. */
function TripCost({
  plan,
  items,
}: {
  readonly plan: Plan
  readonly items: readonly ShoppingItem[]
}) {
  const cost = costOf(
    plan,
    items.filter((it) => it.lasting !== "look"),
  )
  const unpriced = cost.unpriced > 0 ? ` · ${cost.unpriced} sin precio` : ""
  return (
    <p className="pt-2">
      <Text tone="muted" small>
        {cost.total > 0 ? `Sale unos ${money(cost.total)}${unpriced}` : `Sin precios${unpriced}`}
      </Text>
    </p>
  )
}

/** What the store select shows when there is none to pick. */
const NO_STORE = ""

/**
 * What was paid in all for a ticked item, and where: the store with a price from that day, else
 * the one with its latest price, else the main one.
 */
function PaidModal({
  plan,
  day,
  ingredient,
  onClose,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly ingredient: IngredientId
  readonly onClose: () => void
}) {
  const paid = paidOn(plan, day, ingredient)
  const latest = latestPrice(plan, ingredient)
  const first = paid !== undefined ? paid.store : latest !== undefined ? latest[0] : mainStore(plan)
  const [store, setStore] = useState<StoreId | undefined>(first)
  const [total, setTotal] = useState(paid === undefined ? 0 : Math.round(paid.total))
  const name = plan.ingredients[ingredient]?.name ?? ingredient
  const save = (): void => {
    if (store !== undefined && total > 0) act((p) => setPaid(p, day, ingredient, store, total))
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={name}
      foot={
        <ModalClose>
          <Button onClick={save}>Listo</Button>
        </ModalClose>
      }
    >
      <Form>
        <FormLine label="Pagué">
          $
          <NumberField
            label={`Lo que pagaste por ${name}`}
            value={total}
            min={0}
            className="w-24"
            onValue={setTotal}
          />
        </FormLine>
        <FormLine label="En">
          <SelectField
            label={`Dónde compraste ${name}`}
            value={store === undefined ? NO_STORE : store}
            options={storesInOrder(plan).map(([id, s]) => [id, s.name] as const)}
            onValue={(v) => setStore(storeId(v))}
          />
        </FormLine>
      </Form>
    </Modal>
  )
}
