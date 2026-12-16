// The catalogue, only in development: every layout and component with when to use it and its
// variants drawn live over a sample plan that pressing changes and nothing saves (A23).
import { ArrowLeftIcon } from "lucide-react"
import { Fragment, useState } from "react"
import { Chip, SearchField } from "@/components/controls"
import { PageHead, Text } from "@/components/layout"
import { HERE } from "@/components/nav"
import { routeHash } from "@/core/route"
import { today } from "@/effects/clock"
import { goFresh } from "@/effects/location"
import { startSandbox } from "@/effects/store"
import { setTheme, type Theme, useTheme } from "@/effects/theme"
import { cn } from "@/lib/cn"
import { type Entry, TIER_NAMES, TIERS } from "./entry"
import { type Listed, search } from "./registry"
import { samplePlan } from "./sample"

const THEMES: readonly (readonly [Theme, string])[] = [
  ["light", "Día"],
  ["dark", "Noche"],
]

// Loading this module swaps the stored plan for the sample, before anything draws: whatever is
// pressed here changes the sample and nothing is saved.
startSandbox(samplePlan(today()))

/** The word `scripts/check` looks for in the build, which must not hold the catalogue. */
export const SENTINEL = "comidainas-catalogo"

export function CatalogueView({ slug }: { readonly slug: string | null }) {
  const [query, setQuery] = useState("")
  const found = search(query)
  const open = found.find((l) => l.slug === slug) ?? found[0]
  const theme = useTheme()
  return (
    <div data-catalogue={SENTINEL} className="md:grid md:h-dvh md:grid-cols-[260px_1fr]">
      <nav className="relative flex flex-col gap-1 overflow-auto bg-muted px-3 py-5 md:border-r">
        <a
          href={routeHash({ screen: "today", day: null })}
          className="mb-2 inline-flex items-center gap-1.5 px-2 text-small text-muted-foreground hover:text-foreground"
          onClick={(e) => {
            e.preventDefault()
            goFresh({ screen: "today", day: null })
          }}
        >
          <ArrowLeftIcon className="size-4" />
          Volver a la app
        </a>
        <span className="px-2 font-heading text-section font-semibold">Catálogo</span>
        <SearchField value={query} onValue={setQuery} label="Buscar en el catálogo" />
        {TIERS.map((tier) => {
          const listed = found.filter((l) => l.entry.tier === tier)
          return (
            listed.length > 0 && (
              <Fragment key={tier}>
                <span className="mt-3 px-2 text-xs text-muted-foreground">{TIER_NAMES[tier]}</span>
                {listed.map((l) => (
                  <a
                    key={l.slug}
                    href={routeHash({ screen: "catalogue", entry: l.slug })}
                    aria-current={l === open ? "page" : undefined}
                    className={cn("rounded-md px-2 py-1.5", l === open ? HERE : "hover:bg-accent")}
                  >
                    {l.entry.name}
                  </a>
                ))}
              </Fragment>
            )
          )
        })}
      </nav>
      <main className="relative overflow-auto px-4.5 py-7 md:px-10">
        <div className="mb-5 flex gap-1.5">
          {THEMES.map(([t, text]) => (
            <Chip key={t} on={theme === t} onClick={() => setTheme(t)}>
              {text}
            </Chip>
          ))}
        </div>
        {open ? <Shown listed={open} /> : <p className="text-muted-foreground">Nada encontrado</p>}
      </main>
    </div>
  )
}

function Shown({ listed: { entry, file } }: { readonly listed: Listed }) {
  return (
    <div className="flex max-w-page flex-col gap-4">
      <PageHead header={{ eyebrow: `${TIER_NAMES[entry.tier]} · ${file}`, title: entry.name }} />
      <p className="max-w-xl">{entry.use}</p>
      {entry.variants.map((v) => (
        <VariantBox key={v.name} variant={v} />
      ))}
    </div>
  )
}

function VariantBox({ variant: v }: { readonly variant: Entry["variants"][number] }) {
  const Draw = v.draw
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{v.name}</h3>
      <Text tone="muted" small>
        {v.about}
      </Text>
      {/* A transform makes the box the frame of what is fixed inside it. */}
      <div
        className={cn(
          "relative transform-gpu overflow-auto rounded-xl border border-dashed border-foreground/25 bg-background p-4",
          v.tall && "h-120",
        )}
      >
        <Draw />
      </div>
    </section>
  )
}
