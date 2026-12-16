// The table ships as a generated file, and a row it cannot read would leave a food out in silence.
import { expect, test } from "vitest"
import { TABLE, TABLE_ROWS } from "./composition"

test("every row the generator wrote decodes, each id once", () => {
  expect(TABLE).toHaveLength(TABLE_ROWS)
  expect(new Set(TABLE.map((f) => f.id)).size).toBe(TABLE_ROWS)
})
