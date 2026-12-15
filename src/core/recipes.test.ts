// A step can use an ingredient that is still new in the form, and saving keeps the link: without it,
// a soak done ahead would not bring the purchase forward.
import { expect, test } from "vitest"
import { emptyPlan, ingredientId, NOT_AHEAD } from "./model"
import { NEW_INGREDIENT, NEW_RECIPE, saveRecipe } from "./recipes"

test("a step that uses a new ingredient uses the created one after saving", () => {
  const key = ingredientId("+1")
  const [id, plan] = saveRecipe(
    emptyPlan(),
    {
      ...NEW_RECIPE,
      name: "Guiso",
      ingredients: [
        { ingredient: null, key, amount: 1, proposed: { ...NEW_INGREDIENT, name: "lentejas" } },
      ],
      steps: [
        {
          text: "Remojar",
          minutes: 1,
          passive: true,
          after: "previous",
          utensils: [],
          ahead: NOT_AHEAD,
          ingredients: [key],
        },
      ],
    },
    null,
  )
  const saved = plan.recipes.find((r) => r.id === id)
  expect(saved?.steps[0]?.ingredients).toEqual([ingredientId("lentejas")])
  expect(plan.ingredients[ingredientId("lentejas")]?.name).toBe("Lentejas")
})
