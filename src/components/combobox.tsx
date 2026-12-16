// A select whose options are filtered by typing, one value or several. The list under the filter
// is shared: arrows move through it, Enter takes the marked option, and the last line can create.
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/cn"
import { type Option, PlainButton } from "./controls"
import { ICON } from "./shared-looks"

/** The last line of the list, which makes a new value from what was typed. */
export type Create = {
  /** What the line says for the text typed. */
  readonly text: (typed: string) => string
  readonly onCreate: (typed: string) => void
}

/** The look of the closed field: a select's border and height. */
const FIELD =
  "flex min-h-8 min-w-0 items-center gap-1 rounded-lg border border-input bg-card text-body aria-expanded:border-ring"

/** What the closed field says, cut short when it does not fit. */
const SAYS = "flex-1 truncate"

const fold = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

function OptionList({
  options,
  isChosen,
  onPick,
  create,
  label,
}: {
  readonly options: readonly Option[]
  readonly isChosen: (v: string) => boolean
  readonly onPick: (v: string) => void
  readonly create: Create | undefined
  readonly label: string
}) {
  const [typed, setTyped] = useState("")
  const [mark, setMark] = useState(0)
  const q = fold(typed.trim())
  const found = options.filter(([, t]) => fold(t).includes(q))
  const creating =
    create !== undefined && q !== "" && !options.some(([, t]) => fold(t) === q) ? create : undefined
  const lines = found.length + (creating ? 1 : 0)
  const take = (k: number): void => {
    const o = found[k]
    if (o) onPick(o[0])
    else if (creating) creating.onCreate(typed.trim())
  }
  const at = Math.min(mark, lines - 1)
  return (
    <>
      <Input
        value={typed}
        placeholder="Buscar"
        aria-label={`${label}: buscar`}
        onChange={(e) => {
          setTyped(e.currentTarget.value)
          setMark(0)
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setMark((at + 1) % Math.max(lines, 1))
          else if (e.key === "ArrowUp") setMark((at - 1 + lines) % Math.max(lines, 1))
          else if (e.key === "Enter" && lines > 0) take(at)
          else return
          e.preventDefault()
        }}
      />
      <div className="relative max-h-64 overflow-auto">
        {lines === 0 && <span className="block px-2 py-1 text-muted-foreground">Nada</span>}
        {found.map(([v, t], k) => (
          <PlainButton
            key={v}
            aria-pressed={isChosen(v)}
            tabIndex={-1}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-1",
              k === at && "bg-muted",
            )}
            onMouseEnter={() => setMark(k)}
            onClick={() => take(k)}
          >
            <CheckIcon className={cn(ICON, !isChosen(v) && "invisible")} />
            {t}
          </PlainButton>
        ))}
        {creating && (
          <PlainButton
            tabIndex={-1}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-1 text-primary",
              at === found.length && "bg-muted",
            )}
            onMouseEnter={() => setMark(found.length)}
            onClick={() => take(found.length)}
          >
            <PlusIcon className={ICON} />
            {creating.text(typed.trim())}
          </PlainButton>
        )}
      </div>
    </>
  )
}

const LIST = "w-auto max-w-80 min-w-(--radix-popover-trigger-width) gap-1.5 p-1.5"

/**
 * One value from a list, filtered as it is typed, a combobox. With `create`, text no option
 * matches makes a new value.
 */
export function Combobox({
  value,
  options,
  onValue,
  create,
  placeholder,
  label,
  className,
}: {
  readonly value: string
  readonly options: readonly Option[]
  readonly onValue: (v: string) => void
  readonly create?: Create
  /** What the field says when the value is none of the options. */
  readonly placeholder: string
  readonly label: string
  readonly className?: string
}) {
  const [open, setOpen] = useState(false)
  const shown = options.find(([v]) => v === value)?.[1]
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <PlainButton aria-label={label} className={cn(FIELD, "pr-2 pl-2.5", className)}>
          <span className={cn(SAYS, shown === undefined && "text-muted-foreground")}>
            {shown ?? placeholder}
          </span>
          <ChevronDownIcon className={cn(ICON, "text-muted-foreground")} />
        </PlainButton>
      </PopoverTrigger>
      <PopoverContent align="start" className={LIST}>
        <OptionList
          options={options}
          label={label}
          isChosen={(v) => v === value}
          onPick={(v) => {
            onValue(v)
            setOpen(false)
          }}
          create={
            create && {
              text: create.text,
              onCreate: (typed) => {
                create.onCreate(typed)
                setOpen(false)
              },
            }
          }
        />
      </PopoverContent>
    </Popover>
  )
}

/** Several values from a list: each chosen one is a tag in the field, and the list stays open. */
export function MultiSelect({
  options,
  chosen,
  onChosen,
  empty,
  label,
  className,
}: {
  readonly options: readonly Option[]
  readonly chosen: readonly string[]
  readonly onChosen: (values: readonly string[]) => void
  /** What the field says when nothing is chosen. */
  readonly empty: string
  readonly label: string
  readonly className?: string
}) {
  const toggle = (v: string): void =>
    onChosen(chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v])
  const tags = options.filter(([v]) => chosen.includes(v))
  return (
    <Popover>
      <PopoverAnchor asChild>
        <div className={cn(FIELD, "flex-wrap py-0.5 pr-1 pl-1", className)}>
          {tags.map(([v, t]) => (
            <span
              key={v}
              className="inline-flex max-w-48 items-center gap-0.5 rounded-md bg-muted py-0.5 pr-0.5 pl-1.5 text-small"
            >
              <span className="truncate">{t}</span>
              <PlainButton
                aria-label={`Sacar ${t}`}
                className="rounded-sm text-muted-foreground hover:text-foreground"
                onClick={() => toggle(v)}
              >
                <XIcon className="size-3.5" />
              </PlainButton>
            </span>
          ))}
          <PopoverTrigger asChild>
            <PlainButton
              aria-label={label}
              className="flex min-w-6 flex-1 items-center justify-end gap-1 self-stretch pl-1 text-muted-foreground"
            >
              {tags.length === 0 && <span className={SAYS}>{empty}</span>}
              <ChevronDownIcon className={ICON} />
            </PlainButton>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent align="start" className={LIST}>
        <OptionList
          options={options}
          label={label}
          isChosen={(v) => chosen.includes(v)}
          onPick={toggle}
          create={undefined}
        />
      </PopoverContent>
    </Popover>
  )
}
