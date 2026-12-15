// The surfaces that sit on the page: a card, a banner that asks for something, a pill, a tag.

import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/cn"
import { type Act, ActButton } from "./layout"
import { ACCENTED } from "./shared-looks"

/** What a card is about: a plain one, the cooking, something missing, a meal eaten out, a note. */
export type CardTone = "plain" | "cook" | "short" | "out" | "muted"

const CARD_TONE: Readonly<Record<CardTone, string>> = {
  plain: "bg-card",
  cook: "border-cook-line bg-cook",
  short: "border-bad/30 bg-bad-soft",
  out: "bg-muted/60",
  muted: "border-transparent bg-muted",
}

/**
 * A card's classes, for a component that is a card and something else at once (a menu's anchor).
 * `big` is a card of Hoy; `lifts` darkens its border under the pointer, for one that opens.
 */
export const cardClass = ({
  tone = "plain",
  big,
  lifts,
  wide,
}: {
  readonly tone?: CardTone | undefined
  readonly big?: boolean | undefined
  readonly lifts?: boolean
  readonly wide?: boolean | undefined
}): string =>
  cn(
    "min-w-0 rounded-xl border",
    big ? "px-5.5 pt-4.5 pb-5" : "px-3.5 pt-2.5 pb-3",
    CARD_TONE[tone],
    lifts && "hover:border-foreground/25",
    wide && "md:col-span-2",
  )

export function Card({
  tone,
  big,
  wide,
  children,
}: {
  readonly tone?: CardTone | undefined
  readonly big?: boolean | undefined
  /** Both columns of a `Grid`. */
  readonly wide?: boolean | undefined
  readonly children: ReactNode
}) {
  return <section className={cardClass({ tone, big, wide })}>{children}</section>
}

/** A card's heading: an icon, a name, and what goes after it on the line. */
export function CardLabel({
  icon: Icon,
  cook,
  children,
}: {
  readonly icon: LucideIcon
  readonly cook?: boolean
  readonly children: ReactNode
}) {
  return (
    <h3
      className={cn(
        "flex items-center gap-1.5 text-sm font-semibold [&>svg]:size-4",
        cook ? "text-cook-ink" : "text-muted-foreground [&>svg]:text-primary",
      )}
    >
      <Icon />
      {children}
    </h3>
  )
}

/** A strip that asks for something, with the acts that answer it: wine for what lacks, red for a danger. */
export function Banner({
  tone = "ask",
  icon: Icon,
  acts,
  children,
}: {
  readonly tone?: "ask" | "danger"
  readonly icon?: LucideIcon
  readonly acts?: readonly Act[]
  readonly children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 [&>svg]:size-4.5",
        tone === "ask" ? "bg-primary-soft" : "bg-bad-soft",
      )}
    >
      {Icon && <Icon />}
      <span className="flex-1">{children}</span>
      {acts?.map((a) => (
        <ActButton key={a.label} act={a} />
      ))}
    </div>
  )
}

/** The line across the top of the screen when saving fails. */
export function Problem({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 bg-bad-soft px-4 py-2 text-bad">
      {children}
    </div>
  )
}

/** A small rounded label, as the cart of a day. `done` grays it. */
export const pillClass = ({ done }: { readonly done?: boolean }): string =>
  cn(
    "inline-flex items-center gap-1.5 self-start rounded-full border bg-card px-2.75 py-0.5 text-small whitespace-nowrap hover:border-primary [&>svg]:size-4",
    done && "text-muted-foreground",
  )

/** A word stuck to a name, such as an ingredient still incomplete. */
export function Tag({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <span
      title={title}
      className="ml-1.5 rounded-sm bg-cook-line px-1.25 text-xs whitespace-nowrap text-cook-ink"
    >
      {children}
    </span>
  )
}

/** A number in a circle: a step's place, in its recipe's color when `tinted`, else the wine. */
export function StepNumber({ n, tinted }: { readonly n: number; readonly tinted?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
        tinted
          ? "bg-[color-mix(in_srgb,var(--c)_18%,var(--background))] text-[color-mix(in_srgb,var(--c)_70%,var(--foreground))]"
          : ACCENTED,
      )}
    >
      {n}
    </span>
  )
}
