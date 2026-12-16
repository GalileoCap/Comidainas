// The table ships as a generated file, and a row it cannot read would leave a food out in silence.
import { expect, test } from "vitest"
import { TABLE, TABLE_ROWS } from "./composition"

test("every row the generator wrote decodes, each id once", () => {
  expect(TABLE).toHaveLength(TABLE_ROWS)
  expect(new Set(TABLE.map((f) => f.id)).size).toBe(TABLE_ROWS)
})

test("the pieces the generator found reach their rows: a medium potato weighs 213 g", () => {
  expect(TABLE.find((f) => f.id === 170026)?.piece).toEqual({
    name: "una unidad mediana",
    grams: 213,
  })
})

test("a lettuce offers its head, not a medium leaf called a medium lettuce", () => {
  expect(TABLE.find((f) => f.id === 168429)?.piece).toEqual({ name: "una cabeza", grams: 163 })
})
