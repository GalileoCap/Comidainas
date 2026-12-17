// The two people as Configuración edits them (A34): each one's name, diet and weight (A37), who
// usually has each meal of the week, and what each usually eats between meals (A38).
import { XIcon } from "lucide-react"
import { Fragment, useState } from "react"
import { type Day, WEEK, type Weekday } from "@/core/days"
import { MEAL_NAME, WEEKDAY_LETTER, WEEKDAY_LONG, WEEKDAY_SHORT } from "@/core/format"
import {
  type Eaters,
  MEALS,
  type Meal,
  PEOPLE,
  type Person,
  type Plan,
  PRESENCES,
} from "@/core/model"
import { PRESENCE_NAME } from "@/core/people"
import { setPersonName, setUsualEaters, setVegetarian, setWeight } from "@/core/settings"
import { setUsualAmount, setUsualDays, usualItems, withHowMuch } from "@/core/snacks"
import { act, notify } from "@/effects/store"
import { Chip, CommitField, IconButton, NumberField, type Option, SelectField } from "../controls"
import { Row, Stack, Text } from "../layout"
import { Stepper } from "../quantities"
import { AddSnack, SnackAmount, snackKey, snackName } from "../snacks"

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

/** Who usually has each meal: one meal at a time, a row per weekday and a column per person. */
export function UsualEaters({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [meal, setMeal] = useState<Meal>("lunch")
  const set = (day: Weekday, e: Eaters): void => act((p) => setUsualEaters(p, day, meal, e, today))
  return (
    <Stack gap="md">
      <Row gap="sm">
        {MEALS.map((m) => (
          <Chip key={m} on={meal === m} onClick={() => setMeal(m)}>
            {MEAL_NAME[m]}
          </Chip>
        ))}
      </Row>
      <div className="grid max-w-md grid-cols-[auto_1fr_1fr_auto] items-center gap-x-3 gap-y-1.5">
        <span />
        {PEOPLE.map((who) => (
          <Text key={who} tone="muted" small>
            {plan.people[who].name}
          </Text>
        ))}
        <Text tone="muted" small>
          Invitados
        </Text>
        {WEEK.map((d) => {
          const e = plan.eaters[d][meal]
          const when = `${MEAL_NAME[meal].toLowerCase()} del ${WEEKDAY_LONG[d]}`
          return (
            <Fragment key={d}>
              <span>{WEEKDAY_SHORT[d]}</span>
              {PEOPLE.map((who) => (
                <SelectField
                  key={who}
                  value={e[who]}
                  options={PRESENCE_OPTIONS}
                  label={`${plan.people[who].name}, ${when}`}
                  onValue={(v) => {
                    const presence = PRESENCES.find((x) => x === v)
                    if (presence) set(d, { ...e, [who]: presence })
                  }}
                />
              ))}
              <Stepper
                value={e.guests}
                min={0}
                label={`Invitados, ${when}`}
                onValue={(n) => set(d, { ...e, guests: n })}
              />
            </Fragment>
          )
        })}
      </div>
    </Stack>
  )
}

const PRESENCE_OPTIONS: readonly Option[] = PRESENCES.map((p) => [p, PRESENCE_NAME[p]])

/** A weekday toggle: one letter in a round pill. */
const DAY_CHIP = "size-8 px-0 text-center"

/**
 * What each person usually eats between meals (A38): a line per thing, with its amount and the
 * weekdays it is eaten. A day of the Semana changes it for that day.
 */
export function UsualSnacks({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [who, setWho] = useState<Person>("owner")
  const name = plan.people[who].name
  const items = usualItems(plan, who)
  return (
    <Stack gap="md">
      <Row gap="sm">
        {PEOPLE.map((p) => (
          <Chip key={p} on={who === p} onClick={() => setWho(p)}>
            {plan.people[p].name}
          </Chip>
        ))}
      </Row>
      {items.length > 0 && (
        <div className="max-w-2xl">
          {items.map(({ snack, days }) => {
            const what = `${snackName(plan, snack)}, ${name}`
            return (
              <div
                key={snackKey(snack)}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b py-2"
              >
                <span className="min-w-32 flex-1">{snackName(plan, snack)}</span>
                <SnackAmount
                  plan={plan}
                  snack={snack}
                  label={what}
                  onAmount={(n) => act((p) => setUsualAmount(p, who, withHowMuch(snack, n), today))}
                />
                <Row gap="xs">
                  {WEEK.map((d) => {
                    const on = days.includes(d)
                    const next = on ? days.filter((x) => x !== d) : [...days, d]
                    return (
                      <Chip
                        key={d}
                        on={on}
                        className={DAY_CHIP}
                        aria-label={`${what}, ${WEEKDAY_LONG[d]}`}
                        onClick={() => act((p) => setUsualDays(p, who, snack, next, today))}
                      >
                        {WEEKDAY_LETTER[d]}
                      </Chip>
                    )
                  })}
                </Row>
                <IconButton
                  icon={XIcon}
                  label={`Sacar ${what}`}
                  onClick={() => act((p) => setUsualDays(p, who, snack, NO_DAYS, today))}
                />
              </div>
            )
          })}
        </div>
      )}
      <AddSnack
        plan={plan}
        taken={items.map((i) => i.snack)}
        label={name}
        add={(p, s) => setUsualDays(p, who, s, WEEK, today)}
      />
    </Stack>
  )
}

/** A thing eaten on no weekday: it leaves the usual. */
const NO_DAYS: readonly Weekday[] = []
