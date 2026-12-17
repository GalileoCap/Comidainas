// A device's copy of its plan's records: what it holds, what it still owes the server, and how far
// it has read the server's records (A45, docs/plan-sync.md).
import type { Plan } from "./model"
import { err, ok, type Result } from "./result"
import {
  changes,
  FIRST_STAMP,
  type Millis,
  newer,
  nextStamp,
  type Stamp,
  type Stored,
} from "./sync"

export type Replica = {
  /** The token that opens the plan on the server. */
  readonly token: string
  /** Every record this device knows, its own changes included. */
  readonly records: Readonly<Record<string, Stored>>
  /** This device's changes the server has not acknowledged, by key. */
  readonly queue: Readonly<Record<string, Stored>>
  /** The latest stamp this device made or saw, which its next stamp comes after. */
  readonly last: Stamp
  /** The number of the last record the server sent. */
  readonly upTo: number
}

/** What the server answers to a sync: the records after `upTo` it was asked for, and whether more remain. */
export type Answer = {
  readonly records: readonly Stored[]
  readonly upTo: number
  readonly more: boolean
}

/** The body of a sync request: the queue, and the last record number seen. */
export type SyncBody = { readonly since: number; readonly changes: readonly Stored[] }

/** The replica of a plan this device opens with `token`, before it has read anything. */
export const newReplica = (token: string): Replica => ({
  token,
  records: {},
  queue: {},
  last: FIRST_STAMP,
  upTo: 0,
})

/** The replica after an edit on this device from `before` to `after`: each changed record is stamped, held and queued. */
export function edited(r: Replica, before: Plan, after: Plan, now: Millis): Replica {
  const records = { ...r.records }
  const queue = { ...r.queue }
  let last = r.last
  for (const c of changes(before, after)) {
    last = nextStamp(last, now, after.device)
    const stored: Stored = { ...c, stamp: last }
    records[c.key] = stored
    queue[c.key] = stored
  }
  return { ...r, records, queue, last }
}

export const syncBody = (r: Replica): SyncBody => ({
  since: r.upTo,
  changes: Object.values(r.queue),
})

/**
 * The replica after the server answered a sync that sent `sent`. A record that came keeps the
 * newer version, and a queued change that changed again while the request was out stays queued.
 * When the server's numbers went back, it lost records, as after its database comes back from a
 * backup, and every record this device holds goes in the queue again. The server keeps the newer
 * version of each, so sending one it has changes nothing.
 */
export function answered(r: Replica, sent: readonly Stored[], answer: Answer): Replica {
  const records = { ...r.records }
  let last = r.last
  for (const came of answer.records) {
    records[came.key] = newer(records[came.key], came)
    if (came.stamp > last) last = came.stamp
  }
  if (answer.upTo < r.upTo) return { ...r, records, queue: records, last, upTo: answer.upTo }
  const queue = { ...r.queue }
  for (const s of sent) if (queue[s.key]?.stamp === s.stamp) delete queue[s.key]
  return { ...r, records, queue, last, upTo: answer.upTo }
}

const isObject = (x: unknown): x is Readonly<Record<string, unknown>> =>
  typeof x === "object" && x !== null && !Array.isArray(x)

const STAMP = /^\d{13}\.\d{6}\.[a-z0-9]*$/

const isStamp = (x: unknown): x is Stamp => typeof x === "string" && STAMP.test(x)

function storedOf(x: unknown): Stored | null {
  if (!isObject(x)) return null
  const { key, value, deleted, stamp } = x
  if (typeof key !== "string" || typeof deleted !== "boolean" || !isStamp(stamp)) return null
  return { key, value, deleted, stamp }
}

function storedList(x: unknown): readonly Stored[] | null {
  if (!Array.isArray(x)) return null
  const out: Stored[] = []
  for (const item of x) {
    const s = storedOf(item)
    if (s === null) return null
    out.push(s)
  }
  return out
}

const isCount = (x: unknown): x is number =>
  typeof x === "number" && Number.isSafeInteger(x) && x >= 0

/** The server's answer to a sync, if `raw` has its shape. */
export function decodeAnswer(raw: unknown): Result<Answer, "malformed"> {
  if (!isObject(raw)) return err("malformed")
  const records = storedList(raw["records"])
  const { upTo, more } = raw
  if (records === null || !isCount(upTo) || typeof more !== "boolean") return err("malformed")
  return ok({ records, upTo, more })
}

const byKey = (list: readonly Stored[]): Record<string, Stored> =>
  Object.fromEntries(list.map((s) => [s.key, s]))

/** The replica as IndexedDB keeps it: its maps as lists. */
export const storedReplica = (r: Replica) => ({
  ...r,
  records: Object.values(r.records),
  queue: Object.values(r.queue),
})

/** The replica IndexedDB kept, if `raw` has its shape. */
export function decodeReplica(raw: unknown): Result<Replica, "malformed"> {
  if (!isObject(raw)) return err("malformed")
  const { token, last, upTo } = raw
  const records = storedList(raw["records"])
  const queue = storedList(raw["queue"])
  if (typeof token !== "string" || !isStamp(last) || !isCount(upTo)) return err("malformed")
  if (records === null || queue === null) return err("malformed")
  return ok({ token, records: byKey(records), queue: byKey(queue), last, upTo })
}

/** The token in the server's answer to creating a plan or replacing its token. */
export function decodeToken(raw: unknown): Result<string, "malformed"> {
  if (!isObject(raw)) return err("malformed")
  const { token } = raw
  return typeof token === "string" ? ok(token) : err("malformed")
}
