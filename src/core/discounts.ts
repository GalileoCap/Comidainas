// The ways the owner pays, the discounts loaded for them (A49, docs/plan-precios.md, 6c) and the
// chains' discounts the server reads from their sites (A52, 6f). A loaded discount is kept only
// with its way to pay. A chain's counts when one of its ways to pay is the owner's, by name.
import { type Day, monthStart, weekday, weekStart } from "./days"
import {
  type CapPeriod,
  type Chain,
  type ChainDiscount,
  DISCOUNT_GROUPS,
  type Discount,
  type DiscountGroup,
  type DiscountId,
  discountId,
  type IngredientId,
  nextId,
  type PaymentId,
  type Plan,
  paymentId,
  type Store,
  type StoreFormat,
  type StoreId,
} from "./model"
import { checkName, DEFAULT_FORMAT, fold, type NameError } from "./prices"
import { err, ok, type Result } from "./result"

export function addPayment(plan: Plan, name: string): Result<Plan, NameError> {
  const wrong = checkName(plan.payments, name)
  if (wrong !== null) return err(wrong)
  const [id, next] = nextId(plan, "p")
  return ok({ ...next, payments: { ...next.payments, [paymentId(id)]: { name: name.trim() } } })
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

/** Whether a discount's last day is before `today`: it is shown crossed out until it is removed. */
export const expired = (d: Pick<Discount, "until">, today: Day): boolean =>
  d.until !== undefined && d.until < today

/**
 * A discount that holds at a store on a day, loaded by the owner or read from the chain, in one
 * shape (A52). One loaded by the owner adds to the shelf's discount and leaves out nothing.
 */
export type HeldDiscount = {
  /** The loaded discount's id, or the chain's. */
  readonly id: string
  /** The way to pay with, by the owner's name for it. */
  readonly payment: string
  readonly percent: number
  readonly cap?: { readonly pesos: number; readonly per: CapPeriod }
  /** The least the stop has to cost, in pesos. */
  readonly min?: number
  /** Whether it adds to the shelf's discount. When it does not, the larger of the two counts. */
  readonly stacks: boolean
  /** The group of foods it is only for, when it is for one. */
  readonly only?: DiscountGroup
  readonly except: readonly DiscountGroup[]
}

/** The owner's name for a way to pay `names` holds, if the owner has one of them. */
function ownedOf(plan: Plan, names: readonly string[]): string | undefined {
  const owned = new Map(Object.values(plan.payments).map((p) => [fold(p.name), p.name]))
  return names.map((n) => owned.get(fold(n))).find((n) => n !== undefined)
}

const formatOf = (s: Store): StoreFormat => (s.format === undefined ? DEFAULT_FORMAT : s.format)

const NO_GROUPS: readonly DiscountGroup[] = []

/** Whether a chain's discount holds at a store on some day: one of its chain, of a kind it names. */
const holdsIn = (d: ChainDiscount, store: Store): boolean =>
  d.chain === store.chain && (d.formats === undefined || d.formats.includes(formatOf(store)))

/** Whether a chain's discount holds at a store on `day`, switched on. */
function chainHolds(plan: Plan, id: string, d: ChainDiscount, store: Store, day: Day): boolean {
  return (
    holdsIn(d, store) &&
    !(id in plan.discountsOff) &&
    d.weekdays.includes(weekday(day)) &&
    (d.from === undefined || d.from <= day) &&
    !expired(d, day)
  )
}

/** Whether a chain's discount holds at some store of the owner's. */
const atOwnStore = (plan: Plan, d: ChainDiscount): boolean =>
  Object.values(plan.stores).some((s) => holdsIn(d, s))

/** The discounts that hold at a store on `day`: those loaded for it or its chain, and the chain's. */
export function discountsAt(plan: Plan, day: Day, store: StoreId): readonly HeldDiscount[] {
  const at = plan.stores[store]
  const chain = at?.chain
  const wd = weekday(day)
  const loaded = Object.entries(plan.discounts).flatMap(([k, d]): HeldDiscount[] => {
    const here = "store" in d.where ? d.where.store === store : d.where.chain === chain
    const pay = plan.payments[d.payment]
    if (!here || !d.weekdays.includes(wd) || expired(d, day) || pay === undefined) return []
    return [
      {
        id: k,
        payment: pay.name,
        percent: d.percent,
        ...(d.cap === undefined ? {} : { cap: d.cap }),
        stacks: true,
        ...(d.only === undefined ? {} : { only: d.only }),
        except: NO_GROUPS,
      },
    ]
  })
  if (at === undefined || chain === undefined) return loaded
  const read = Object.entries(plan.chainDiscounts).flatMap(([k, d]): HeldDiscount[] => {
    const pay = ownedOf(plan, d.payments)
    if (pay === undefined || !chainHolds(plan, k, d, at, day)) return []
    return [
      {
        id: k,
        payment: pay,
        percent: d.percent,
        ...(d.cap === undefined ? {} : { cap: d.cap }),
        ...(d.min === undefined ? {} : { min: d.min }),
        stacks: d.stacks,
        except: d.except,
      },
    ]
  })
  return [...loaded, ...read]
}

/** Whether the plan has any discount that may hold somewhere: one loaded, or a chain's it pays. */
export const anyDiscount = (plan: Plan): boolean =>
  Object.keys(plan.discounts).length > 0 ||
  Object.entries(plan.chainDiscounts).some(
    ([k, d]) => !(k in plan.discountsOff) && ownedOf(plan, d.payments) !== undefined,
  )

const inGroup = (g: DiscountGroup, group: string): boolean =>
  (DISCOUNT_GROUPS[g] as readonly string[]).includes(group)

/**
 * Whether a discount takes off a food: one of the group it is only for, and none it leaves out. A
 * food of no known group is left out by a discount that leaves out some, which promises less.
 */
export function takesOff(plan: Plan, d: HeldDiscount, ing: IngredientId): boolean {
  if (d.only === undefined && d.except.length === 0) return true
  const food = plan.ingredients[ing]
  const group = food?.kind === "food" ? food.nutrition?.group : undefined
  if (group === undefined) return false
  if (d.only !== undefined && !inGroup(d.only, group)) return false
  return !d.except.some((g) => inGroup(g, group))
}

/**
 * The cap's count a purchase on `day` adds to: its discount's for that week or month. A cap per
 * purchase counts each purchase alone and has none.
 */
export function capCount(d: HeldDiscount, day: Day): string | null {
  if (d.cap === undefined || d.cap.per === "purchase") return null
  return `${d.id}|${d.cap.per === "week" ? weekStart(day) : monthStart(day)}`
}

/** The chains' own cards, which the owner may have whether or not a discount names them now. */
export const CHAIN_CARDS: Readonly<Partial<Record<Chain, string>>> = {
  carrefour: "Mi Carrefour",
  dia: "ClubDía",
  coto: "Comunidad Coto",
}

/** The chains of the owner's stores. */
const chainsOf = (plan: Plan): ReadonlySet<Chain> =>
  new Set(Object.values(plan.stores).flatMap((s) => (s.chain === undefined ? [] : [s.chain])))

/** Whether `after` has a store of a chain `before` had none of: its discounts and products are due. */
export const gainedChain = (before: Plan, after: Plan): boolean => {
  const had = chainsOf(before)
  return [...chainsOf(after)].some((c) => !had.has(c))
}

/** The chains whose discounts the server reads from their sites (A52). */
const READ_CHAINS: readonly Chain[] = ["carrefour", "dia", "coto"]

/**
 * Whether a chain of the owner's stores whose discounts the server reads has none in the plan: the
 * server reads a chain's after the first time a plan asks, so the next ask brings them.
 */
export function awaitsDiscounts(plan: Plan): boolean {
  const have = new Set(Object.values(plan.chainDiscounts).map((d) => d.chain))
  return [...chainsOf(plan)].some((c) => READ_CHAINS.includes(c) && !have.has(c))
}

/**
 * The ways to pay Configuración offers to tick: those the chains' discounts that hold at the
 * owner's stores name, the cards of those chains and the owner's own, each once, by name.
 */
export function paymentChoices(plan: Plan): readonly string[] {
  const chains = chainsOf(plan)
  const named = Object.values(plan.chainDiscounts)
    .filter((d) => atOwnStore(plan, d))
    .flatMap((d) => d.payments)
  const cards = [...chains].flatMap((c) => {
    const card = CHAIN_CARDS[c]
    return card === undefined ? [] : [card]
  })
  const own = Object.values(plan.payments).map((p) => p.name)
  const byFold = new Map<string, string>()
  for (const n of [...own, ...cards, ...named]) if (!byFold.has(fold(n))) byFold.set(fold(n), n)
  return [...byFold.values()].toSorted((a, b) => a.localeCompare(b, "es"))
}

/** The owner's way to pay of that name, if the owner has it. */
export const paymentNamed = (plan: Plan, name: string): PaymentId | undefined => {
  const found = Object.entries(plan.payments).find(([, p]) => fold(p.name) === fold(name))
  return found === undefined ? undefined : paymentId(found[0])
}

/** The way to pay of that name ticked or not. Unticking it takes its loaded discounts with it. */
export function tickPayment(plan: Plan, name: string, on: boolean): Plan {
  const id = paymentNamed(plan, name)
  if (!on) return id === undefined ? plan : removePayment(plan, id)
  if (id !== undefined) return plan
  const added = addPayment(plan, name)
  return added.ok ? added.value : plan
}

/** A chain's discount the owner can pay, and the owner's name for the way to pay it. */
export type OwnedDiscount = {
  readonly id: string
  readonly discount: ChainDiscount
  readonly payment: string
}

/**
 * The chains' discounts of the ways the owner pays that hold at the owner's stores, by chain and
 * then the largest first.
 */
export function ownedChainDiscounts(plan: Plan): readonly OwnedDiscount[] {
  return Object.entries(plan.chainDiscounts)
    .flatMap(([id, discount]): OwnedDiscount[] => {
      const payment = ownedOf(plan, discount.payments)
      return payment === undefined || !atOwnStore(plan, discount) ? [] : [{ id, discount, payment }]
    })
    .toSorted(
      (a, b) =>
        a.discount.chain.localeCompare(b.discount.chain) || b.discount.percent - a.discount.percent,
    )
}

/** A chain's discount switched on or off by the owner. */
export function switchDiscount(plan: Plan, id: string, on: boolean): Plan {
  const { [id]: _gone, ...rest } = plan.discountsOff
  return { ...plan, discountsOff: on ? rest : { ...rest, [id]: true } }
}

/**
 * The chains' discounts the server read, in place of the last ones. The switch of a discount the
 * chain does not list is forgotten. The same discounts leave the plan as it was.
 */
export function takeChainDiscounts(plan: Plan, read: Plan["chainDiscounts"]): Plan {
  const discountsOff = Object.fromEntries(
    Object.entries(plan.discountsOff).filter(([k]) => k in read),
  )
  const same =
    JSON.stringify(read) === JSON.stringify(plan.chainDiscounts) &&
    Object.keys(discountsOff).length === Object.keys(plan.discountsOff).length
  return same ? plan : { ...plan, chainDiscounts: read, discountsOff }
}
