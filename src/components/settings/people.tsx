// The two people as Configuración edits them (A34): each one's name, diet and weight (A37), and
// who usually has each meal of the week.
import type { Day, Weekday } from "@/core/days"
import { MEAL_NAME, WEEKDAY_LONG } from "@/core/format"
import { MEALS, PEOPLE, type Person, type Plan } from "@/core/model"
import { setPersonName, setUsualEaters, setVegetarian, setWeight } from "@/core/settings"
import { act, notify } from "@/effects/store"
import { Chip, CommitField, NumberField } from "../controls"
import { EatersFields } from "../eaters"
import { Text } from "../layout"
import { WEEK } from "./kitchen"

/** What the weight field shows before it is loaded: the week shows protein with no goal. */
const NO_WEIGHT = 0

/** Each person's name, whether they are vegetarian, and their weight. */
export function PeopleList({ plan }: { readonly plan: Plan }) {
  return (
    <div className="grid max-w-sm grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-1.5">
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
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <NumberField
          value={info.weight ?? NO_WEIGHT}
          min={NO_WEIGHT}
          decimals
          label={`Peso de ${info.name} en kg`}
          onValue={(kg) => act((p) => setWeight(p, who, kg))}
        />
        kg
      </span>
    </>
  )
}

/** Who usually has each meal, a row per weekday. */
export function UsualEaters({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr_1fr] gap-x-6 gap-y-3">
      <span />
      {MEALS.map((m) => (
        <Text key={m} tone="muted">
          {MEAL_NAME[m]}
        </Text>
      ))}
      {WEEK.map((w) => (
        <UsualRow key={w} plan={plan} day={w} today={today} />
      ))}
    </div>
  )
}

function UsualRow({
  plan,
  day,
  today,
}: {
  readonly plan: Plan
  readonly day: Weekday
  readonly today: Day
}) {
  return (
    <>
      <span>{WEEKDAY_LONG[day]}</span>
      {MEALS.map((m) => (
        <EatersFields
          key={m}
          plan={plan}
          eaters={plan.eaters[day][m]}
          label={`${MEAL_NAME[m].toLowerCase()} del ${WEEKDAY_LONG[day]}`}
          onEaters={(e) => act((p) => setUsualEaters(p, day, m, e, today))}
        />
      ))}
    </>
  )
}
