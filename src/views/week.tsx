// Semana: un día por fila, con lo que se compra y se cocina al lado de lo que se come, las
// propuestas del recomendador y el cajón de recetas para arrastrar a un día.

import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  CookingPotIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { useMemo, useState } from "react"
import { IconButton } from "@/components/controls"
import { dragFrom } from "@/components/drag"
import { Dish, Qty } from "@/components/quantities"
import { RecipeFilterBox } from "@/components/recipe-filter"
import { Button } from "@/components/ui/button"
import { holes, missingPlates } from "@/core/batches"
import { addDays, type Day, weekOf } from "@/core/days"
import { acceptAll, discardAll } from "@/core/edits"
import { span } from "@/core/format"
import { weekGoals } from "@/core/goals"
import type { Cooking, Plan } from "@/core/model"
import { another, canPropose, proposalKey, propose } from "@/core/recommend"
import { ANY_RECIPE, filterRecipes } from "@/core/search"
import { useKeys } from "@/effects/keys"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"
import { cn } from "@/lib/cn"
import { layout } from "@/looks/layout-looks"
import { week as looks } from "@/looks/week-looks"
import { DayRow } from "./week-cards"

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
    () => proposals === 0 && lacking > 0 && canPropose(plan, days, today),
    [plan, days, today, proposals, lacking],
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

  return (
    <div className={looks.page}>
      <div className={looks.head}>
        <h1 className={layout.title}>Semana</h1>
        <span className={layout.muted}>{span(start, addDays(start, 6))}</span>
        <span className={looks.arrows}>
          <IconButton
            icon={ChevronLeftIcon}
            label="Semana anterior"
            onClick={() => go({ screen: "week", start: addDays(start, -7) })}
          />
          <IconButton
            icon={ChevronRightIcon}
            label="Semana siguiente"
            onClick={() => go({ screen: "week", start: addDays(start, 7) })}
          />
        </span>
        {goals.length > 0 && (
          <span className={looks.goals} title="Metas de la semana">
            {goals.map((g) => (
              <span
                key={`${g.counts}:${g.which}`}
                className={cn(looks.goal, !g.met && looks.goalShort)}
              >
                {g.met ? <CheckIcon /> : <TriangleAlertIcon />}
                {g.which}
                <b>
                  {g.count}
                  {g.min !== undefined && `/${g.min}`}
                  {g.max !== undefined && ` máx ${g.max}`}
                </b>
              </span>
            ))}
          </span>
        )}
        <span className={layout.grow} />
        {lacking > 0 ? (
          <span className={cn(layout.iconText, looks.bad)}>
            <TriangleAlertIcon />
            {lacking === 1 ? "1 plato falta" : `${lacking} platos faltan`}
          </span>
        ) : (
          <span className={cn(layout.iconText, layout.muted)}>
            <CheckIcon />
            Semana completa
          </span>
        )}
        {proposals > 0 && (
          <>
            <Button variant="outline" onClick={() => act(discardAll, "Propuestas descartadas")}>
              Descartar
            </Button>
            <Button onClick={() => act(acceptAll)}>Aceptar {proposals}</Button>
          </>
        )}
        {completable && (
          <Button onClick={() => act((p) => propose(p, days, today))}>Completar</Button>
        )}
        <Button
          variant="outline"
          aria-pressed={drawer}
          className={cn(looks.drawerButton, layout.pressed)}
          onClick={() => setDrawer(!drawer)}
        >
          <CookingPotIcon />
          Recetas
        </Button>
      </div>
      <div className={looks.rows}>
        {days.map((d) => (
          <DayRow key={d} plan={plan} day={d} today={today} onCook={onCook} onOther={other} />
        ))}
      </div>
      {drawer && <Drawer plan={plan} onClose={() => setDrawer(false)} />}
    </div>
  )
}

function Drawer({ plan, onClose }: { readonly plan: Plan; readonly onClose: () => void }) {
  const [filter, setFilter] = useState(ANY_RECIPE)
  const found = filterRecipes(plan, filter)
  return (
    <aside className={looks.drawer}>
      <div className={looks.drawerHead}>
        <span className={layout.grow}>Recetas</span>
        <IconButton icon={XIcon} label="Cerrar" onClick={onClose} />
      </div>
      <RecipeFilterBox plan={plan} value={filter} onValue={setFilter} />
      <p className={looks.hint}>Arrastrá una receta a un día.</p>
      {found.map((r) => (
        <div key={r.id} className={looks.drawerRecipe} {...dragFrom("recipe", r.id)}>
          <Dish plan={plan} recipe={r.id} className={layout.grow} />
          <Qty n={r.plates} icon={CircleDotIcon} title="platos" />
        </div>
      ))}
      {found.length === 0 && <p className={layout.muted}>Ninguna receta</p>}
    </aside>
  )
}
