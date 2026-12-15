// The native controls the screens use, each wrapped once so a screen never writes one itself.

import type { LucideIcon } from "lucide-react"
import { type ComponentProps, type ReactNode, useId, useState } from "react"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/cn"

/** A button with no look of its own: a card, a row or a link that acts. */
export function PlainButton({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" className={cn("cursor-pointer text-left", className)} {...props} />
}

/** A link-styled action: blue, or gray and small with `quiet`. */
export function LinkButton({
  quiet,
  className,
  ...props
}: ComponentProps<"button"> & { readonly quiet?: boolean }) {
  return (
    <PlainButton
      className={cn(
        quiet
          ? "text-[13px] text-muted-foreground hover:text-foreground hover:underline"
          : "text-primary hover:underline",
        className,
      )}
      {...props}
    />
  )
}

/** An icon alone, with its name for screen readers and as a tooltip. */
export function IconButton({
  icon: Icon,
  label,
  className,
  ...props
}: ComponentProps<"button"> & { readonly icon: LucideIcon; readonly label: string }) {
  return (
    <PlainButton
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35",
        className,
      )}
      {...props}
    >
      <Icon className="size-4" />
    </PlainButton>
  )
}

/** A pill that is on or off, as the kind filter and the speed buttons are. */
export function Chip({
  on,
  className,
  ...props
}: ComponentProps<"button"> & { readonly on: boolean }) {
  return (
    <PlainButton
      aria-pressed={on}
      className={cn(
        "rounded-full border px-3 py-0.5 text-[13px]",
        on ? "border-foreground bg-foreground text-background" : "bg-background hover:bg-muted",
        className,
      )}
      {...props}
    />
  )
}

/**
 * A number typed in, at least `min`, whole unless `decimals`. While focused it shows what is typed,
 * blank or partial, and passes on each valid number. On leaving it shows the last one passed on.
 */
export function NumberField({
  value,
  onValue,
  min,
  label,
  decimals,
  className,
}: {
  readonly value: number
  readonly onValue: (n: number) => void
  readonly min: number
  readonly label: string
  readonly decimals?: boolean
  readonly className?: string
}) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <Input
      type="number"
      inputMode={decimals ? "decimal" : "numeric"}
      step={decimals ? "any" : 1}
      min={min}
      value={typed ?? value}
      aria-label={label}
      className={cn("h-8 w-16 px-2 tabular-nums", className)}
      onFocus={(e) => setTyped(e.currentTarget.value)}
      onBlur={() => setTyped(null)}
      onChange={(e) => {
        setTyped(e.currentTarget.value)
        const n = e.currentTarget.valueAsNumber
        if (Number.isFinite(n) && n >= min && (decimals || Number.isInteger(n))) onValue(n)
      }}
    />
  )
}

/** A line of text. `suggestions` are offered as it is typed, and any other text is taken too. */
export function TextField({
  value,
  onValue,
  suggestions,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "list"> & {
  readonly value: string
  readonly onValue: (s: string) => void
  readonly suggestions?: readonly string[]
}) {
  const list = useId()
  return (
    <>
      <Input
        value={value}
        list={suggestions && list}
        className={cn("h-8", className)}
        onChange={(e) => onValue(e.currentTarget.value)}
        {...props}
      />
      {suggestions && (
        <datalist id={list}>
          {suggestions.map((s) => (
            <option key={s} value={s} aria-label={s} />
          ))}
        </datalist>
      )}
    </>
  )
}

export function TextArea({
  value,
  onValue,
  className,
  ...props
}: Omit<ComponentProps<"textarea">, "value" | "onChange"> & {
  readonly value: string
  readonly onValue: (s: string) => void
}) {
  return (
    <Textarea
      value={value}
      className={cn("h-56 font-mono text-[13px] leading-relaxed", className)}
      onChange={(e) => onValue(e.currentTarget.value)}
      {...props}
    />
  )
}

export type Option = readonly [value: string, text: string]

export function SelectField({
  value,
  options,
  onValue,
  label,
  className,
}: {
  readonly value: string
  readonly options: readonly Option[]
  readonly onValue: (v: string) => void
  readonly label: string
  readonly className?: string
}) {
  return (
    <NativeSelect
      value={value}
      aria-label={label}
      className={className}
      onChange={(e) => onValue(e.currentTarget.value)}
    >
      {options.map(([v, t]) => (
        <NativeSelectOption key={v} value={v}>
          {t}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

/** A button that opens the file picker and hands over the file chosen. */
export function FilePicker({
  accept,
  onFile,
  children,
}: {
  readonly accept: string
  readonly onFile: (f: File) => void
  readonly children: ReactNode
}) {
  return (
    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-3.5 text-[15px] font-medium hover:bg-muted [&>svg]:size-4">
      {children}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0]
          e.currentTarget.value = ""
          if (f) onFile(f)
        }}
      />
    </label>
  )
}
