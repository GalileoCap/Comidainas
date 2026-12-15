// A row to tick: a shopping item, something to have ready before cooking, an option of a list.

import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/cn"

export function CheckRow({
  checked,
  onToggle,
  amount,
  title,
  children,
}: {
  readonly checked: boolean
  readonly onToggle: () => void
  /** The quantity, in a column of its own before the name. */
  readonly amount?: string
  readonly title?: string
  readonly children: ReactNode
}) {
  return (
    <label
      title={title}
      className={cn(
        "flex cursor-pointer items-center gap-3 border-b py-2 break-inside-avoid last:border-b-0",
        checked && "text-muted-foreground line-through",
      )}
    >
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      {amount !== undefined && (
        <span className="w-20 shrink-0 text-right text-muted-foreground tabular-nums">
          {amount}
        </span>
      )}
      <span className="min-w-0">{children}</span>
    </label>
  )
}
