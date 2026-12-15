// A button that shows what is chosen and opens a list of boxes, which stays open while ticking.
import { ChevronDownIcon } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { type Option, PlainButton } from "./controls"

export function MultiSelect({
  options,
  chosen,
  onChosen,
  empty,
  summary,
  label,
}: {
  readonly options: readonly Option[]
  readonly chosen: readonly string[]
  readonly onChosen: (values: readonly string[]) => void
  /** What the button says when nothing is chosen. */
  readonly empty: string
  /** What the button says instead of the names chosen. */
  readonly summary?: string
  readonly label: string
}) {
  const names = options.filter(([v]) => chosen.includes(v)).map(([, t]) => t)
  const text = summary === undefined ? names.join(", ") || empty : summary
  const toggle = (v: string): void =>
    onChosen(chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v])
  return (
    <Popover>
      <PopoverTrigger asChild>
        <PlainButton
          aria-label={label}
          className="inline-flex max-w-60 items-center gap-1.5 rounded-md border bg-background py-0.5 pr-1.5 pl-2.5 text-foreground aria-expanded:border-primary"
        >
          <span className="truncate">{text}</span>
          <ChevronDownIcon className="size-3.5 shrink-0 opacity-60" />
        </PlainButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-72 w-auto min-w-52 gap-0 overflow-auto p-1">
        {options.length === 0 && (
          <span className="px-2 py-1 text-muted-foreground">Nada para elegir</span>
        )}
        {options.map(([v, t]) => (
          <label
            key={v}
            className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 whitespace-nowrap hover:bg-muted"
          >
            <Checkbox checked={chosen.includes(v)} onCheckedChange={() => toggle(v)} />
            {t}
          </label>
        ))}
      </PopoverContent>
    </Popover>
  )
}
