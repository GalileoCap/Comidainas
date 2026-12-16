// The two people as Configuración edits them (A34): each one's name and diet, and who usually has
// each meal of the week.
import type { Weekday } from "@/core/days"
import { MEAL_NAME, WEEKDAY_LONG } from "@/core/format"
import { MEALS, PEOPLE, type Person, type Plan } from "@/core/model"
import { setPersonName, setUsualEaters, setVegetarian } from "@/core/settings"
import { act, notify } from "@/effects/store"
import { Chip, CommitField } from "../controls"
import { EatersFields } from "../eaters"
import { Text } from "../layout"
import { WEEK } from "./kitchen"

/** Each person's name and whether they are vegetarian. */
export function PeopleList({ plan }: { readonly plan: Plan }) {
  return (
    <div className="grid max-w-sm grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
      {PEOPLE.map((who) => (
        <PersonRow key={who} plan={plan} who={who} />
      ))}
    </div>
  )
}

function PersonRow({ plan, who }: { readonly plan: Plan; readonly who: Person }) {
  const info = plan.people[who]
  const rename = (name: string): void => {
    const next = setPersonName(plan, who, name)
    if (next) act(() => next)
    else notify("El nombre no puede quedar vacío")
  }
  return (
    <>
      <CommitField value={info.name} aria-label={`Nombre de ${info.name}`} onCommit={rename} />
      <Chip
        on={info.vegetarian === true}
        onClick={() => act((p) => setVegetarian(p, who, info.vegetarian !== true))}
      >
        Sin carne ni pescado
      </Chip>
    </>
  )
}

/** Who usually has each meal, a row per weekday. */
export function UsualEaters({ plan }: { readonly plan: Plan }) {
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr_1fr] gap-x-6 gap-y-3">
      <span />
      {MEALS.map((m) => (
        <Text key={m} tone="muted">
          {MEAL_NAME[m]}
        </Text>
      ))}
      {WEEK.map((w) => (
        <UsualRow key={w} plan={plan} day={w} />
      ))}
    </div>
  )
}

function UsualRow({ plan, day }: { readonly plan: Plan; readonly day: Weekday }) {
  return (
    <>
      <span>{WEEKDAY_LONG[day]}</span>
      {MEALS.map((m) => (
        <EatersFields
          key={m}
          plan={plan}
          eaters={plan.eaters[day][m]}
          label={`${MEAL_NAME[m].toLowerCase()} del ${WEEKDAY_LONG[day]}`}
          onEaters={(e) => act((p) => setUsualEaters(p, day, m, e))}
        />
      ))}
    </>
  )
}
