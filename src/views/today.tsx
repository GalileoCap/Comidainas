// Hoy: what to eat, cook and buy on a day, and the fridge at its end, without leaving the screen.

import {
  CalendarDaysIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  ClockIcon,
  CookingPotIcon,
  RefrigeratorIcon,
  ShoppingCartIcon,
  TriangleAlertIcon,
  UserIcon,
  UtensilsIcon,
} from "lucide-react"
import { IconButton, LinkButton } from "@/components/controls"
import { MealOptions } from "@/components/meal-options"
import { PopMenu } from "@/components/pop-menu"
import { Dish, Qty } from "@/components/quantities"
import { ShoppingList } from "@/components/shopping-list"
import { Button } from "@/components/ui/button"
import {
  batchOf,
  cookingById,
  covered,
  fridge,
  holes,
  lastDay,
  mealAt,
  withoutProposals,
} from "@/core/batches"
import { addDays, type Day, weekday, weekOf, weekStart } from "@/core/days"
import { setNoCook, skipCooking } from "@/core/edits"
import { dateLine, MEAL_NAME, plural, relative, short, timeText, WEEKDAY_LONG } from "@/core/format"
import { activeMinutes, schedule, stepsOfDay } from "@/core/kitchen"
import { MEALS, type Meal, type Plan } from "@/core/model"
import { propose } from "@/core/recommend"
import { boughtCount, tripOn } from "@/core/shopping"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"
import { cn } from "@/lib/cn"
import { layout } from "@/looks/layout-looks"
import { today as looks } from "@/looks/today-looks"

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
  const completar = (): void => {
    const week = weekOf(weekStart(today))
    const next = propose(plan, week, today)
    // With nothing to propose, the Semana still shows the meal that lacks a plate, to fill by hand.
    if (next.cookings.length === plan.cookings.length)
      notify("Ninguna receta llena lo que falta: elegí el plato en la Semana")
    else act(() => next)
    go({ screen: "week", start: null })
  }
  const trip = tripOn(plan, day, today)
  const inFridge = fridge(decided, day).filter((f) => f.left !== 0)
  const half = trip.length > 0 && inFridge.length > 0
  return (
    <div className={layout.page}>
      <div className={layout.head}>
        <h1 className={layout.title}>{day === today ? "Hoy" : WEEKDAY_LONG[weekday(day)]}</h1>
        <span className={layout.muted}>
          {day === today && `${WEEKDAY_LONG[weekday(day)]} `}
          {dateLine(day)}
        </span>
        <span className={layout.grow} />
        <IconButton
          icon={ChevronLeftIcon}
          label="Día anterior"
          onClick={() => go({ screen: "today", day: addDays(day, -1) })}
        />
        <IconButton
          icon={ChevronRightIcon}
          label="Día siguiente"
          onClick={() => go({ screen: "today", day: addDays(day, 1) })}
        />
      </div>
      {missing > 0 && (
        <div className={layout.banner}>
          <TriangleAlertIcon className={looks.nav} />
          <span className={layout.grow}>
            {plural(missing, "comida", "comidas")} de la semana sin plato
          </span>
          {plan.recipes.some((r) => r.kind === "meal") ? (
            <Button onClick={completar}>Completar</Button>
          ) : (
            <Button onClick={() => go({ screen: "recipe-edit", recipe: null })}>
              Cargar recetas
            </Button>
          )}
        </div>
      )}
      <div className={looks.cards}>
        {MEALS.map((m) => (
          <MealCard key={m} plan={plan} decided={decided} day={day} meal={m} />
        ))}
        <CookCard plan={plan} decided={decided} day={day} today={today} onCook={onCook} />
        {trip.length > 0 && (
          <section className={cn(looks.card, !half && looks.wide)}>
            <h3 className={looks.label}>
              <ShoppingCartIcon />
              Comprar
              <Qty
                n={`${boughtCount(plan, day, trip)} de ${trip.length}`}
                icon={CheckIcon}
                title="comprado"
              />
            </h3>
            <ShoppingList plan={plan} day={day} items={trip} />
          </section>
        )}
        {inFridge.length > 0 && (
          <section className={cn(looks.card, !half && looks.wide)}>
            <h3 className={looks.label}>
              <RefrigeratorIcon />
              En la heladera
              <span className={layout.muted}>al terminar el día</span>
            </h3>
            {inFridge.map(({ batch, left }) => {
              const last = lastDay(batch)
              return (
                <div key={batch.cooking.id} className={looks.row}>
                  <Dish plan={plan} recipe={batch.recipe.id} className={looks.rowMain} />
                  {left !== null && <Qty n={left} icon={CircleDotIcon} title="platos" />}
                  <Qty
                    n={last === day ? "vence hoy" : relative(last, today)}
                    icon={CalendarDaysIcon}
                    title="último día"
                    className={cn(last === day && left !== null && looks.expiring)}
                  />
                </div>
              )
            })}
          </section>
        )}
      </div>
    </div>
  )
}

function MealCard({
  plan,
  decided,
  day,
  meal,
}: {
  readonly plan: Plan
  readonly decided: Plan
  readonly day: Day
  readonly meal: Meal
}) {
  const entry = mealAt(decided, day, meal)
  const lacking = entry.where === "home" ? entry.diners - covered(entry) : 0
  return (
    <PopMenu
      label={`${MEAL_NAME[meal]}: opciones`}
      className={cn(looks.card, looks.clickable, lacking > 0 && looks.short)}
      renderMenu={(close) => <MealOptions plan={plan} day={day} meal={meal} close={close} />}
    >
      <h3 className={looks.label}>
        <UtensilsIcon />
        {MEAL_NAME[meal]}
        <span className={layout.grow} />
        {entry.where === "home" && <Qty n={entry.diners} icon={UserIcon} title="personas" />}
      </h3>
      {entry.where === "out" ? (
        <div className={cn(looks.plate, layout.muted)}>
          Afuera{entry.note !== undefined && `: ${entry.note}`}
        </div>
      ) : (
        <>
          {entry.servings.map((s) => {
            const c = cookingById(decided, s.cooking)
            return (
              c && (
                <div key={s.cooking} className={looks.plate}>
                  <Dish plan={plan} recipe={c.recipe} />
                  {entry.servings.length > 1 && (
                    <Qty n={`×${s.plates}`} icon={CircleDotIcon} title="platos" />
                  )}
                </div>
              )
            )
          })}
          {lacking > 0 && (
            <div className={looks.missing}>
              <TriangleAlertIcon />
              {entry.servings.length === 0 ? "Sin plato" : `Faltan ${lacking}`}
            </div>
          )}
        </>
      )}
    </PopMenu>
  )
}

function CookCard({
  plan,
  decided,
  day,
  today,
  onCook,
}: {
  readonly plan: Plan
  readonly decided: Plan
  readonly day: Day
  readonly today: Day
  readonly onCook: (day: Day) => void
}) {
  const tasks = stepsOfDay(decided, day)
  const { total } = schedule(tasks, plan.utensils)
  const cookings = decided.cookings.filter((c) => c.day === day)
  const noCook = plan.noCookDays.includes(day)
  const ahead = [
    ...new Set(
      tasks.flatMap((t) =>
        t.for !== null && t.for !== day
          ? [`${t.text.toLowerCase()} para ${relative(t.for, today)}`]
          : [],
      ),
    ),
  ]
  const skip = (): void => {
    const names = cookings.flatMap((c) => batchOf(plan, c)?.recipe.name ?? NO_NAME)
    const { movedTo } = skipCooking(plan, day)
    act(
      (p) => skipCooking(p, day).plan,
      cookings.length > 0 ? `${names.join(" y ")} pasa al ${short(movedTo)}` : "Hoy no cocinás",
    )
  }
  if (tasks.length === 0 && !noCook) return null
  return (
    <section className={cn(looks.card, looks.wide, looks.cook)}>
      <div className={looks.cookHead}>
        <h3 className={cn(looks.label, looks.cookLabel)}>
          <CookingPotIcon />
          Cocinar
          {tasks.length > 0 && (
            <Qty n={timeText(total, activeMinutes(tasks))} icon={ClockIcon} title="en la cocina" />
          )}
        </h3>
        {tasks.length === 0 && <span className={layout.muted}>Hoy no cocinás</span>}
        <span className={layout.grow} />
        {tasks.length === 0 ? (
          <LinkButton quiet onClick={() => act((p) => setNoCook(p, day, false))}>
            Deshacer
          </LinkButton>
        ) : (
          <>
            {cookings.length > 0 && (
              <LinkButton quiet onClick={skip}>
                No cocino hoy
              </LinkButton>
            )}
            <Button onClick={() => onCook(day)}>Empezar</Button>
          </>
        )}
      </div>
      {cookings.map((c) => (
        <div key={c.id} className={looks.row}>
          <span className={cn(looks.plate, looks.rowMain)}>
            <Dish plan={plan} recipe={c.recipe} />
            {c.mult > 1 && `×${c.mult}`}
          </span>
          <Qty n={batchOf(plan, c)?.produced ?? NO_PLATES} icon={CircleDotIcon} title="platos" />
        </div>
      ))}
      {ahead.length > 0 && <div className={looks.ahead}>Adelantar: {ahead.join(", ")}</div>}
    </section>
  )
}

const NO_PLATES = 0
const NO_NAME: readonly string[] = []
