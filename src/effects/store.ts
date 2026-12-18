// The plan in memory, its history for undo and redo, and its copy in IndexedDB. Every change goes
// through `act`, which shares the plates out again and saves.
import { useSyncExternalStore } from "react"
import { emptyPlan, type Plan } from "@/core/model"
import { share } from "@/core/share"
import { newDeviceId } from "./device"
import { type LoadProblem, loadPlan, savePlan } from "./storage"

/** A message at the bottom of the screen, with Deshacer when the change can be undone. */
export type Notice = { readonly id: number; readonly text: string; readonly undo: boolean }

export type Store = {
  readonly status: "loading" | "ready"
  readonly plan: Plan
  readonly past: readonly Plan[]
  readonly future: readonly Plan[]
  readonly notice: Notice | null
  /** Why the stored plan was not read, shown until the owner changes something. */
  readonly loadProblem: LoadProblem | null
  /** Set when the last save failed: the plan lives only in this tab until one succeeds. */
  readonly unsaved: boolean
}

/** How many changes undo goes back through. */
const HISTORY = 100
/** How long a notice stays on screen. */
const NOTICE_MS = 4000

/** The plan held while the stored one loads. Nothing is shown of it, and loading replaces it. */
const LOADING_PLAN = emptyPlan("cargando")

let state: Store = {
  status: "loading",
  plan: LOADING_PLAN,
  past: [],
  future: [],
  notice: null,
  loadProblem: null,
  unsaved: false,
}
const listeners = new Set<() => void>()
/** Set by the catalogue: the plan is a sample, and nothing is read from or written to IndexedDB. */
let sandboxed = false
let noticeTimer: ReturnType<typeof setTimeout> | undefined
let noticeSeq = 0

function publish(next: Store): void {
  state = next
  for (const l of listeners) l()
}

async function persist(plan: Plan): Promise<void> {
  if (sandboxed) return
  const saved = await savePlan(plan)
  if (saved.ok === state.unsaved) publish({ ...state, unsaved: !saved.ok })
}

/** Told of every change made on this device, with the plan before and after it. */
type CommitListener = (before: Plan, after: Plan) => void
const commitListeners = new Set<CommitListener>()

/** Those told of every change of the plan, this device's or another's. */
const changeListeners = new Set<CommitListener>()

/** Move to `plan` with `past` and `future` as given, and save it. */
function commit(plan: Plan, past: readonly Plan[], future: readonly Plan[]): void {
  const before = state.plan
  publish({ ...state, plan, past, future, loadProblem: null })
  void persist(plan)
  if (sandboxed) return
  for (const l of commitListeners) l(before, plan)
  for (const l of changeListeners) l(before, plan)
}

/**
 * Calls `l` after every change made on this device, until the returned function is called.
 * @effects writes the store
 */
export function onCommit(l: CommitListener): () => void {
  commitListeners.add(l)
  return () => commitListeners.delete(l)
}

/**
 * Calls `l` after every change of the plan, made here or taken from another device, until the
 * returned function is called.
 * @effects writes the store
 */
export function onChange(l: CommitListener): () => void {
  changeListeners.add(l)
  return () => changeListeners.delete(l)
}

/**
 * The plan now, for code that runs outside a render.
 * @effects reads the store
 */
export const currentPlan = (): Plan => state.plan

/**
 * Put in place the plan another device's changes made, and save it. The history goes, because
 * undoing a step from before them would undo them too. In the catalogue the sample stays.
 * @effects writes the store and IndexedDB
 */
export function adopt(plan: Plan): void {
  if (sandboxed) return
  const next = share(plan)
  const before = state.plan
  if (JSON.stringify(next) === JSON.stringify(before)) return
  publish({ ...state, plan: next, past: [], future: [], loadProblem: null })
  void persist(next)
  for (const l of changeListeners) l(before, next)
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = (): Store => state

/**
 * The store, rendered again on every change.
 * @effects reads the store
 */
export const useStore = (): Store => useSyncExternalStore(subscribe, snapshot)

/**
 * Read the stored plan once, at start.
 * @effects reads IndexedDB, draws randomness, writes the store
 */
export async function startStore(): Promise<void> {
  if (sandboxed) return
  const loaded = await loadPlan()
  // The catalogue may have taken the store while IndexedDB was read.
  if (sandboxed) return
  const stored = loaded.ok ? loaded.value : null
  // A plan stored before devices had ids decodes with an empty one.
  const own = stored?.device === "" ? { ...stored, device: newDeviceId() } : stored
  publish({
    ...state,
    status: "ready",
    plan: own ? share(own) : emptyPlan(newDeviceId()),
    loadProblem: loaded.ok ? null : loaded.error,
  })
}

/**
 * Hold `plan` in memory only, for the catalogue, so pressing a piece there changes the sample and
 * never the stored plan. It lasts until the page loads again.
 * @effects writes the store
 */
export function startSandbox(plan: Plan): void {
  sandboxed = true
  publish({ ...state, status: "ready", plan: share(plan) })
}

/**
 * Apply an edit from the core, share the plates out again, keep the plan before it for undo, and
 * save. An edit that changes nothing leaves no step in the history.
 * @effects writes the store and IndexedDB
 */
export function act(edit: (plan: Plan) => Plan, notice?: string): void {
  const next = share(edit(state.plan))
  if (JSON.stringify(next) === JSON.stringify(state.plan)) return
  commit(next, [...state.past, state.plan].slice(-HISTORY), [])
  if (notice !== undefined) notify(notice, true)
}

/**
 * Put a plan in place of the current one, as importing a file does. It can be undone.
 * @effects writes the store and IndexedDB
 */
export function replace(plan: Plan, notice: string): void {
  commit(share(plan), [...state.past, state.plan].slice(-HISTORY), [])
  notify(notice, true)
}

/**
 * @effects writes the store and IndexedDB
 */
export function undo(): void {
  const previous = state.past.at(-1)
  if (!previous) return
  commit(previous, state.past.slice(0, -1), [state.plan, ...state.future])
  dismiss()
}

/**
 * @effects writes the store and IndexedDB
 */
export function redo(): void {
  const following = state.future[0]
  if (!following) return
  commit(following, [...state.past, state.plan], state.future.slice(1))
}

/**
 * Show a message for a few seconds.
 * @effects writes the store, sets a timer
 */
export function notify(text: string, undoable = false): void {
  clearTimeout(noticeTimer)
  noticeSeq += 1
  publish({ ...state, notice: { id: noticeSeq, text, undo: undoable } })
  noticeTimer = setTimeout(dismiss, NOTICE_MS)
}

/**
 * @effects writes the store
 */
export function dismiss(): void {
  clearTimeout(noticeTimer)
  if (state.notice) publish({ ...state, notice: null })
}
