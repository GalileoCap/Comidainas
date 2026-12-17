// A pasted step's data reads into the step, the ahead window and a spice to taste included.
import { expect, test } from "vitest"
import { emptyPlan } from "./model"
import { readRecipe } from "./recipe-text"

test("a step with data after bars and commas reads its minutes and its ahead window", () => {
  const r = readRecipe(
    "Guiso\n- comino a gusto\n1. Remojar | 1 día antes | solo\n2. Cocinar, 40 min, hasta 3 meses antes",
    emptyPlan("t"),
  )
  const [soak, cook] = r.draft.steps
  expect(soak).toMatchObject({ text: "Remojar", passive: true, ahead: { min: 1, max: 1 } })
  expect(cook).toMatchObject({ text: "Cocinar", minutes: 40, ahead: { min: 0, max: 90 } })
  expect(r.draft.ingredients[0]).toMatchObject({ ingredient: null, proposed: { spice: true } })
})
