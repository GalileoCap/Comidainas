// The menu of a meal: which batch it eats, how many eat, at home or out.
import { CircleDotIcon, UserIcon } from "lucide-react"
import { choosable, free, mealAt } from "@/core/batches"
import type { Day } from "@/core/days"
import { autoShare, choose, eatHome, eatOut, setDiners } from "@/core/edits"
import { MEAL_NAME, short } from "@/core/format"
import type { Meal, Plan } from "@/core/model"
import { act } from "@/effects/store"
import { MenuItem, MenuLine, MenuSep, MenuTitle } from "./pop-menu"
import { Dish, Qty, Stepper } from "./quantities"

export function MealOptions({
  plan,
  day,
  meal,
  close,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly meal: Meal
  readonly close: () => void
}) {
  const entry = mealAt(plan, day, meal)
  const title = (
    <MenuTitle>
      {short(day)}, {MEAL_NAME[meal].toLowerCase()}
    </MenuTitle>
  )
  if (entry.where === "out") {
    return (
      <>
        {title}
        <MenuItem onClick={() => act((p) => eatHome(p, day, meal))}>Como en casa</MenuItem>
      </>
    )
  }
  const batches = choosable(plan, day, meal)
  return (
    <>
      {title}
      {batches.map((b) => (
        <MenuItem
          key={b.cooking.id}
          on={entry.servings.some((s) => s.cooking === b.cooking.id)}
          onClick={() => act((p) => choose(p, day, meal, b.cooking.id, free(p, b)))}
        >
          <Dish plan={plan} recipe={b.recipe.id} />
          <Qty n={free(plan, b)} icon={CircleDotIcon} title="platos libres" />
        </MenuItem>
      ))}
      {batches.length === 0 && <MenuLine quiet>No queda nada libre en la heladera</MenuLine>}
      <MenuSep />
      <MenuLine>
        <span className="inline-flex items-center gap-2">
          <UserIcon className="size-4" />
          Personas
        </span>
        <Stepper
          value={entry.diners}
          min={1}
          label="Personas"
          onValue={(n) => act((p) => setDiners(p, day, meal, n))}
        />
      </MenuLine>
      <MenuItem
        onClick={() => {
          act((p) => eatOut(p, day, meal))
          close()
        }}
      >
        Como afuera
      </MenuItem>
      {entry.manual && (
        <MenuItem onClick={() => act((p) => autoShare(p, day, meal))}>Reparto automático</MenuItem>
      )}
    </>
  )
}
