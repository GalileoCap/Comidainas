// The native controls the screens use, each wrapped once so a screen never writes one itself.

import { type LucideIcon, SearchIcon, XIcon } from "lucide-react"
import { type ComponentProps, type ReactNode, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/cn"
import { ICON, PILL } from "./shared-looks"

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
          ? "text-small text-muted-foreground hover:text-foreground hover:underline"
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
        PILL,
        on ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted",
        className,
      )}
      {...props}
    />
  )
}

/** A pill with a cross that takes it out, as a utensil or a unit in Configuración. */
export function RemovablePill({
  children,
  label,
  onRemove,
}: {
  readonly children: ReactNode
  /** What the cross says, as "Sacar tabla". */
  readonly label: string
  readonly onRemove: () => void
}) {
  return (
    <span className={cn(PILL, "inline-flex items-center gap-1 pr-1")}>
      {children}
      <IconButton icon={XIcon} label={label} className="size-6" onClick={onRemove} />
    </span>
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

/**
 * A line of text passed on once, when the field is left or on Enter, so typing a name is one
 * change to undo. Escape puts back the value it had.
 */
export function CommitField({
  value,
  onCommit,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "onBlur" | "onFocus" | "onKeyDown"> & {
  readonly value: string
  readonly onCommit: (s: string) => void
}) {
  const [typed, setTyped] = useState<string | null>(null)
  // Escape blurs the field in the same event, before the cleared text reaches the blur handler.
  const cancelled = useRef(false)
  const commit = (): void => {
    if (!cancelled.current && typed !== null && typed !== value) onCommit(typed)
    cancelled.current = false
    setTyped(null)
  }
  return (
    <Input
      value={typed ?? value}
      className={cn("h-8", className)}
      onFocus={() => setTyped(value)}
      onChange={(e) => setTyped(e.currentTarget.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur()
        if (e.key === "Escape") {
          cancelled.current = true
          e.currentTarget.blur()
        }
      }}
      {...props}
    />
  )
}

/** A line of text, passed on as it is typed. */
export function TextField({
  value,
  onValue,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  readonly value: string
  readonly onValue: (s: string) => void
}) {
  return (
    <Input
      value={value}
      className={cn("h-8", className)}
      onChange={(e) => onValue(e.currentTarget.value)}
      {...props}
    />
  )
}

/** A search box: a magnifier and the text, Enter taking the first found when `onEnter` is given. */
export function SearchField({
  value,
  onValue,
  label,
  title,
  onEnter,
}: {
  readonly value: string
  readonly onValue: (s: string) => void
  readonly label: string
  readonly title?: string
  readonly onEnter?: (() => void) | undefined
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-card pl-2.5 text-muted-foreground focus-within:border-ring">
      <SearchIcon className={ICON} />
      <TextField
        value={value}
        onValue={onValue}
        placeholder="Buscar"
        aria-label={label}
        title={title}
        className="border-0 px-0 text-foreground shadow-none focus-visible:ring-0"
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) onEnter()
        }}
      />
    </div>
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
      className={cn("h-56 font-mono text-small leading-relaxed", className)}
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
    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3.5 text-body font-medium hover:bg-muted [&>svg]:size-4">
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
