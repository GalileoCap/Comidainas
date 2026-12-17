// Hoy: what to eat, cook and buy on a day, and the fridge at its end, without leaving the screen.

import { TriangleAlertIcon } from "lucide-react"
import { lazy, Suspense } from "react"
import { Banner } from "@/components/card"
import { Grid, Page } from "@/components/layout"
import { CookCard, FridgeCard, MealCard, ShopCard } from "@/components/today/cards"
import { fridge, holes, withoutProposals } from "@/core/batches"
import { addDays, type Day, weekday, weekOf, weekStart } from "@/core/days"
import { dateLine, plural, WEEKDAY_LONG } from "@/core/format"
import { MEALS, type Plan } from "@/core/model"
import { propose } from "@/core/recommend"
import { tripOn } from "@/core/shopping"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"

const SnacksCard = lazy(() =>
  import("@/components/today/snacks-card").then((m) => ({ default: m.SnacksCard })),
)

/** The meals from today to the end of its week that lack plates. */
export const holesAhead = (plan: Plan, today: Day): number =>
  holes(
    plan,
    weekOf(weekStart(today)).filter((d) => d >= today),
  ).length

export function TodayView({
  plan,
  day,
  today,
  onCook,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
  readonly onCook: (day: Day) => void
}) {
  const decided = withoutProposals(plan)
  const missing = holesAhead(plan, today)
  const complete = (): void => {
    const week = weekOf(weekStart(today))
    const next = propose(plan, week, today)
    // With nothing to propose, the Semana still shows the meal that lacks a plate, to fill by hand.
    if (next.cookings.length === plan.cookings.length)
      notify("Ninguna receta llena lo que falta: elegí el plato en la Semana")
    else act(() => next)
    go({ screen: "week", start: null })
  }
  const trip = tripOn(plan, day, today)
  const half = trip.length > 0 && fridge(decided, day).some((f) => f.left !== 0)
  const name = WEEKDAY_LONG[weekday(day)]
  return (
    <Page
      header={{
        title: day === today ? "Hoy" : name,
        subtitle: day === today ? `${name} ${dateLine(day)}` : dateLine(day),
        paging: {
          prev: "Día anterior",
          next: "Día siguiente",
          onPrev: () => go({ screen: "today", day: addDays(day, -1) }),
          onNext: () => go({ screen: "today", day: addDays(day, 1) }),
        },
      }}
    >
      {missing > 0 && (
        <Banner
          icon={TriangleAlertIcon}
          acts={[
            plan.recipes.some((r) => r.kind === "meal")
              ? { label: "Completar", press: complete }
              : {
                  label: "Cargar recetas",
                  press: () => go({ screen: "recipe-edit", recipe: null }),
                },
          ]}
        >
          {plural(missing, "comida", "comidas")} de la semana sin plato
        </Banner>
      )}
      <Grid>
        {MEALS.map((m) => (
          <MealCard key={m} plan={plan} decided={decided} day={day} meal={m} />
        ))}
        <Suspense>
          <SnacksCard plan={plan} day={day} today={today} />
        </Suspense>
        <CookCard plan={plan} decided={decided} day={day} today={today} onCook={onCook} />
        {trip.length > 0 && <ShopCard plan={plan} day={day} items={trip} wide={!half} />}
        <FridgeCard
          plan={plan}
          decided={decided}
          day={day}
          today={today}
          wide={trip.length === 0}
        />
      </Grid>
    </Page>
  )
}
