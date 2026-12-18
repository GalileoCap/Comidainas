// The chains' prices from the sync server (A50, docs/plan-precios.md, 6d): the app asks for the
// products its foods are tied to when it opens and when the network comes back. Without a plan on
// the server, or without network, the prices are the last ones it took.
import { type ChainItem, takeChainPrices, wantedProducts } from "@/core/chain-prices"
import type { Chain } from "@/core/model"
import { err, type Result } from "@/core/result"
import { type ApiError, chainPrices, searchChain } from "./api"
import { dayOfMoment } from "./clock"
import { act, currentPlan } from "./store"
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

/** @effects calls the server, writes the store and IndexedDB */
const refreshOnline = (): void => void refreshChainPrices()

/**
 * Takes the prices now and each time the network comes back. Runs after the sync has read this
 * device's replica, which holds the token.
 * @effects calls the server, writes the store and IndexedDB, listens to the network
 */
export function startChainPrices(): void {
  window.addEventListener("online", refreshOnline)
  void refreshChainPrices()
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
