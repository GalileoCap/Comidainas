// The frame of every screen and the pieces that place things: a page with its header as data, its
// sections, and rows, stacks and grids whose spacing is a step of one scale.

import type { LucideIcon } from "lucide-react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/cn"
import { IconButton } from "./controls"
import { PILL } from "./shared-looks"

/** The app: the navigation beside the screen on the computer, under it on the phone. */
export function Shell({ children }: { readonly children: ReactNode }) {
  return (
    <div className="grid h-dvh grid-rows-[1fr_auto] md:grid-cols-[210px_1fr] md:grid-rows-none">
      {children}
    </div>
  )
}

/** Where the screen goes, scrolling on its own. */
export function Main({ children }: { readonly children: ReactNode }) {
  return <main className="relative min-w-0 overflow-auto">{children}</main>
}

/** The space between things, from touching to apart. */
export type Gap = "none" | "xs" | "sm" | "md" | "lg" | "xl"

const GAP: Readonly<Record<Gap, string>> = {
  none: "gap-0",
  xs: "gap-1",
  sm: "gap-1.5",
  md: "gap-2.5",
  lg: "gap-4",
  xl: "gap-7",
}

/** Things one under the other. */
export function Stack({ gap, children }: { readonly gap: Gap; readonly children: ReactNode }) {
  return <div className={cn("flex min-w-0 flex-col", GAP[gap])}>{children}</div>
}

/** Things side by side, wrapping onto a new line when they do not fit. */
export function Row({
  gap,
  align = "center",
  children,
}: {
  readonly gap: Gap
  readonly align?: "center" | "baseline" | "start"
  readonly children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap",
        GAP[gap],
        align === "center"
          ? "items-center"
          : align === "baseline"
            ? "items-baseline"
            : "items-start",
      )}
    >
      {children}
    </div>
  )
}

/** The space in a row that pushes what follows to its end. */
export function Grow() {
  return <span className="flex-1" />
}

/** One column on the phone, two on the computer; a `Card` with `wide` takes both. */
export function Grid({ children }: { readonly children: ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>
}

/** How a piece of text reads: gray beside what matters, faint when it is only a hint, wine when it is missing. */
export type Tone = "plain" | "muted" | "faint" | "bad" | "good"

const TONE: Readonly<Record<Tone, string>> = {
  plain: "",
  muted: "text-muted-foreground",
  faint: "text-muted-foreground/60",
  bad: "text-bad",
  good: "text-good",
}

/** A piece of text in a row, `small` for a line under something. */
export function Text({
  tone = "plain",
  small,
  strong,
  children,
}: {
  readonly tone?: Tone
  readonly small?: boolean
  readonly strong?: boolean
  readonly children: ReactNode
}) {
  return (
    <span className={cn(TONE[tone], small && "text-small", strong && "font-semibold")}>
      {children}
    </span>
  )
}

/** Words and the control they name on one line, as "Rinde [4] platos". */
export function Labeled({ children }: { readonly children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 [&>svg]:size-4">{children}</span>
}

/** A form of labeled lines: the labels in a column, each control beside its label. */
export function Form({ children }: { readonly children: ReactNode }) {
  return (
    <div className="grid max-w-lg grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2">
      {children}
    </div>
  )
}

/** A line of a Form: the label in gray, then its controls in a row that wraps. */
export function FormLine({
  label,
  children,
}: {
  readonly label: string
  readonly children: ReactNode
}) {
  return (
    <>
      <Text tone="muted" small>
        {label}
      </Text>
      <span className="flex flex-wrap items-center gap-1.5">{children}</span>
    </>
  )
}

/** A paragraph that explains, gray and no wider than a line reads well. */
export function Explain({ children }: { readonly children: ReactNode }) {
  return <p className="max-w-xl text-muted-foreground">{children}</p>
}

/** A word or a number after its icon. `figure` is drawn bold, between `before` and `after`. */
export type Fact = {
  readonly icon?: LucideIcon
  readonly tone?: Tone
  readonly before?: string
  readonly figure?: string
  readonly after?: string
  /** Its tooltip. */
  readonly about?: string
}

/** Facts in a line. As pills they are the week's goals; plain they are a recipe's numbers. */
export function Facts({
  facts,
  pills,
}: {
  readonly facts: readonly Fact[]
  readonly pills?: boolean
}) {
  return (
    <span className={cn("inline-flex flex-wrap items-center", pills ? "gap-1.5" : "gap-5.5")}>
      {facts.map((f) => (
        <FactText key={[f.before, f.figure, f.after].join(" ")} fact={f} pill={pills} />
      ))}
    </span>
  )
}

/** A plain fact reads gray, its figure in the text color. */
const FACT_TONE: Tone = "muted"

function FactText({ fact: f, pill }: { readonly fact: Fact; readonly pill?: boolean | undefined }) {
  const Icon = f.icon
  return (
    <span
      title={f.about}
      className={cn(
        "inline-flex items-center gap-1.5 [&>b]:font-semibold [&>b]:tabular-nums [&>svg]:size-4",
        pill
          ? cn(
              PILL,
              f.tone === "bad" ? "border-bad/30 bg-bad-soft [&>svg]:text-bad" : "[&>svg]:text-good",
            )
          : cn(TONE[f.tone ?? FACT_TONE], "[&>b]:text-foreground"),
      )}
    >
      {Icon && <Icon />}
      {f.before}
      {f.figure !== undefined && <b>{f.figure}</b>}
      {f.after}
    </span>
  )
}

/** Something the header does: a button, or a switch that stays on while what it opens is open. */
export type Act = {
  readonly label: string
  readonly icon?: LucideIcon
  readonly tone?: "primary" | "outline" | "danger"
  readonly press: () => void
  /** A switch: on or off. */
  readonly pressed?: boolean
  /** Only on the computer, where what it opens fits. */
  readonly computerOnly?: boolean
}

export function ActButton({ act: a }: { readonly act: Act }) {
  const Icon = a.icon
  return (
    <Button
      variant={a.tone === "danger" ? "destructive" : a.tone === "outline" ? "outline" : "default"}
      aria-pressed={a.pressed}
      className={cn(
        a.pressed !== undefined &&
          "aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary",
        a.computerOnly && "max-md:hidden",
      )}
      onClick={a.press}
    >
      {Icon && <Icon />}
      {a.label}
    </Button>
  )
}

/** The arrows that page through days or weeks. */
export type Paging = {
  readonly prev: string
  readonly next: string
  readonly onPrev: () => void
  readonly onNext: () => void
}

/** What heads a screen, as data: the screen draws none of it itself. */
export type Header = {
  /** The one `h1` of the screen. */
  readonly title?: string
  /** A small gray line above the title. */
  readonly eyebrow?: string
  /** Gray, beside the title. */
  readonly subtitle?: string
  readonly paging?: Paging
  /** Pills after the title, as the week's goals. */
  readonly goals?: readonly Fact[]
  /** How things stand, at the end of the line before the acts. */
  readonly status?: Fact
  readonly acts?: readonly Act[]
  /** Numbers on a line of their own, under the title. */
  readonly facts?: readonly Fact[]
}

export function PageHead({ header: h }: { readonly header: Header }) {
  return (
    <div className="flex flex-col gap-1">
      {h.eyebrow !== undefined && (
        <span className="text-small text-muted-foreground">{h.eyebrow}</span>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        {h.title !== undefined && (
          <h1 className="font-heading text-title font-semibold">{h.title}</h1>
        )}
        {h.subtitle !== undefined && <span className="text-muted-foreground">{h.subtitle}</span>}
        {h.paging && (
          <span className="flex items-center">
            <IconButton icon={ChevronLeftIcon} label={h.paging.prev} onClick={h.paging.onPrev} />
            <IconButton icon={ChevronRightIcon} label={h.paging.next} onClick={h.paging.onNext} />
          </span>
        )}
        {h.goals && h.goals.length > 0 && <Facts facts={h.goals} pills />}
        <Grow />
        {h.status && <FactText fact={h.status} />}
        {h.acts?.map((a) => (
          <ActButton key={a.label} act={a} />
        ))}
      </div>
      {h.facts && (
        <div className="mt-2.5">
          <Facts facts={h.facts} />
        </div>
      )}
    </div>
  )
}

/**
 * A screen: its header, then what it holds, spaced by the page. `wide` takes the whole width, as
 * the week does; otherwise the page is a column that reads well.
 */
export function Page({
  header,
  wide,
  children,
}: {
  readonly header: Header
  readonly wide?: boolean
  readonly children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 px-4.5 pt-7 pb-10 md:px-8",
        wide ? "md:pt-8 md:pb-12" : "mx-auto max-w-page md:pt-11 md:pb-20",
      )}
    >
      <PageHead header={header} />
      {children}
    </div>
  )
}

/** A part of a page under its heading, with a line that explains it. */
export function Section({
  title,
  explain,
  children,
}: {
  readonly title: string
  readonly explain?: ReactNode
  readonly children: ReactNode
}) {
  return (
    <section className="mt-2 flex flex-col gap-3">
      <h2 className="font-heading text-section font-semibold">{title}</h2>
      {explain !== undefined && <Explain>{explain}</Explain>}
      {children}
    </section>
  )
}
