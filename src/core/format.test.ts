// The UI is in Spanish, so a decimal number reads with a comma.
import { expect, test } from "vitest"
import { amount } from "./format"

test("an amount with decimals is written with a comma: 12,6 and not 12.6", () => {
  expect(amount(12.6)).toBe("12,6")
})
