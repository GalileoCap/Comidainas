// The sync server's calls (A45, docs/plan-sync.md), and its calls on the chains' prices (A50). Each takes the server's address, so the tests
// call a local one.
import {
  type ChainItem,
  type ChainPrice,
  decodeChainPrices,
  decodeFound,
  type WantedProduct,
} from "@/core/chain-prices"
import { Bad } from "@/core/decode"
import { decodeChainDiscounts } from "@/core/decode-discounts"
import type { Chain, Plan } from "@/core/model"
import { type Answer, decodeAnswer, decodeToken, type SyncBody } from "@/core/replica"
import { err, ok, type Result } from "@/core/result"

/**
 * Why a call failed: no network, a token that opens nothing, a clock the server finds too far
 * ahead, or anything else the server answered.
 */
export type ApiError = "offline" | "unauthorized" | "clock" | "server"

const UNAUTHORIZED = 401
const UNPROCESSABLE = 422

/** @effects calls the server */
async function call(
  base: string,
  path: string,
  token: string | null,
  body: unknown,
): Promise<Result<unknown, ApiError>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (token !== null) headers["Authorization"] = `Bearer ${token}`
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    })
  } catch {
    return err("offline")
  }
  if (response.status === UNAUTHORIZED) return err("unauthorized")
  if (response.status === UNPROCESSABLE) return err("clock")
  if (!response.ok) return err("server")
  try {
    return ok(await response.json())
  } catch {
    return err("server")
  }
}

const tokenIn = (answer: Result<unknown, ApiError>): Result<string, ApiError> => {
  if (!answer.ok) return answer
  const token = decodeToken(answer.value)
  return token.ok ? token : err("server")
}

/**
 * A new, empty plan on the server, and its token.
 * @effects calls the server
 */
export const createPlan = async (base: string): Promise<Result<string, ApiError>> =>
  tokenIn(await call(base, "/plans", null, {}))

/**
 * A new token for the plan `token` opens. The old one opens nothing anymore.
 * @effects calls the server
 */
export const rotateToken = async (base: string, token: string): Promise<Result<string, ApiError>> =>
  tokenIn(await call(base, "/token", token, {}))

/**
 * Sends the queue in `body`, and answers with the records numbered after `body.since`.
 * @effects calls the server
 */
export async function pull(
  base: string,
  token: string,
  body: SyncBody,
): Promise<Result<Answer, ApiError>> {
  const answer = await call(base, "/sync", token, body)
  if (!answer.ok) return answer
  const decoded = decodeAnswer(answer.value)
  return decoded.ok ? decoded : err("server")
}

/**
 * The products of a chain's store that match `q`, with their prices today. A store that does not
 * answer is a server error.
 * @effects calls the server
 */
export async function searchChain(
  base: string,
  token: string,
  chain: Chain,
  q: string,
): Promise<Result<readonly ChainItem[], ApiError>> {
  const answer = await call(base, "/chain/search", token, { chain, q })
  if (!answer.ok) return answer
  const found = decodeFound(answer.value)
  return found.ok ? found : err("server")
}

/**
 * The last price the server has of each product. One it never fetched is left out, and comes at a
 * later call.
 * @effects calls the server
 */
export async function chainPrices(
  base: string,
  token: string,
  products: readonly WantedProduct[],
): Promise<Result<readonly ChainPrice[], ApiError>> {
  const answer = await call(base, "/chain/prices", token, { products })
  if (!answer.ok) return answer
  const prices = decodeChainPrices(answer.value)
  return prices.ok ? prices : err("server")
}

/**
 * The discounts the server last read from the chains' sites, by id (A52). The first call of a
 * month has none, and the server reads them within the minute.
 * @effects calls the server
 */
export async function chainDiscounts(
  base: string,
  token: string,
): Promise<Result<Plan["chainDiscounts"], ApiError>> {
  const answer = await call(base, "/chain/discounts", token, {})
  if (!answer.ok) return answer
  const read = decodeChainDiscounts(answer.value)
  return read instanceof Bad ? err("server") : ok(read)
}
