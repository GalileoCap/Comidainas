// The plan's copy in IndexedDB, written in the same shape as the exported file (A3).
import { get, set } from "idb-keyval"
import { type DecodeError, decodeExport, exportPlan } from "@/core/document"
import type { Plan } from "@/core/model"
import { err, ok, type Result } from "@/core/result"

const KEY = "plan"
/** Where a stored plan that cannot be read is kept, so the next save does not overwrite it. */
const UNREADABLE_KEY = "plan-unreadable"

export type LoadProblem =
  { readonly kind: "unavailable" } | { readonly kind: "unreadable"; readonly error: DecodeError }

/**
 * The stored plan, or null on the first visit. One that does not decode is copied aside under
 * `plan-unreadable` and reported, so nothing the owner had is lost.
 * @effects reads and writes IndexedDB
 */
export async function loadPlan(): Promise<Result<Plan | null, LoadProblem>> {
  let raw: unknown
  try {
    raw = await get(KEY)
  } catch {
    return err({ kind: "unavailable" })
  }
  if (raw === undefined) return ok(null)
  const decoded = decodeExport(raw)
  if (decoded.ok) return ok(decoded.value)
  try {
    await set(UNREADABLE_KEY, raw)
  } catch {
    return err({ kind: "unavailable" })
  }
  return err({ kind: "unreadable", error: decoded.error })
}

/**
 * @effects writes IndexedDB
 */
export async function savePlan(plan: Plan): Promise<Result<null, "unavailable">> {
  try {
    await set(KEY, exportPlan(plan))
    return ok(null)
  } catch {
    return err("unavailable")
  }
}
