// Sync with the server (A45, docs/plan-sync.md): every change made here is stamped and queued,
// and the app sends the queue and reads what the other devices changed when it opens, when the
// network comes back, when it comes back to the front, and a few seconds after each change.
import { useSyncExternalStore } from "react"
import { emptyPlan, type Plan } from "@/core/model"
import { answered, edited, newReplica, type Replica, syncBody } from "@/core/replica"
import { err, ok, type Result } from "@/core/result"
import { millis, planFrom } from "@/core/sync"
import { type ApiError, createPlan, pull, rotateToken } from "./api"
import { nowMs } from "./clock"
import { loadReplica, saveReplica } from "./storage"
import { adopt, currentPlan, onCommit } from "./store"

/** The local server while developing (`server/`, `COMIDAINAS_PORT` unset), the deployed one in the build. */
const API = import.meta.env.DEV ? "http://localhost:8787" : "https://api.comidainas.smplworks.net"
/** How long after a change the app sends it, so a burst of changes goes in one request. */
const SYNC_DELAY_MS = 3000

/**
 * Why the last sync failed: one of the server's errors, or records this version of the app cannot
 * read, which a newer version wrote.
 */
export type SyncProblem = ApiError | "outdated"

export type SyncStatus = {
  /** Whether this device has joined a plan on the server. */
  readonly joined: boolean
  readonly syncing: boolean
  /** How many changes made here the server has not acknowledged. */
  readonly pending: number
  readonly problem: SyncProblem | null
  /** When the last sync ended well, in milliseconds since the epoch. */
  readonly at: number | null
}

let replica: Replica | null = null
let status: SyncStatus = { joined: false, syncing: false, pending: 0, problem: null, at: null }
const listeners = new Set<() => void>()
let running = false
let again = false
let timer: ReturnType<typeof setTimeout> | undefined

function publish(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch }
  for (const l of listeners) l()
}

const pendingIn = (r: Replica | null): number => (r === null ? 0 : Object.keys(r.queue).length)

/** @effects writes IndexedDB and the sync status */
async function keep(r: Replica | null): Promise<void> {
  replica = r
  publish({ joined: r !== null, pending: pendingIn(r) })
  await saveReplica(r)
}

/** @effects writes the store and IndexedDB */
function adoptRecords(r: Replica): SyncProblem | null {
  const plan = currentPlan()
  const built = planFrom(r.records, plan.device, plan.seq)
  if (!built.ok) return "outdated"
  adopt(built.value)
  return null
}

/** @effects calls the server, writes IndexedDB and the sync status */
async function exchange(): Promise<SyncProblem | null> {
  for (let r = replica; r !== null; r = replica) {
    const body = syncBody(r)
    const got = await pull(API, r.token, body)
    if (!got.ok) return got.error
    if (replica === null) return null
    const next = answered(replica, body.changes, got.value)
    await keep(next)
    if (!got.value.more) return adoptRecords(next)
  }
  return null
}

/**
 * Sends what this device changed and takes what the others did. A call while one runs makes it
 * run once more when it ends.
 * @effects calls the server, writes the store, IndexedDB and the sync status
 */
export async function syncNow(): Promise<SyncProblem | null> {
  clearTimeout(timer)
  if (replica === null) return null
  if (running) {
    again = true
    return status.problem
  }
  running = true
  publish({ syncing: true })
  let problem: SyncProblem | null = null
  do {
    again = false
    problem = await exchange()
  } while (again && problem === null)
  running = false
  publish({ syncing: false, problem, at: problem === null ? nowMs() : status.at })
  return problem
}

/** @effects reads the clock, writes IndexedDB, sets a timer */
function recordEdit(before: Plan, after: Plan): void {
  if (replica === null) return
  void keep(edited(replica, before, after, millis(nowMs())))
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), SYNC_DELAY_MS)
}

/** @effects calls the server, writes the store, IndexedDB and the sync status */
const syncIfVisible = (): void => {
  if (document.visibilityState === "visible") void syncNow()
}

/** @effects calls the server, writes the store, IndexedDB and the sync status */
const syncOnline = (): void => void syncNow()

/**
 * Reads this device's replica and starts syncing: now, on every change, when the network comes
 * back and when the app comes back to the front. Runs after the stored plan is read.
 * @effects reads IndexedDB, listens to the network and the page, calls the server
 */
export async function startSync(): Promise<void> {
  const loaded = await loadReplica()
  onCommit(recordEdit)
  window.addEventListener("online", syncOnline)
  document.addEventListener("visibilitychange", syncIfVisible)
  if (!loaded.ok || loaded.value === null) return
  replica = loaded.value
  publish({ joined: true, pending: pendingIn(replica) })
  void syncNow()
}

/**
 * Makes a new plan on the server and joins it. The plan on this device is the empty one, so it
 * sends nothing. A plan that is not empty goes up as this device's changes.
 * @effects calls the server, reads the clock, writes the store, IndexedDB and the sync status
 */
export async function startPlan(): Promise<Result<null, SyncProblem>> {
  const token = await createPlan(API)
  if (!token.ok) return token
  const plan = currentPlan()
  await keep(edited(newReplica(token.value), emptyPlan(plan.device), plan, millis(nowMs())))
  const problem = await syncNow()
  return problem === null ? ok(null) : err(problem)
}

/**
 * Joins the plan `token` opens, and puts its records in place of the plan on this device. A token
 * the server refuses leaves this device as it was.
 * @effects calls the server, writes the store, IndexedDB and the sync status
 */
export async function joinPlan(token: string): Promise<Result<null, SyncProblem>> {
  await keep(newReplica(token))
  const problem = await syncNow()
  if (problem === "unauthorized") await keep(null)
  return problem === null ? ok(null) : err(problem)
}

/**
 * Gives the plan a new token. Every other device has to join again with it.
 * @effects calls the server, writes IndexedDB and the sync status
 */
export async function replaceToken(): Promise<Result<null, SyncProblem | "not-joined">> {
  if (replica === null) return err("not-joined")
  const token = await rotateToken(API, replica.token)
  if (!token.ok) return token
  await keep({ ...replica, token: token.value })
  return ok(null)
}

/**
 * Leaves the plan on the server. The plan on this device stays as it is, and syncs no more.
 * @effects writes IndexedDB and the sync status
 */
export async function leavePlan(): Promise<void> {
  clearTimeout(timer)
  await keep(null)
  publish({ problem: null, at: null })
}

/**
 * The token of the plan this device syncs, for the link that joins another device.
 * @effects reads the sync state
 */
export const planToken = (): string | null => (replica === null ? null : replica.token)

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = (): SyncStatus => status

/**
 * The sync status, rendered again when it changes.
 * @effects reads the sync status
 */
export const useSyncStatus = (): SyncStatus => useSyncExternalStore(subscribe, snapshot)
