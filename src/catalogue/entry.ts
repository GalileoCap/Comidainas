// What a catalogue entry says about the component beside it (A23). An entry lives in
// `<name>.catalog.tsx` next to what it shows and exports `entry`; the registry finds it by its
// file name, so no list names it.
import type { ComponentType } from "react"

/** One state of the thing, drawn live with the sample plan, which it can change. */
export type Variant = {
  readonly name: string
  /** When a screen draws it like this. */
  readonly about: string
  readonly draw: ComponentType
  /** A piece fixed to the screen, drawn in a tall box that holds it. */
  readonly tall?: boolean
}

/**
 * `layout` frames a screen, `standard` is a piece any screen takes, `special` is a piece of one
 * screen's domain, built on the standard ones.
 */
export type Tier = "layout" | "standard" | "special"

export type Entry = {
  readonly tier: Tier
  readonly name: string
  /** When a screen takes it, and when it does not. */
  readonly use: string
  readonly variants: readonly Variant[]
}

export const TIERS: readonly Tier[] = ["layout", "standard", "special"]

export const TIER_NAMES: Readonly<Record<Tier, string>> = {
  layout: "Layout",
  standard: "Estándar",
  special: "Especiales",
}
