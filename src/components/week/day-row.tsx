// Las piezas de una fila de la Semana: el día con sus compras, las cocciones con sus menús, y las
// comidas, que reciben platos arrastrados desde otra.

import { ClockIcon, ShoppingCartIcon, Trash2Icon, UserIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  type Batch,
  batchOf,
  cookingById,
  destinations,
  free,
  lastDay,
  lost,
  mealAt,
  missing,
  sidesOf,
  withoutProposals,
} from "@/core/batches"
import type { Day } from "@/core/days"
import { accept, addCooking, moveCooking, movePlates, removeCooking, setNoCook } from "@/core/edits"
import { hm, long, MEAL_NAME, madeWhen, plural, relative, short } from "@/core/format"
import { dayMinutes, recipeMinutes } from "@/core/kitchen"
import {
  type Cooking,
  cookingId,
  dayOfKey,
  MEALS,
  type Meal,
  mealKey,
  mealOfKey,
  type Plan,
  recipeId,
} from "@/core/model"
import { dinersOf, nobodyHome, nobodyText } from "@/core/people"
import { boughtCount } from "@/core/shopping"
import { tripOn } from "@/core/trips"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"
import { cn } from "@/lib/cn"
import { cardClass, pillClass } from "../card"
import { dragFrom, useDrop } from "../drag"
import { Text } from "../layout"
import { MealOptions, Ordered } from "../meal-options"
import { alone, MenuItem, MenuSep, MenuTitle, PopMenu } from "../pop-menu"
import { Dish, Qty } from "../quantities"
import { ShoppingList } from "../shopping-list"
import { tint } from "../tint"
import { AddMenu, CookingMenu } from "./menus"
import { SnacksLine } from "./snacks-line"

/** Where a drag would land, while it is over it. */
const OVER = "rounded-lg outline-2 -outline-offset-2 outline-primary"

type RowProps = {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
  readonly onCook: (day: Day) => void
  readonly onOther: (c: Cooking) => void
}

export function DayRow({ plan, day, today, onCook, onOther }: RowProps) {
  const cookings = plan.cookings.filter((c) => c.day === day)
  const noCook = plan.noCookDays.includes(day)
  const total = dayMinutes(plan, day)
  const trip = tripOn(plan, day, today)
  const drop = useDrop(["recipe", "cooking"], (kind, value) =>
    act((p) =>
      kind === "recipe"
        ? addCooking(p, recipeId(value), day)
        : moveCooking(p, cookingId(value), day),
    ),
  )
  const sub = [
    day === today ? "hoy" : "",
    total > 0 ? `${hm(total)} en la cocina` : noCook ? "preferís no cocinar" : "",
  ]
    .filter(Boolean)
    .join(", ")
  return (
    <div
      className={cn(
        "grid grid-cols-1 items-start gap-3 border-t px-4 py-3.5 first:border-t-0 md:grid-cols-[130px_minmax(0,1.25fr)_minmax(0,1fr)] md:gap-6 md:px-5 md:py-4",
        day === today && "bg-primary/4 shadow-today",
        day < today && "opacity-50",
      )}
    >
      <div className="flex items-baseline gap-2 md:flex-col md:items-stretch md:gap-0">
        <PopMenu
          label={`${long(day)}: opciones`}
          className={cn(
            "self-start text-lead font-bold hover:text-primary",
            day === today && "text-primary",
          )}
          renderMenu={(close) => <DayMenu plan={plan} day={day} close={close} onCook={onCook} />}
        >
          {long(day)}
        </PopMenu>
        {sub && (
          <Text tone="muted" small>
            {sub}
          </Text>
        )}
        {trip.length > 0 && <ShopChip plan={plan} day={day} today={today} />}
      </div>
      <div className={cn("flex min-h-7 flex-col gap-2.5", drop.over && OVER)} {...drop.props}>
        {cookings.map((c) => (
          <CookingCard key={c.id} plan={plan} cooking={c} today={today} onOther={onOther} />
        ))}
        <PopMenu
          wide
          label={`Cocinar el ${short(day)}`}
          className={cn(
            "self-start rounded-lg border border-dashed border-foreground/25 bg-card px-3 py-1 text-small text-muted-foreground hover:border-primary hover:text-foreground",
            cookings.length > 0 && "-mt-1 border-transparent px-1",
          )}
          renderMenu={(close) => <AddMenu plan={plan} day={day} close={close} />}
        >
          {cookings.length > 0 ? "+ Cocinar otra" : "+ Cocinar"}
        </PopMenu>
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
          {MEALS.map((m) => (
            <MealCard key={m} plan={plan} day={day} meal={m} />
          ))}
        </div>
        <SnacksLine plan={plan} day={day} />
      </div>
    </div>
  )
}

function DayMenu({
  plan,
  day,
  close,
  onCook,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly close: () => void
  readonly onCook: (day: Day) => void
}) {
  const noCook = plan.noCookDays.includes(day)
  const total = dayMinutes(withoutProposals(plan), day)
  return (
    <>
      <MenuTitle>{long(day)}</MenuTitle>
      <MenuItem
        onClick={() => {
          act((p) => setNoCook(p, day, !noCook))
          close()
        }}
      >
        {noCook ? "Puedo cocinar" : "Prefiero no cocinar"}
      </MenuItem>
      <MenuItem onClick={() => go({ screen: "today", day })}>Ver en Hoy</MenuItem>
      {total > 0 && (
        <MenuItem
          onClick={() => {
            close()
            onCook(day)
          }}
        >
          Cocinar
          <Qty n={hm(total)} icon={ClockIcon} title="en la cocina" />
        </MenuItem>
      )}
    </>
  )
}

function ShopChip({
  plan,
  day,
  today,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
}) {
  const trip = tripOn(plan, day, today)
  const done = boughtCount(plan, day, trip)
  return (
    <PopMenu
      label={`Comprar el ${short(day)}`}
      className={cn("mt-2.5", pillClass({ done: done === trip.length }))}
      renderMenu={() => (
        <>
          <MenuTitle>Comprar el {short(day)}</MenuTitle>
          <ShoppingList plan={plan} day={day} today={today} />
          <MenuSep />
          <MenuItem onClick={() => go({ screen: "today", day })}>Ver en Hoy</MenuItem>
        </>
      )}
    >
      <ShoppingCartIcon />
      <span className="text-muted-foreground">
        {done > 0 ? `${done} de ${trip.length}` : plural(trip.length, "cosa", "cosas")}
      </span>
    </PopMenu>
  )
}

const LEFT = "inline-flex items-center gap-1 text-small [&>svg]:size-3.5"

/** "4 platos, hasta el jue 17", or "6 porciones, hasta el jue 17" for a snack. */
const yields = (b: Batch): string =>
  `${b.snack ? plural(b.produced, "porción", "porciones") : plural(b.produced, "plato", "platos")}, hasta el ${short(lastDay(b))}`

function CookingCard({
  plan,
  cooking,
  today,
  onOther,
}: {
  readonly plan: Plan
  readonly cooking: Cooking
  readonly today: Day
  readonly onOther: (c: Cooking) => void
}) {
  const b = batchOf(plan, cooking)
  if (!b) return null
  const goes = destinations(plan, cooking.id)
  const waste = lost(plan, b)
  const left = b.snack ? 0 : free(plan, b)
  return (
    <PopMenu
      label={`${b.recipe.name}: opciones`}
      className={cn(
        cardClass({ lifts: true }),
        "border-l-5 border-l-(--c) hover:border-l-(--c)",
        cooking.proposal && "border-dashed border-l-solid bg-primary-soft/25",
      )}
      style={tint(plan, b.recipe.id)}
      {...dragFrom("cooking", cooking.id)}
      renderMenu={(close) => (
        <CookingMenu plan={plan} batch={b} today={today} onOther={onOther} close={close} />
      )}
    >
      <div
        className={cn("flex items-center gap-2 font-semibold", cooking.proposal && "text-primary")}
      >
        {b.recipe.name}
        {cooking.mult > 1 && ` ×${cooking.mult}`}
        <Qty
          n={hm(recipeMinutes(b.recipe))}
          icon={ClockIcon}
          title="en la cocina"
          className="ml-auto font-normal"
        />
      </div>
      <div className="mt-0.5 text-small text-muted-foreground">{yields(b)}</div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {b.snack ? (
          <Text tone="muted">Entre comidas</Text>
        ) : goes.length === 0 ? (
          <Text tone="faint">Todavía no va a ninguna comida</Text>
        ) : (
          goes.map((g) => (
            <PopMenu
              key={mealKey(g.day, g.meal)}
              label={`${short(g.day)}, ${MEAL_NAME[g.meal].toLowerCase()}: opciones`}
              className="rounded-full bg-[color-mix(in_srgb,var(--c)_12%,var(--background))] px-2.75 py-0.5 text-small hover:bg-[color-mix(in_srgb,var(--c)_24%,var(--background))]"
              renderMenu={(close) => (
                <MealOptions plan={plan} day={g.day} meal={g.meal} close={close} />
              )}
            >
              {relative(g.day, today)}, {MEAL_NAME[g.meal].toLowerCase()}
              {g.plates > 1 && <b> ×{g.plates}</b>}
            </PopMenu>
          ))
        )}
        {waste > 0 ? (
          <span className={cn(LEFT, "text-bad")}>
            <Trash2Icon />
            se tiran {waste}
          </span>
        ) : (
          left > 0 && <span className={cn(LEFT, "text-muted-foreground")}>{left} sin asignar</span>
        )}
      </div>
      {cooking.proposal && (
        <>
          <div className="mt-2 text-small text-muted-foreground">
            {cooking.proposal.reasons.join(", ")}
          </div>
          <div className="mt-2 flex gap-0.5">
            <Button size="sm" onClick={alone(() => act((p) => accept(p, cooking.id)))}>
              Aceptar
            </Button>
            {!b.snack && (
              <Button size="sm" variant="outline" onClick={alone(() => onOther(cooking))}>
                Otra
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={alone(() => act((p) => removeCooking(p, cooking.id)))}
            >
              Quitar
            </Button>
          </div>
        </>
      )}
    </PopMenu>
  )
}

/** A plate dragged out of a meal carries the meal's key and the cooking, joined by "|". */
const platesValue = (day: Day, meal: Meal, id: string): string => `${mealKey(day, meal)}|${id}`

function MealCard({
  plan,
  day,
  meal,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly meal: Meal
}) {
  const entry = mealAt(plan, day, meal)
  const lacking = missing(entry)
  const out = nobodyHome(entry)
  const drop = useDrop(["plates"], (_, value) => {
    const cut = value.lastIndexOf("|")
    const key = value.slice(0, cut)
    const from = mealOfKey(key)
    const id = cookingId(value.slice(cut + 1))
    if (from === null) return
    const moved = movePlates(plan, { day: dayOfKey(key), meal: from }, { day, meal }, id)
    if (moved.ok) {
      act(() => moved.value)
      return
    }
    const c = cookingById(plan, id)
    const name = c ? batchOf(plan, c)?.recipe.name : undefined
    notify(
      moved.error === "not-at-home"
        ? `El ${short(day)} la ${MEAL_NAME[meal].toLowerCase()} no es en casa`
        : `${name === undefined ? "Ese plato" : name} no se puede comer el ${short(day)}`,
    )
  })
  return (
    <PopMenu
      label={`${short(day)}, ${MEAL_NAME[meal].toLowerCase()}: opciones`}
      className={cn(
        cardClass({ tone: out ? "out" : "plain", lifts: true }),
        "flex flex-col gap-1.5",
        lacking > 0 && "border-primary/35",
        drop.over && OVER,
      )}
      {...drop.props}
      renderMenu={(close) => <MealOptions plan={plan} day={day} meal={meal} close={close} />}
    >
      <div className="flex justify-between text-small text-muted-foreground">
        <span>{MEAL_NAME[meal]}</span>
        {!out && <Qty n={dinersOf(entry.eaters)} icon={UserIcon} title="personas" />}
      </div>
      {out ? (
        <Text tone="muted">{nobodyText(entry.eaters)}</Text>
      ) : entry.where === "order" ? (
        <Ordered plan={plan} recipe={entry.recipe} />
      ) : (
        [
          ...entry.servings.map((s) => ({ s, side: false })),
          ...sidesOf(entry).map((s) => ({ s, side: true })),
        ].map(({ s, side }) => {
          const c = cookingById(plan, s.cooking)
          const b = c && batchOf(plan, c)
          return (
            b && (
              <div
                key={s.cooking}
                className="flex cursor-grab flex-wrap items-center font-medium"
                title="Arrastrá para moverlo a otra comida"
                {...dragFrom("plates", platesValue(day, meal, s.cooking))}
              >
                <Dish
                  plan={plan}
                  recipe={b.recipe.id}
                  proposal={b.cooking.proposal !== undefined}
                />
                <small className="basis-full pl-4 text-small font-normal text-muted-foreground">
                  {side && "acompaña, "}
                  {b.cooking.day === day ? "recién hecha" : madeWhen(b.cooking.day, day)},{" "}
                  {s.plates} de {b.produced}
                </small>
              </div>
            )
          )
        })
      )}
      {lacking > 0 && (
        <div className="text-sm text-primary">+ Elegir {plural(lacking, "plato", "platos")}</div>
      )}
    </PopMenu>
  )
}
