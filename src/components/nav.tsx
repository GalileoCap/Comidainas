// The screens, with undo and redo: a sidebar on the computer, a bar at the bottom on the phone.

import {
  CalendarDaysIcon,
  CookingPotIcon,
  type LucideIcon,
  PackageIcon,
  Redo2Icon,
  SettingsIcon,
  Undo2Icon,
  UtensilsIcon,
} from "lucide-react"
import { type Route, routeHash } from "@/core/route"
import { redo, undo } from "@/effects/store"
import { cn } from "@/lib/cn"
import { IconButton } from "./controls"
import { ACCENTED } from "./shared-looks"

/** The screen open, marked in the menu. */
export const HERE = cn(ACCENTED, "font-semibold")

type Item = {
  readonly to: Route
  readonly text: string
  readonly icon: LucideIcon
  readonly here: (r: Route) => boolean
}

const ITEMS: readonly Item[] = [
  {
    to: { screen: "today", day: null },
    text: "Hoy",
    icon: CalendarDaysIcon,
    here: (r) => r.screen === "today",
  },
  {
    to: { screen: "week", start: null },
    text: "Semana",
    icon: UtensilsIcon,
    here: (r) => r.screen === "week",
  },
  {
    to: { screen: "recipes", recipe: null },
    text: "Recetas",
    icon: CookingPotIcon,
    here: (r) => r.screen === "recipes" || r.screen === "recipe-edit",
  },
  {
    to: { screen: "pantry" },
    text: "Despensa",
    icon: PackageIcon,
    here: (r) => r.screen === "pantry",
  },
  {
    to: { screen: "settings", tab: null },
    text: "Configuración",
    icon: SettingsIcon,
    here: (r) => r.screen === "settings",
  },
]

export function Nav({
  route,
  holes,
  canUndo,
  canRedo,
}: {
  readonly route: Route
  /** Meals from today to the end of the week with fewer plates than diners. */
  readonly holes: number
  readonly canUndo: boolean
  readonly canRedo: boolean
}) {
  return (
    <nav className="order-2 flex items-center justify-around border-t bg-muted p-1.5 md:order-none md:block md:border-t-0 md:border-r md:px-3 md:py-6">
      <div className="hidden items-center gap-2 px-2 pb-5 font-heading text-lg font-semibold text-primary md:flex">
        {/* The favicon as a mask, so the seal takes the theme's wine. */}
        <span aria-hidden className="size-8 bg-primary mask-icon" />
        Comidainas
      </div>
      {ITEMS.map((it) => {
        const Icon = it.icon
        return (
          <a
            key={it.text}
            href={routeHash(it.to)}
            aria-current={it.here(route) ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 max-md:flex-col max-md:gap-0.5 max-md:text-xs md:mb-0.5",
              it.here(route) ? HERE : "hover:bg-accent",
            )}
          >
            <Icon className="size-4" />
            {it.text}
            {it.text === "Semana" && holes > 0 && (
              <span className="text-xs font-medium text-bad md:ml-auto">{holes}</span>
            )}
          </a>
        )
      })}
      <div className="flex gap-0.5 md:px-1.5 md:pt-4">
        <IconButton icon={Undo2Icon} label="Deshacer (⌘Z)" disabled={!canUndo} onClick={undo} />
        <IconButton icon={Redo2Icon} label="Rehacer (⇧⌘Z)" disabled={!canRedo} onClick={redo} />
      </div>
    </nav>
  )
}
