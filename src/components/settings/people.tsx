// The two people as Configuración edits them (A34): each one's name, diet and weight (A37), who
// usually has each meal of the week, and what each usually eats between meals (A38).
import { Fragment, useState } from "react"
import type { Day, Weekday } from "@/core/days"
import { MEAL_NAME, WEEKDAY_LONG } from "@/core/format"
import { MEALS, PEOPLE, type Person, type Plan } from "@/core/model"
import { setPersonName, setUsualEaters, setVegetarian, setWeight } from "@/core/settings"
import { everyDaySnacks, setUsualSnacks } from "@/core/snacks"
import { act, notify } from "@/effects/store"
import { Chip, CommitField, LinkButton, NumberField } from "../controls"
import { EatersFields } from "../eaters"
import { Row, Stack, Text } from "../layout"
import { SnacksFields } from "../snacks"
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

/** What each person usually eats between meals, a row per weekday (A38). */
export function UsualSnacks({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [who, setWho] = useState<Person>("owner")
  const name = plan.people[who].name
  return (
    <Stack gap="md">
      <Row gap="sm">
        {PEOPLE.map((p) => (
          <Chip key={p} on={who === p} onClick={() => setWho(p)}>
            {plan.people[p].name}
          </Chip>
        ))}
      </Row>
      <div className="grid max-w-2xl items-start gap-x-4 gap-y-2 md:grid-cols-[6rem_1fr_auto] md:gap-y-4">
        {WEEK.map((d) => (
          <Fragment key={d}>
            <span>{WEEKDAY_LONG[d]}</span>
            <SnacksFields
              plan={plan}
              snacks={plan.snacks[who][d]}
              label={`${name}, ${WEEKDAY_LONG[d].toLowerCase()}`}
              edit={(p, s) => setUsualSnacks(p, who, d, s, today)}
            />
            <LinkButton quiet onClick={() => act((p) => everyDaySnacks(p, who, d, today))}>
              Copiar a todos los días
            </LinkButton>
          </Fragment>
        ))}
      </div>
    </Stack>
  )
}
