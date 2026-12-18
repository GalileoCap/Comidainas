// The chains' prices from the sync server (A50, docs/plan-precios.md, 6d): the app asks for the
// products its foods are tied to when it opens and when the network comes back, and then ties the
// foods that have no product yet (A51, 6e). Without a plan on the server, or without network, the
// prices are the last ones it took.
import { type ChainItem, linkProduct, takeChainPrices, wantedProducts } from "@/core/chain-prices"
import type { Day } from "@/core/days"
import { awaitsDiscounts, gainedChain, takeChainDiscounts } from "@/core/discounts"
import { type Chain, type IngredientId, type Plan } from "@/core/model"
import { productKey } from "@/core/prices"
import { pickProduct, untied } from "@/core/product-match"
import { err, type Result } from "@/core/result"
import { type ApiError, chainDiscounts, chainPrices, searchChain } from "./api"
import { dayOfMoment, today } from "./clock"
import { act, currentPlan, onChange } from "./store"
import { planServer } from "./sync"

/**
 * Takes the server's prices of the products the plan's foods are tied to. A failed call leaves
 * the prices as they were, and the next opening or reconnection tries again.
 * @effects calls the server, writes the store and IndexedDB
 */
export async function refreshChainPrices(): Promise<void> {
  const server = planServer()
  const wanted = wantedProducts(currentPlan())
  if (server === null || wanted.length === 0) return
  const got = await chainPrices(server.base, server.token, wanted)
  if (got.ok) act((p) => takeChainPrices(p, got.value, dayOfMoment))
}

/**
 * Takes the chains' discounts the server read (A52), when the plan has a store of a chain. A failed
 * call leaves the last ones, and the next opening or reconnection tries again.
 * @effects calls the server, writes the store and IndexedDB
 */
export async function refreshChainDiscounts(): Promise<void> {
  const server = planServer()
  const chained = Object.values(currentPlan().stores).some((s) => s.chain !== undefined)
  if (server === null || !chained) return
  const got = await chainDiscounts(server.base, server.token)
  if (got.ok) act((p) => takeChainDiscounts(p, got.value))
}

/** The foods searched for at each chain with nothing that fit, and the day, so they wait a day. */
const triedOn = new Map<string, Day>()

/**
 * The food tied to what the search found, if something fits and it has no product or mark of the
 * owner's by now.
 */
function tieTo(
  plan: Plan,
  ing: IngredientId,
  chain: Chain,
  found: readonly ChainItem[],
  day: Day,
): Plan {
  const food = plan.ingredients[ing]
  if (plan.products[productKey(ing, chain)] !== undefined) return plan
  const pick = food?.kind === "food" ? pickProduct(food, found) : undefined
  return pick === undefined ? plan : linkProduct(plan, ing, chain, pick.product, pick.size, day)
}

/**
 * Ties each food with no product at a chain of the owner's stores to the product the search finds,
 * one search at a time, and each chain's ties in one change once its searches are done. A food
 * with nothing that fits waits a day. A failed call stops, and the next opening or reconnection
 * goes on from there.
 * @effects calls the server, reads the clock, writes the store and IndexedDB
 */
export async function tieProducts(): Promise<void> {
  const server = planServer()
  if (server === null) return
  const day = today()
  const due = untied(currentPlan()).filter(([ing, chain]) => triedOn.get(`${ing}|${chain}`) !== day)
  const chains = [...new Set(due.map(([, chain]) => chain))]
  for (const chain of chains) {
    const found: (readonly [IngredientId, readonly ChainItem[]])[] = []
    for (const [ing] of due.filter(([, c]) => c === chain)) {
      const food = currentPlan().ingredients[ing]
      if (food === undefined) continue
      const got = await searchChain(server.base, server.token, chain, food.name)
      if (!got.ok) break
      triedOn.set(`${ing}|${chain}`, day)
      found.push([ing, got.value])
    }
    if (found.length > 0)
      act((p) => found.reduce((plan, [ing, items]) => tieTo(plan, ing, chain, items, day), p))
    if (found.length < due.filter(([, c]) => c === chain).length) return
  }
}

/** How long after an ask that found a chain with no discounts the app asks again. */
const ASK_AGAIN_MS = 2 * 60 * 1000

/** How many times in a row the app asks again for discounts still missing. */
const ASKS_AGAIN = 5

/** The asks again left, and whether one is waiting. */
let asksLeft = ASKS_AGAIN
let waiting = false

/**
 * The discounts and the prices, then the foods with no product yet. When a chain of the owner's
 * stores still has no discounts, the server reads them after this ask, and the app asks again a
 * little later, up to `ASKS_AGAIN` times.
 * @effects calls the server, reads the clock, writes the store and IndexedDB, sets a timer
 */
async function refreshAndTie(): Promise<void> {
  await refreshChainDiscounts()
  await refreshChainPrices()
  await tieProducts()
  if (!awaitsDiscounts(currentPlan())) asksLeft = ASKS_AGAIN
  else if (!waiting && asksLeft > 0) {
    asksLeft -= 1
    waiting = true
    setTimeout(() => {
      waiting = false
      void refreshAndTie()
    }, ASK_AGAIN_MS)
  }
}

/** @effects calls the server, reads the clock, writes the store and IndexedDB, sets a timer */
const refreshOnline = (): void => void refreshAndTie()

/**
 * Takes the prices now, each time the network comes back and each time the plan gains a store of
 * a new chain, here or from another device. Runs after the sync has read this device's replica,
 * which holds the token.
 * @effects calls the server, writes the store and IndexedDB, listens to the network and the store
 */
export function startChainPrices(): void {
  window.addEventListener("online", refreshOnline)
  onChange((before, after) => {
    if (gainedChain(before, after)) {
      asksLeft = ASKS_AGAIN
      refreshOnline()
    }
  })
  void refreshAndTie()
}

/**
 * The products of the chain's store that match `q`. Searching needs a plan on the server, whose
 * token keeps the server from being anyone's proxy.
 * @effects calls the server
 */
export async function searchProducts(
  chain: Chain,
  q: string,
): Promise<Result<readonly ChainItem[], ApiError | "not-joined">> {
  const server = planServer()
  if (server === null) return err("not-joined")
  return searchChain(server.base, server.token, chain, q)
}
