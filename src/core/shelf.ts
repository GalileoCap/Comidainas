// What a food costs on a store's shelf by the amount taken, with the store's promos (A53,
// docs/plan-precios.md, 6g). A promo that needs the chain's card counts only when the owner ticked
// that card among the ways to pay. A promo by quantity counts in whole sets of its units, and the
// list takes the units a set lacks when the food keeps and each unit costs less that way.
import { paymentNamed } from "./discounts"
import type { Food, Plan, Price } from "./model"
import { ROUNDING } from "./stock"

/** A store's price of a food, per one of its unit, as the owner's cards leave it. */
export type Shelf = {
  /** What one of the unit costs on the shelf. */
  readonly shelf: number
  /** What one of the unit costs before the shelf's discount. */
  readonly list: number
  /** The promos do not add to a payment's discount. */
  readonly alone: boolean
  /** The promo by quantity, when the owner can take it. */
  readonly deal?: { readonly amount: number; readonly percent: number }
}

/** What an amount costs on the shelf and before the shelf's discount, and whether its promos stand alone. */
export type Cost = { readonly shelf: number; readonly list: number; readonly alone: boolean }

/** Whether the owner ticked the card a promo needs, or it needs none. */
const holds = (plan: Plan, card: string | undefined): boolean =>
  card === undefined || paymentNamed(plan, card) !== undefined

/**
 * A price as the owner pays it: the shelf's when its card is the owner's, else the list's, and its
 * deal when the owner has the card that one needs.
 */
export function shelfOf(plan: Plan, p: Price): Shelf {
  const list = p.list === undefined ? p.perUnit : p.list
  const deal = p.deal !== undefined && holds(plan, p.deal.card) ? p.deal : undefined
  return {
    shelf: holds(plan, p.card) ? p.perUnit : list,
    list,
    alone: p.alone === true,
    ...(deal === undefined ? {} : { deal: { amount: deal.amount, percent: deal.percent } }),
  }
}

const PERCENT = 100

/** What `amount` costs: each full set of the deal at its percent less, the rest at the shelf's. */
export function costFor(s: Shelf, amount: number): Cost {
  const sets = s.deal === undefined ? 0 : Math.floor(amount / s.deal.amount + ROUNDING)
  const inDeal = s.deal === undefined ? 0 : Math.min(amount, sets * s.deal.amount)
  const off = s.deal === undefined ? 0 : (s.shelf * s.deal.percent * inDeal) / PERCENT
  return { shelf: s.shelf * amount - off, list: s.list * amount, alone: s.alone }
}

/** Days a food has to keep for the list to take more of it than it needs (A53). */
const KEEPS_FOR_MORE = 30

/** Whether more of a food than needed is not wasted: it keeps a month, or lasts (A44). */
export const keeps = (food: Food): boolean =>
  food.keepsDays >= KEEPS_FOR_MORE || food.lasts !== undefined

/**
 * What to take of a food that keeps to need `amount`: up to the next whole set of the deal, when
 * one unit costs less that way, else `amount`.
 */
export function toTake(food: Food, s: Shelf, amount: number): number {
  if (s.deal === undefined || !keeps(food)) return amount
  const full = Math.ceil(amount / s.deal.amount - ROUNDING) * s.deal.amount
  if (full <= amount + ROUNDING) return amount
  return costFor(s, full).shelf / full < costFor(s, amount).shelf / amount ? full : amount
}
