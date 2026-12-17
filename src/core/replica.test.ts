// A server that lost records gets them back: once its numbers go back, as after the database
// comes back from a backup, every device sends again all it holds.
import { expect, test } from "vitest"
import { emptyPlan } from "./model"
import { answered, edited, newReplica } from "./replica"
import { millis } from "./sync"

test("a device whose server numbers went back queues every record it holds", () => {
  const before = emptyPlan("a")
  const after = { ...before, utensils: ["olla"], noShopWeekdays: [0 as const] }
  const sent = edited(newReplica("t"), before, after, millis(1000))
  const acked = answered(sent, Object.values(sent.queue), { records: [], upTo: 40, more: false })
  expect(acked.queue).toEqual({})
  const restored = answered(acked, [], { records: [], upTo: 3, more: false })
  expect(restored.queue).toEqual(sent.records)
})
