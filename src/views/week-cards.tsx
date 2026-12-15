// Las piezas de una fila de la Semana: el día con sus compras, las cocciones con sus menús, y las
// comidas, que reciben platos arrastrados desde otra.

import { ClockIcon, ShoppingCartIcon, Trash2Icon, UserIcon } from "lucide-react"
import { dragFrom, useDrop } from "@/components/drag"
import { MealOptions } from "@/components/meal-options"
import { alone, MenuItem, MenuSep, MenuTitle, PopMenu } from "@/components/pop-menu"
import { Dish, Qty } from "@/components/quantities"
import { ShoppingList } from "@/components/shopping-list"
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
import { boughtCount, tripOn } from "@/core/shopping"
import { go } from "@/effects/location"
import { act, notify } from "@/effects/store"
import { cn } from "@/lib/cn"
import { layout } from "@/looks/layout-looks"
import { tint } from "@/looks/palette"
import { week as looks } from "@/looks/week-looks"
import { AddMenu, CookingMenu } from "./week-menus"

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
    <div className={cn(looks.row, day === today && looks.today, day < today && looks.past)}>
      <div className={looks.day}>
        <PopMenu
          label={`${long(day)}: opciones`}
          className={cn(looks.dayName, day === today && looks.dayNameToday)}
          renderMenu={(close) => <DayMenu plan={plan} day={day} close={close} onCook={onCook} />}
        >
          {long(day)}
        </PopMenu>
        {sub && <small className={layout.note}>{sub}</small>}
        {trip.length > 0 && <ShopChip plan={plan} day={day} today={today} />}
      </div>
      <div className={cn(looks.cooks, drop.over && looks.over)} {...drop.props}>
        {cookings.map((c) => (
          <CookingCard key={c.id} plan={plan} cooking={c} today={today} onOther={onOther} />
        ))}
        <PopMenu
          wide
          label={`Cocinar el ${short(day)}`}
          className={cn(looks.add, cookings.length > 0 && looks.addMore)}
          renderMenu={(close) => <AddMenu plan={plan} day={day} close={close} />}
        >
          {cookings.length > 0 ? "+ Cocinar otra" : "+ Cocinar"}
        </PopMenu>
      </div>
      <div className={looks.meals}>
        {MEALS.map((m) => (
          <MealCard key={m} plan={plan} day={day} meal={m} />
        ))}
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
      className={cn(looks.shop, done === trip.length && looks.shopDone)}
      renderMenu={() => (
        <>
          <MenuTitle>Comprar el {short(day)}</MenuTitle>
          <ShoppingList plan={plan} day={day} items={trip} />
          <MenuSep />
          <MenuItem onClick={() => go({ screen: "today", day })}>Ver en Hoy</MenuItem>
        </>
      )}
    >
      <ShoppingCartIcon />
      <span className={layout.muted}>
        {done > 0 ? `${done} de ${trip.length}` : plural(trip.length, "cosa", "cosas")}
      </span>
    </PopMenu>
  )
}

/** "4 platos, hasta el jue 17", or "6 porciones, snack". */
const yields = (b: Batch): string =>
  b.snack ? `${b.produced} porciones, snack` : `${b.produced} platos, hasta el ${short(lastDay(b))}`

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
      className={cn(looks.cook, cooking.proposal && looks.proposal)}
      style={tint(plan, b.recipe.id)}
      {...dragFrom("cooking", cooking.id)}
      renderMenu={(close) => (
        <CookingMenu plan={plan} batch={b} today={today} onOther={onOther} close={close} />
      )}
    >
      <div className={cn(looks.cookName, cooking.proposal && looks.cookNameProposal)}>
        {b.recipe.name}
        {cooking.mult > 1 && ` ×${cooking.mult}`}
        <Qty
          n={hm(recipeMinutes(b.recipe, plan.utensils))}
          icon={ClockIcon}
          title="en la cocina"
          className={looks.cookTime}
        />
      </div>
      <div className={looks.cookSub}>{yields(b)}</div>
      <div className={looks.goes}>
        {b.snack ? (
          <span className={layout.muted}>Snack, no va a las comidas</span>
        ) : goes.length === 0 ? (
          <span className={layout.faint}>Todavía no va a ninguna comida</span>
        ) : (
          goes.map((g) => (
            <PopMenu
              key={mealKey(g.day, g.meal)}
              label={`${short(g.day)}, ${MEAL_NAME[g.meal].toLowerCase()}: opciones`}
              className={looks.goesTo}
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
          <span className={cn(looks.left, looks.bad)}>
            <Trash2Icon />
            se tiran {waste}
          </span>
        ) : (
          left > 0 && <span className={cn(looks.left, layout.muted)}>{left} sin asignar</span>
        )}
      </div>
      {cooking.proposal && (
        <>
          <div className={looks.why}>{cooking.proposal.reasons.join(", ")}</div>
          <div className={looks.tools}>
            <Button size="sm" onClick={alone(() => act((p) => accept(p, cooking.id)))}>
              Aceptar
            </Button>
            <Button size="sm" variant="outline" onClick={alone(() => onOther(cooking))}>
              Otra
            </Button>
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
  const out = entry.where === "out"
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
        looks.meal,
        out && looks.mealOut,
        lacking > 0 && looks.mealShort,
        drop.over && looks.over,
      )}
      {...drop.props}
      renderMenu={(close) => <MealOptions plan={plan} day={day} meal={meal} close={close} />}
    >
      <div className={looks.mealHead}>
        <span>{MEAL_NAME[meal]}</span>
        {entry.where === "home" && <Qty n={entry.diners} icon={UserIcon} title="personas" />}
      </div>
      {entry.where === "out" ? (
        <div className={layout.muted}>Afuera{entry.note !== undefined && `, ${entry.note}`}</div>
      ) : (
        entry.servings.map((s) => {
          const c = cookingById(plan, s.cooking)
          const b = c && batchOf(plan, c)
          return (
            b && (
              <div
                key={s.cooking}
                className={looks.plate}
                title="Arrastrá para moverlo a otra comida"
                {...dragFrom("plates", platesValue(day, meal, s.cooking))}
              >
                <Dish
                  plan={plan}
                  recipe={b.recipe.id}
                  proposal={b.cooking.proposal !== undefined}
                />
                <small className={looks.plateFrom}>
                  {b.cooking.day === day ? "recién hecha" : madeWhen(b.cooking.day, day)},{" "}
                  {s.plates} de {b.produced}
                </small>
              </div>
            )
          )
        })
      )}
      {lacking > 0 && (
        <div className={looks.choose}>+ Elegir {plural(lacking, "plato", "platos")}</div>
      )}
    </PopMenu>
  )
}
