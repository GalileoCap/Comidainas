// The menus of the week's cookings: one cooking's, and the one that adds a cooking to a day.
import { CalendarDaysIcon, CircleDotIcon, Trash2Icon } from "lucide-react"
import { Fragment, useState } from "react"
import { type Batch, free, lastDay, lost } from "@/core/batches"
import type { Day } from "@/core/days"
import { accept, addCooking, removeCooking, setMult, setNoCook, shareCooking } from "@/core/edits"
import { hm, relative, short } from "@/core/format"
import { recipeMinutes } from "@/core/kitchen"
import { type Cooking, type Plan, recipeId } from "@/core/model"
import { ANY_RECIPE, filterRecipes, grouped, type RecipeFilter } from "@/core/search"
import { go } from "@/effects/location"
import { act } from "@/effects/store"
import {
  MenuFoot,
  MenuGroup,
  MenuHead,
  MenuItem,
  MenuLine,
  MenuList,
  MenuSep,
  MenuTitle,
} from "../pop-menu"
import { Dish, Qty, Stepper } from "../quantities"
import { RecipeFilterBox } from "../recipe-filter"

const ICON_TEXT = "inline-flex items-center gap-1 text-muted-foreground [&>svg]:size-4"

export function CookingMenu({
  plan,
  batch,
  today,
  onOther,
  close,
}: {
  readonly plan: Plan
  readonly batch: Batch
  readonly today: Day
  readonly onOther: (c: Cooking) => void
  readonly close: () => void
}) {
  const c = batch.cooking
  const left = free(plan, batch)
  const waste = lost(plan, batch)
  return (
    <>
      <MenuTitle>
        <Dish plan={plan} recipe={batch.recipe.id} proposal={c.proposal !== undefined} />
      </MenuTitle>
      {c.proposal && (
        <div className="px-2 pb-1.5 text-small text-muted-foreground">
          {c.proposal.reasons.join(", ")}
        </div>
      )}
      <MenuLine>
        Cantidad
        <Stepper
          value={c.mult}
          min={1}
          label="Cantidad"
          format={(n) => `×${n}`}
          onValue={(n) => act((p) => setMult(p, c.id, n))}
        />
      </MenuLine>
      <MenuLine quiet>
        <Qty n={batch.produced} icon={CircleDotIcon} title="platos" />
        <Qty
          n={`hasta ${relative(lastDay(batch), today)}`}
          icon={CalendarDaysIcon}
          title="último día"
        />
      </MenuLine>
      {!batch.snack && left > 0 && <MenuLine quiet>{left} sin asignar</MenuLine>}
      {waste > 0 && (
        <MenuLine quiet>
          <span className={ICON_TEXT}>
            <Trash2Icon />
            se tiran {waste}
          </span>
        </MenuLine>
      )}
      <MenuSep />
      {c.proposal && (
        <>
          <MenuItem
            onClick={() => {
              act((p) => accept(p, c.id))
              close()
            }}
          >
            Aceptar
          </MenuItem>
          <MenuItem
            onClick={() => {
              close()
              onOther(c)
            }}
          >
            Otra
          </MenuItem>
        </>
      )}
      {c.manual && !batch.snack && left > 0 && (
        <MenuItem onClick={() => act((p) => shareCooking(p, c.id))}>Reparto automático</MenuItem>
      )}
      <MenuItem
        onClick={() => {
          close()
          act((p) => removeCooking(p, c.id))
        }}
      >
        Quitar
      </MenuItem>
    </>
  )
}

const MEAL_RECIPES: RecipeFilter = { ...ANY_RECIPE, kind: "meal" }

export function AddMenu({
  plan,
  day,
  close,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly close: () => void
}) {
  const [filter, setFilter] = useState(MEAL_RECIPES)
  const found = filterRecipes(plan, filter)
  const noCook = plan.noCookDays.includes(day)
  const add = (id: string): void => {
    act((p) => addCooking(p, recipeId(id), day))
    close()
  }
  return (
    <>
      <MenuHead>
        <MenuTitle>Cocinar el {short(day)}</MenuTitle>
        <RecipeFilterBox
          plan={plan}
          value={filter}
          onValue={setFilter}
          onEnter={() => {
            const first = found[0]
            if (first) add(first.id)
          }}
        />
      </MenuHead>
      <MenuList>
        {grouped(found).map(([group, rs]) => (
          <Fragment key={group}>
            <MenuGroup>{group}</MenuGroup>
            {rs.map((r) => (
              <MenuItem key={r.id} onClick={() => add(r.id)}>
                <Dish plan={plan} recipe={r.id} />
                <span className={ICON_TEXT}>
                  {hm(recipeMinutes(r))} · {r.plates}
                  <CircleDotIcon />
                </span>
              </MenuItem>
            ))}
          </Fragment>
        ))}
        {found.length === 0 &&
          (plan.recipes.length === 0 ? (
            <MenuItem onClick={() => go({ screen: "recipe-edit", recipe: null })}>
              Todavía no hay recetas: cargar una
            </MenuItem>
          ) : (
            <MenuLine quiet>Ninguna receta</MenuLine>
          ))}
      </MenuList>
      <MenuFoot>
        <MenuItem
          onClick={() => {
            act((p) => setNoCook(p, day, !noCook))
            close()
          }}
        >
          {noCook ? "Puedo cocinar este día" : "Prefiero no cocinar este día"}
        </MenuItem>
      </MenuFoot>
    </>
  )
}
