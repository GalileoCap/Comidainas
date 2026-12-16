// The cards of Hoy: each meal, the cooking, what to buy, and the fridge at the end of the day.

import {
  CalendarDaysIcon,
  CheckIcon,
  CircleDotIcon,
  ClockIcon,
  CookingPotIcon,
  RefrigeratorIcon,
  ShoppingCartIcon,
  TriangleAlertIcon,
  UserIcon,
  UtensilsIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { batchOf, cookingById, covered, fridge, lastDay, mealAt, sidesOf } from "@/core/batches"
import type { Day } from "@/core/days"
import { setNoCook, skipCooking } from "@/core/edits"
import { MEAL_NAME, relative, short, timeText } from "@/core/format"
import { activeMinutes, schedule, stepsOfDay } from "@/core/kitchen"
import type { Meal, Plan } from "@/core/model"
import { dinersOf } from "@/core/people"
import { boughtCount, type ShoppingItem } from "@/core/shopping"
import { act } from "@/effects/store"
import { cn } from "@/lib/cn"
import { CardLabel, cardClass } from "../card"
import { LinkButton } from "../controls"
import { Grow, Text } from "../layout"
import { MealOptions, Ordered } from "../meal-options"
import { PopMenu } from "../pop-menu"
import { Dish, Qty } from "../quantities"
import { ShoppingList } from "../shopping-list"

/** A line of a card: what it is, then its numbers at the end. */
function Line({ children }: { readonly children: ReactNode }) {
  return <div className="flex items-center gap-3 py-1.5 [&>:first-child]:flex-1">{children}</div>
}

/** A dish as Hoy names it: big, as what is eaten or cooked. */
function Plate({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 py-0.5 text-section font-medium">
      {children}
    </div>
  )
}

/** A meal of the day, which opens its options. It turns wine when it lacks plates. */
export function MealCard({
  plan,
  decided,
  day,
  meal,
}: {
  readonly plan: Plan
  /** The plan without proposals: what is decided is what Hoy shows. */
  readonly decided: Plan
  readonly day: Day
  readonly meal: Meal
}) {
  const entry = mealAt(decided, day, meal)
  const lacking = entry.where === "home" ? dinersOf(entry.eaters) - covered(entry) : 0
  return (
    <PopMenu
      label={`${MEAL_NAME[meal]}: opciones`}
      className={cardClass({ tone: lacking > 0 ? "short" : "plain", big: true, lifts: true })}
      renderMenu={(close) => <MealOptions plan={plan} day={day} meal={meal} close={close} />}
    >
      <CardLabel icon={UtensilsIcon}>
        {MEAL_NAME[meal]}
        <Grow />
        {entry.where !== "out" && (
          <Qty n={dinersOf(entry.eaters)} icon={UserIcon} title="personas" />
        )}
      </CardLabel>
      {entry.where === "out" ? (
        <Plate>
          <Text tone="muted">Afuera{entry.note !== undefined && `: ${entry.note}`}</Text>
        </Plate>
      ) : entry.where === "order" ? (
        <Plate>
          <Ordered plan={plan} recipe={entry.recipe} />
        </Plate>
      ) : (
        entry.servings.map((s) => {
          const c = cookingById(decided, s.cooking)
          return (
            c && (
              <Plate key={s.cooking}>
                <Dish plan={plan} recipe={c.recipe} />
                {entry.servings.length > 1 && (
                  <Qty n={`×${s.plates}`} icon={CircleDotIcon} title="platos" />
                )}
              </Plate>
            )
          )
        })
      )}
      {sidesOf(entry).map((s) => {
        const c = cookingById(decided, s.cooking)
        return (
          c && (
            <Plate key={s.cooking}>
              <Dish plan={plan} recipe={c.recipe} />
              <Text tone="muted">acompaña</Text>
            </Plate>
          )
        )
      })}
      {entry.where === "home" && lacking > 0 && (
        <div className="inline-flex items-center gap-1 text-xs font-semibold text-bad [&>svg]:size-3.5">
          <TriangleAlertIcon />
          {entry.servings.length === 0 ? "Sin plato" : `Faltan ${lacking}`}
        </div>
      )}
    </PopMenu>
  )
}

/** The cooking of the day, with Empezar and "No cocino hoy". Absent on a day with nothing to do. */
export function CookCard({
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
  const { total } = schedule(tasks)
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
    <section className={cardClass({ tone: "cook", big: true, wide: true })}>
      <div className="mb-1.5 flex flex-wrap items-center gap-3.5">
        <CardLabel icon={CookingPotIcon} cook>
          Cocinar
          {tasks.length > 0 && (
            <Qty n={timeText(total, activeMinutes(tasks))} icon={ClockIcon} title="en la cocina" />
          )}
        </CardLabel>
        {tasks.length === 0 && <Text tone="muted">Hoy no cocinás</Text>}
        <Grow />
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
        <Line key={c.id}>
          <Plate>
            <Dish plan={plan} recipe={c.recipe} />
            {c.mult > 1 && `×${c.mult}`}
          </Plate>
          <Qty n={batchOf(plan, c)?.produced ?? NO_PLATES} icon={CircleDotIcon} title="platos" />
        </Line>
      ))}
      {ahead.length > 0 && (
        <div className="mt-1.5 border-t border-cook-line pt-2 text-muted-foreground">
          Adelantar: {ahead.join(", ")}
        </div>
      )}
    </section>
  )
}

/** What to buy on the day, to tick. `wide` when the fridge card is not beside it. */
export function ShopCard({
  plan,
  day,
  items,
  wide,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly items: readonly ShoppingItem[]
  readonly wide: boolean
}) {
  return (
    <section className={cardClass({ big: true, wide })}>
      <CardLabel icon={ShoppingCartIcon}>
        Comprar
        <Qty
          n={`${boughtCount(plan, day, items)} de ${items.length}`}
          icon={CheckIcon}
          title="comprado"
        />
      </CardLabel>
      <ShoppingList plan={plan} day={day} items={items} />
    </section>
  )
}

/** The batches left in the fridge at the end of the day, with their plates and last day. */
export function FridgeCard({
  plan,
  decided,
  day,
  today,
  wide,
}: {
  readonly plan: Plan
  readonly decided: Plan
  readonly day: Day
  readonly today: Day
  readonly wide: boolean
}) {
  const inFridge = fridge(decided, day).filter((f) => f.left !== 0)
  if (inFridge.length === 0) return null
  return (
    <section className={cardClass({ big: true, wide })}>
      <CardLabel icon={RefrigeratorIcon}>
        En la heladera
        <Text tone="muted">al terminar el día</Text>
      </CardLabel>
      {inFridge.map(({ batch, left }) => {
        const last = lastDay(batch)
        return (
          <Line key={batch.cooking.id}>
            <Dish plan={plan} recipe={batch.recipe.id} />
            {left !== null && <Qty n={left} icon={CircleDotIcon} title="platos" />}
            <Qty
              n={last === day ? "vence hoy" : relative(last, today)}
              icon={CalendarDaysIcon}
              title="último día"
              className={cn(last === day && left !== null && "text-bad")}
            />
          </Line>
        )
      })}
    </section>
  )
}

const NO_PLATES = 0
const NO_NAME: readonly string[] = []
