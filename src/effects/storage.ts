// The plan's copy in IndexedDB, written in the same shape as the exported file (A3), and this
// device's replica of the plan's records for sync (A45).
import { del, get, set } from "idb-keyval"
import { type DecodeError, decodeExport, exportPlan } from "@/core/document"
import type { Plan } from "@/core/model"
import { decodeReplica, type Replica, storedReplica } from "@/core/replica"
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

/** Where this device keeps its replica of the plan's records (A45). */
const REPLICA_KEY = "sync"

/**
 * This device's replica, or null when it has joined no plan. One that does not decode is reported.
 * @effects reads IndexedDB
 */
export async function loadReplica(): Promise<Result<Replica | null, "unavailable" | "malformed">> {
  let raw: unknown
  try {
    raw = await get(REPLICA_KEY)
  } catch {
    return err("unavailable")
  }
  return raw === undefined ? ok(null) : decodeReplica(raw)
}

/**
 * Keeps `replica`, or forgets it when null.
 * @effects writes IndexedDB
 */
export async function saveReplica(replica: Replica | null): Promise<Result<null, "unavailable">> {
  try {
    await (replica === null ? del(REPLICA_KEY) : set(REPLICA_KEY, storedReplica(replica)))
    return ok(null)
  } catch {
    return err("unavailable")
  }
}
