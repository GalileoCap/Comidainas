// Each recipe's color, by its place in the recipe book, carried to the classes as `--c`.
import type { CSSProperties } from "react"
import type { Plan, RecipeId } from "@/core/model"

declare module "react" {
  interface CSSProperties {
    /** The recipe color that the looks mix with `var(--c)`. */
    "--c"?: string
    /** How much of a bar is filled, as a width. */
    "--fill"?: string
  }
}

const PALETTE = [
  "#d4553a",
  "#2d8a6e",
  "#d99a1e",
  "#4a6fd1",
  "#a0597a",
  "#5d9b74",
  "#b04a86",
  "#3a86a8",
  "#7b5fb0",
] as const
const FIRST = PALETTE[0]

export const recipeColor = (plan: Plan, id: RecipeId): string => {
  const i = plan.recipes.findIndex((r) => r.id === id)
  return PALETTE[Math.max(0, i) % PALETTE.length] ?? FIRST
}

/** The style that hands a recipe's color to its classes. */
export const tint = (plan: Plan, id: RecipeId): CSSProperties => ({ "--c": recipeColor(plan, id) })

/** The app's accent, for things with no recipe. */
export const ACCENT: CSSProperties = { "--c": "var(--primary)" }
