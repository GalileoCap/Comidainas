// Semana: un día por fila, con lo que se compra y se cocina al lado de lo que se come, las
// propuestas del recomendador, la nutrición de la semana y el cajón de recetas para arrastrar a
// un día. El encabezado dice cuánto salen las compras que faltan de la semana.

import { CheckIcon, CookingPotIcon, TriangleAlertIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { type Act, type Fact, Page } from "@/components/layout"
import { DayRow } from "@/components/week/day-row"
import { DayRows, RecipeDrawer } from "@/components/week/drawer"
import { NutritionSection } from "@/components/week/nutrition"
import { holes, missingPlates } from "@/core/batches"
import { addDays, type Day, weekOf } from "@/core/days"
import { acceptAll, discardAll } from "@/core/edits"
import { money, span } from "@/core/format"
import { goalName, weekGoals } from "@/core/goals"
import type { Cooking, Plan } from "@/core/model"
import { another, canPropose, proposalKey, propose } from "@/core/recommend"
import { tripsCost } from "@/core/trip-stores"
import { useKeys } from "@/effects/keys"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"

/** What the week's trips from today on cost, when the plan has stores and something has a price. */
function weekSpend(plan: Plan, today: Day, start: Day): string {
  if (Object.keys(plan.stores).length === 0) return ""
  const end = addDays(start, 6)
  if (end < today) return ""
  const cost = tripsCost(plan, today, start < today ? today : start, end)
  return cost.total > 0 ? ` · compras por unos ${money(cost.total)}` : ""
}

/** What "Otra" has already offered for each day, so it does not offer them again. */
type Seen = Readonly<Record<Day, readonly string[]>>
const NONE_SEEN: Seen = {}

export function WeekView({
  plan,
  today,
  start,
  onCook,
}: {
  readonly plan: Plan
  readonly today: Day
  readonly start: Day
  readonly onCook: (day: Day) => void
}) {
  const days = weekOf(start)
  const [drawer, setDrawer] = useState(false)
  const [seen, setSeen] = useState<Seen>(NONE_SEEN)
  useKeys((k) => {
    if (k.key === "Escape") setDrawer(false)
  })
  const ahead = days.filter((d) => d >= today)
  const lacking = missingPlates(holes(plan, ahead))
  const proposals = plan.cookings.filter((c) => c.proposal).length
  const completable = useMemo(
    () => proposals === 0 && canPropose(plan, days, today),
    [plan, days, today, proposals],
  )
  const goals = weekGoals(plan, days)

  const other = (c: Cooking): void => {
    const before = seen[c.day]
    const list = before === undefined ? [proposalKey(c)] : before
    const next = another(plan, days, c.id, list)
    if (next.replaced === null) {
      // Nothing new to offer: the proposal stays, and the next "Otra" starts over.
      notify("No hay otra receta para ese día")
      setSeen({ ...seen, [c.day]: [] })
      return
    }
    act(() => next.plan)
    setSeen({ ...seen, [c.day]: [...list, next.replaced] })
  }

  const goalFacts: readonly Fact[] = goals.map((g) => ({
    icon: g.met ? CheckIcon : TriangleAlertIcon,
    tone: g.met ? "good" : "bad",
    before: goalName(plan, g),
    figure: `${g.count}${g.min !== undefined ? `/${g.min}` : ""}${g.max !== undefined ? ` máx ${g.max}` : ""}`,
    about: "Meta de la semana",
  }))
  const acts: readonly Act[] = [
    ...(proposals > 0
      ? [
          {
            label: "Descartar",
            tone: "outline" as const,
            press: () => act(discardAll, "Propuestas descartadas"),
          },
          { label: `Aceptar ${proposals}`, press: () => act(acceptAll) },
        ]
      : []),
    ...(completable
      ? [{ label: "Completar", press: () => act((p) => propose(p, days, today)) }]
      : []),
    {
      label: "Recetas",
      icon: CookingPotIcon,
      tone: "outline",
      pressed: drawer,
      computerOnly: true,
      press: () => setDrawer(!drawer),
    },
  ]
  const spend = weekSpend(plan, today, start)
  return (
    <Page
      wide
      header={{
        title: "Semana",
        subtitle: `${span(start, addDays(start, 6))}${spend}`,
        paging: {
          prev: "Semana anterior",
          next: "Semana siguiente",
          onPrev: () => go({ screen: "week", start: addDays(start, -7) }),
          onNext: () => go({ screen: "week", start: addDays(start, 7) }),
        },
        goals: goalFacts,
        status:
          lacking > 0
            ? {
                icon: TriangleAlertIcon,
                tone: "bad",
                before: lacking === 1 ? "1 plato falta" : `${lacking} platos faltan`,
              }
            : { icon: CheckIcon, before: "Semana completa" },
        acts,
      }}
    >
      <DayRows>
        {days.map((d) => (
          <DayRow key={d} plan={plan} day={d} today={today} onCook={onCook} onOther={other} />
        ))}
      </DayRows>
      <NutritionSection plan={plan} week={days} today={today} />
      {drawer && <RecipeDrawer plan={plan} onClose={() => setDrawer(false)} />}
    </Page>
  )
}
