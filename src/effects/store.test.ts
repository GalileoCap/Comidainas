// The catalogue's sample stays in place while the sync runs beside it: a plan the server hands
// back never replaces it.
import { expect, test, vi } from "vitest"
import { emptyPlan } from "@/core/model"
import { adopt, currentPlan, startSandbox } from "./store"

vi.mock("idb-keyval", () => ({ get: async () => undefined, set: async () => undefined }))

test("a plan the sync adopts leaves the sandbox's sample as it is", () => {
  const sample = { ...emptyPlan("sample"), extraTrip: 1234 }
  startSandbox(sample)
  adopt(emptyPlan("synced"))
  expect(currentPlan().device).toBe("sample")
})
