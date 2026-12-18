// What to buy on a day, to tick while shopping, with what is already there (A43), what lasts and
// may be running out (A44), and with stores, what the trip costs and what each ticked item cost
// (A46), what to pay with at each store for its discount (A49), and what is taken past the need
// for a promo (A53). Today shows it, and the week opens it from the cart.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cookingById, recipeById } from "@/core/batches"
import type { Day } from "@/core/days"
import { boughtQuantity, money, quantity } from "@/core/format"
import { sayLasting } from "@/core/lasting"
import { boughtKey, type IngredientId, type Plan, type StoreId, storeId } from "@/core/model"
import { mainStore, paidOn, setPaid, storesInOrder } from "@/core/prices"
import type { ShoppingItem } from "@/core/shopping"
import { toggleBought } from "@/core/stock-edits"
import type { StoreStop, TripPlan } from "@/core/trip-stores"
import { tripPlanOn } from "@/core/trips"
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
  today,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
}) {
  const [paying, setPaying] = useState<Paying | null>(null)
  const trip = tripPlanOn(plan, day, today)
  const priced = Object.keys(plan.stores).length > 0
  const row = (it: ShoppingItem, store: StoreId | undefined) => {
    const key = boughtKey(day, it.ingredient)
    const ing = plan.ingredients[it.ingredient]
    const ticked = plan.bought.includes(key)
    const paid = paidOn(plan, day, it.ingredient)
    return (
      <CheckRow
        key={it.ingredient}
        checked={ticked}
        onToggle={() => act((p) => toggleBought(p, key, it.amount))}
        amount={it.lasting === null ? boughtQuantity(ing, it.amount) : ASK[it.lasting]}
        title={it.lasting === null ? forWhat(plan, it) : ASK_TITLE[it.lasting]}
      >
        {ing ? ing.name : it.ingredient}
        {it.have > 0 && (
          <span className="text-muted-foreground"> · ya hay {quantity(ing, it.have)}</span>
        )}
        {it.extra !== undefined && (
          <span className="text-muted-foreground">
            {" "}
            · {quantity(ing, it.extra)} de más por la promo
          </span>
        )}
        {it.lasting === "look" && !ticked && (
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
        {store !== undefined && ticked && plan.purchases[key] !== undefined && (
          <>
            {" · "}
            <LinkButton
              quiet
              onClick={(e) => {
                e.preventDefault()
                setPaying({ ingredient: it.ingredient, store })
              }}
            >
              {paid === undefined ? "¿Cuánto pagaste?" : money(paid.total)}
            </LinkButton>
          </>
        )}
      </CheckRow>
    )
  }
  return (
    <div>
      {trip.stops.map((stop) => (
        <div key={stop.store === undefined ? NO_STORE : stop.store}>
          {(trip.stops.length > 1 || stop.discount !== undefined) && (
            <StopHead plan={plan} stop={stop} />
          )}
          {stop.items.map((it) => row(it, stop.store))}
        </div>
      ))}
      {priced && <TripCost plan={plan} trip={trip} />}
      {paying !== null && (
        <PaidModal plan={plan} day={day} paying={paying} onClose={() => setPaying(null)} />
      )}
    </div>
  )
}

/** The store a part of the trip goes to, what it costs there, and what to pay with. */
function StopHead({ plan, stop }: { readonly plan: Plan; readonly stop: StoreStop }) {
  const d = stop.discount
  return (
    <p className="pt-2">
      <Text tone="muted" small>
        {stop.store !== undefined && `En ${plan.stores[stop.store]?.name}`}
        {stop.total > 0 && ` · ${money(stop.total)}`}
        {d && ` · pagá con ${d.payment}: ${money(d.saves)} menos`}
      </Text>
    </p>
  )
}

/** The item whose price is being put, with the store the trip buys it at. */
type Paying = { readonly ingredient: IngredientId; readonly store: StoreId }

/**
 * What the trip costs with the prices there are, what it saves against buying everything at the
 * main store, and how many things have no price.
 */
function TripCost({ plan, trip }: { readonly plan: Plan; readonly trip: TripPlan }) {
  const main = mainStore(plan)
  const unpriced = trip.unpriced > 0 ? ` · ${trip.unpriced} sin precio` : ""
  const saves =
    trip.saves > 0 && main !== undefined
      ? ` · ${money(trip.saves)} menos que todo en ${plan.stores[main]?.name}`
      : ""
  return (
    <p className="pt-2">
      <Text tone="muted" small>
        {trip.total > 0
          ? `Sale unos ${money(trip.total)}${saves}${unpriced}`
          : `Sin precios${unpriced}`}
      </Text>
    </p>
  )
}

/** The key of the single stop of a plan with no stores. */
const NO_STORE = "none"

/**
 * What was paid in all for a ticked item, and where: the store with a price from that day, else
 * the store the trip buys it at.
 */
function PaidModal({
  plan,
  day,
  paying,
  onClose,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly paying: Paying
  readonly onClose: () => void
}) {
  const { ingredient } = paying
  const paid = paidOn(plan, day, ingredient)
  const [store, setStore] = useState<StoreId>(paid === undefined ? paying.store : paid.store)
  const [total, setTotal] = useState(paid === undefined ? 0 : Math.round(paid.total))
  const name = plan.ingredients[ingredient]?.name ?? ingredient
  const save = (): void => {
    if (total > 0) act((p) => setPaid(p, day, ingredient, store, total))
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
            value={store}
            options={storesInOrder(plan).map(([id, s]) => [id, s.name] as const)}
            onValue={(v) => setStore(storeId(v))}
          />
        </FormLine>
      </Form>
    </Modal>
  )
}
