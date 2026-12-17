// What the owner had stored is never lost: a plan that cannot be read is kept aside before anything overwrites it.
import { describe, expect, test, vi } from "vitest"
import { exportPlan } from "@/core/document"
import { emptyPlan } from "@/core/model"
import { loadPlan, savePlan } from "./storage"

const db = vi.hoisted(() => new Map<string, unknown>())
vi.mock("idb-keyval", () => ({
  get: async (k: string) => db.get(k),
  set: async (k: string, v: unknown) => {
    db.set(k, v)
  },
}))

describe("the stored plan", () => {
  test("one that does not decode is copied aside and reported", async () => {
    db.clear()
    const broken = { app: "comidainas", plan: { ...emptyPlan("t"), seq: "x" } }
    db.set("plan", broken)
    expect(await loadPlan()).toEqual({
      ok: false,
      error: { kind: "unreadable", error: expect.anything() },
    })
    await savePlan(emptyPlan("t"))
    expect(db.get("plan-unreadable")).toEqual(broken)
    expect(db.get("plan")).toEqual(exportPlan(emptyPlan("t")))
  })
})
