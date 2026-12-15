// A dish with its recipe's color, and a count with the icon of what it counts.

import { type LucideIcon, MinusIcon, PlusIcon } from "lucide-react"
import { recipeById } from "@/core/batches"
import type { Plan, RecipeId } from "@/core/model"
import { cn } from "@/lib/cn"
import { tint } from "@/looks/palette"
import { PlainButton } from "./controls"

/** The name a dish shows when its recipe is missing from the plan. */
const MISSING_RECIPE = "Receta borrada"

/** A recipe's name after a dot of its color. A proposal's dot is hollow. */
export function Dish({
  plan,
  recipe,
  proposal,
  className,
}: {
  readonly plan: Plan
  readonly recipe: RecipeId
  readonly proposal?: boolean
  readonly className?: string
}) {
  const r = recipeById(plan, recipe)
  return (
    <span
      className={cn("inline-flex min-w-0 items-center gap-2", className)}
      style={tint(plan, recipe)}
    >
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          proposal ? "shadow-[inset_0_0_0_1.5px_var(--c)]" : "bg-(--c)",
        )}
      />
      <span className="min-w-0">{r ? r.name : MISSING_RECIPE}</span>
    </span>
  )
}

/** A count and its icon: plates, diners, minutes, days. */
export function Qty({
  n,
  icon: Icon,
  title,
  className,
}: {
  readonly n: number | string
  readonly icon: LucideIcon
  readonly title: string
  readonly className?: string
}) {
  return (
    <span
      title={title}
      className={cn("inline-flex items-center gap-1 text-muted-foreground tabular-nums", className)}
    >
      {n}
      <Icon className="size-4" aria-label={title} />
    </span>
  )
}

/** − n +, never below `min`. */
export function Stepper({
  value,
  min,
  label,
  onValue,
  format,
}: {
  readonly value: number
  readonly min: number
  readonly label: string
  readonly onValue: (n: number) => void
  readonly format?: (n: number) => string
}) {
  const step = "px-2 py-1 hover:bg-muted disabled:opacity-35"
  return (
    <span className="inline-flex items-center rounded-md border bg-background" title={label}>
      <PlainButton
        className={step}
        aria-label={`Menos: ${label}`}
        disabled={value <= min}
        onClick={() => onValue(value - 1)}
      >
        <MinusIcon className="size-3.5" />
      </PlainButton>
      <span className="min-w-6 text-center tabular-nums">{format ? format(value) : value}</span>
      <PlainButton className={step} aria-label={`Más: ${label}`} onClick={() => onValue(value + 1)}>
        <PlusIcon className="size-3.5" />
      </PlainButton>
    </span>
  )
}
