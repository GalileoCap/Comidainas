// A native checkbox in the theme's color. It replaces Radix's, which weighed 6 kB gzipped in the
// first load for the same behaviour (C1, liviana), and keeps its `onCheckedChange`.

import type * as React from "react"
import { cn } from "@/lib/cn"

function Checkbox({
  className,
  checked,
  onCheckedChange,
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "checked" | "onChange"> & {
  readonly checked: boolean
  readonly onCheckedChange: (checked: boolean) => void
}) {
  return (
    <input
      type="checkbox"
      data-slot="checkbox"
      checked={checked}
      onChange={(e) => onCheckedChange(e.currentTarget.checked)}
      className={cn("size-4 shrink-0 cursor-pointer accent-primary", className)}
      {...props}
    />
  )
}

export { Checkbox }
