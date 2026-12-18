// The ways the owner pays and the discounts loaded for them (A49, docs/plan-precios.md, 6c). Only
// a discount of one of the owner's ways to pay is kept, so every one kept counts.
import { type Day, monthStart, weekday, weekStart } from "./days"
import {
  DISCOUNT_GROUPS,
  type Discount,
  type DiscountId,
  discountId,
  type IngredientId,
  nextId,
  type Payment,
  type PaymentId,
  type Plan,
  paymentId,
  type StoreId,
} from "./model"
import { checkName, type NameError } from "./prices"
import { err, ok, type Result } from "./result"

export function addPayment(plan: Plan, name: string): Result<Plan, NameError> {
  const wrong = checkName(plan.payments, name)
  if (wrong !== null) return err(wrong)
  const [id, next] = nextId(plan, "p")
  return ok({ ...next, payments: { ...next.payments, [paymentId(id)]: { name: name.trim() } } })
}

export function renamePayment(plan: Plan, id: PaymentId, name: string): Result<Plan, NameError> {
  const wrong = checkName(plan.payments, name, id)
  if (wrong !== null) return err(wrong)
  if (!(id in plan.payments)) return ok(plan)
  return ok({ ...plan, payments: { ...plan.payments, [id]: { name: name.trim() } } })
}

/** A way to pay gone, with its discounts. */
export function removePayment(plan: Plan, id: PaymentId): Plan {
  const payments = Object.fromEntries(Object.entries(plan.payments).filter(([k]) => k !== id))
  const discounts = Object.fromEntries(
    Object.entries(plan.discounts).filter(([, d]) => d.payment !== id),
  )
  return { ...plan, payments, discounts }
}

/** A discount put in place of `id`'s, or added when `id` is null. */
export function saveDiscount(plan: Plan, id: DiscountId | null, d: Discount): Plan {
  if (id !== null) return { ...plan, discounts: { ...plan.discounts, [id]: d } }
  const [fresh, next] = nextId(plan, "d")
  return { ...next, discounts: { ...next.discounts, [discountId(fresh)]: d } }
}

export function removeDiscount(plan: Plan, id: DiscountId): Plan {
  const { [id]: _gone, ...discounts } = plan.discounts
  return { ...plan, discounts }
}

/** The way to pay a discount is for. */
export function paymentOf(plan: Plan, id: DiscountId): Payment | undefined {
  const d = plan.discounts[id]
  return d === undefined ? undefined : plan.payments[d.payment]
}

/** Whether a discount's last day is before `today`: it is shown crossed out until it is removed. */
export const expired = (d: Discount, today: Day): boolean =>
  d.until !== undefined && d.until < today

/** The discounts that hold at a store on `day`: its own and its chain's. */
export function discountsAt(
  plan: Plan,
  day: Day,
  store: StoreId,
): readonly (readonly [DiscountId, Discount])[] {
  const chain = plan.stores[store]?.chain
  const wd = weekday(day)
  return Object.entries(plan.discounts).flatMap(([k, d]) => {
    const here = "store" in d.where ? d.where.store === store : d.where.chain === chain
    const holds = here && d.weekdays.includes(wd) && !expired(d, day) && d.payment in plan.payments
    return holds ? [[discountId(k), d] as const] : []
  })
}

/** Whether a discount takes off a food: any food, or one of the group it is only for. */
export function takesOff(plan: Plan, d: Discount, ing: IngredientId): boolean {
  if (d.only === undefined) return true
  const food = plan.ingredients[ing]
  const group = food?.kind === "food" ? food.nutrition?.group : undefined
  return group !== undefined && (DISCOUNT_GROUPS[d.only] as readonly string[]).includes(group)
}

/**
 * The cap's count a purchase on `day` adds to: its discount's for that week or month. A cap per
 * purchase counts each purchase alone and has none.
 */
export function capCount(id: DiscountId, d: Discount, day: Day): string | null {
  if (d.cap === undefined || d.cap.per === "purchase") return null
  return `${id}|${d.cap.per === "week" ? weekStart(day) : monthStart(day)}`
}
