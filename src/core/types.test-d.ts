// Planted cases for what the types promise. If a promise loosens, the directive
// below it has nothing left to expect and tsc fails.
import { err, type Result } from "./result"

export function listedFailure(): Result<number, "expired"> {
  return err("expired")
}

export function unlistedFailure(): Result<number, "expired"> {
  // @ts-expect-error planted: a failure missing from the function's list does not compile.
  return err("unknown-recipe")
}
