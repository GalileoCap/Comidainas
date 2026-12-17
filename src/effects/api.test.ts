// The app and the server agree (A45): two devices that change the plan apart reach the same plan
// through the real server, and a token the server replaced opens nothing.
import { describe, expect, inject, test } from "vitest"
import { emptyPlan, type Plan } from "@/core/model"
import { answered, edited, newReplica, type Replica, syncBody } from "@/core/replica"
import { millis, planFrom } from "@/core/sync"
import { createPlan, pull, rotateToken } from "./api"

const API = inject("api")

/** One sync of `r`, page after page, as `src/effects/sync.ts` does it. */
async function synced(r: Replica): Promise<Replica> {
  for (let at = r; ; ) {
    const body = syncBody(at)
    const got = await pull(API, at.token, body)
    if (!got.ok) return expect.unreachable(got.error)
    at = answered(at, body.changes, got.value)
    if (!got.value.more) return at
  }
}

const planOf = (r: Replica, device: string): Plan => {
  const built = planFrom(r.records, device, 0)
  if (!built.ok) return expect.unreachable(JSON.stringify(built.error))
  return built.value
}

async function opened(): Promise<string> {
  const token = await createPlan(API)
  if (!token.ok) return expect.unreachable(token.error)
  return token.value
}

describe("sync through the server", () => {
  test("two devices that change the plan apart end with the same plan", async () => {
    const token = await opened()
    const aEmpty = emptyPlan("a")
    const a1: Plan = { ...aEmpty, utensils: ["olla"] }
    let a = await synced(edited(newReplica(token), aEmpty, a1, millis(1000)))

    let b = await synced(newReplica(token))
    const b0 = planOf(b, "b")
    expect(b0).toEqual({ ...a1, device: "b" })

    const a2: Plan = { ...a1, utensils: ["olla", "sartén"] }
    a = edited(a, a1, a2, millis(2000))
    const b1: Plan = { ...b0, noShopWeekdays: [0] }
    b = edited(b, b0, b1, millis(1500))
    a = await synced(a)
    b = await synced(b)
    a = await synced(a)

    const both = { ...a2, noShopWeekdays: [0] }
    expect(planOf(a, "a")).toEqual(both)
    expect(planOf(b, "b")).toEqual({ ...both, device: "b" })
    expect(Object.keys(a.queue)).toEqual([])
  })

  test("a replaced token opens nothing, and the new one opens the plan", async () => {
    const token = await opened()
    const fresh = await rotateToken(API, token)
    if (!fresh.ok) return expect.unreachable(fresh.error)
    expect(await pull(API, token, { since: 0, changes: [] })).toEqual({
      ok: false,
      error: "unauthorized",
    })
    expect((await pull(API, fresh.value, { since: 0, changes: [] })).ok).toBe(true)
  })
})
