// Hoy's card for what each of the two eats between meals (A38). It loads apart from Hoy, since its
// search field would take the first load over its budget (C1).
import { AppleIcon } from "lucide-react"
import { recipeById, withoutProposals } from "@/core/batches"
import { addDays, type Day } from "@/core/days"
import { short } from "@/core/format"
import { PEOPLE, type Person, type Plan } from "@/core/model"
import { coverGap, portions, type SnackGap, snackGaps } from "@/core/snack-cookings"
import { ownSnacks, setDaySnacks, snacksOn, usualSnacks } from "@/core/snacks"
import { act, notify } from "@/effects/store"
import { CardLabel, cardClass } from "../card"
import { LinkButton } from "../controls"
import { Row, Stack, Text } from "../layout"
import { SnacksFields } from "../snacks"

/** What each of the two eats between meals on the day (A38): the usual, changed for this day only. */
export function SnacksCard({
  plan,
  day,
  today,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
}) {
  return (
    <section className={cardClass({ big: true, wide: true })}>
      <CardLabel icon={AppleIcon}>Entre comidas</CardLabel>
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        {PEOPLE.map((who) => {
          const name = plan.people[who].name
          return (
            <Stack key={who} gap="sm">
              <Row gap="sm">
                <Text strong>{name}</Text>
                {ownSnacks(plan, day, who) && (
                  <LinkButton quiet onClick={() => act((p) => usualSnacks(p, day, who))}>
                    Volver a lo habitual
                  </LinkButton>
                )}
              </Row>
              <Uncooked plan={plan} day={day} today={today} who={who} />
              <SnacksFields
                plan={plan}
                snacks={snacksOn(plan, day, who)}
                label={`${name}, ${short(day)}`}
                edit={(p, s) => setDaySnacks(p, day, who, s)}
              />
            </Stack>
          )
        })}
      </div>
    </section>
  )
}

/** Cook a gap's recipe on its day, unless a proposal already covers it. */
function cook(plan: Plan, gap: SnackGap, days: readonly Day[]): void {
  const next = coverGap(plan, days, gap, false)
  if (next) act(() => next)
  else notify("Ya la cubre una propuesta: aceptala en la Semana")
}

/** The days a cooking made from Hoy looks ahead to cover, as Completar's week. */
const AHEAD = 7

/**
 * The portions of a snack recipe the day takes with no cooking to come from (A38), with the cooking
 * that covers them on that day.
 */
function Uncooked({
  plan,
  day,
  today,
  who,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
  readonly who: Person
}) {
  const days = Array.from({ length: AHEAD }, (_, n) => addDays(day, n))
  const gaps = snackGaps(withoutProposals(plan), [day]).filter((g) => g.person === who)
  return gaps.map((g) => (
    <Row key={g.recipe} gap="sm">
      <Text tone="bad" small>
        {recipeById(plan, g.recipe)?.name}: {portions(g.missing)} sin cocción
      </Text>
      <LinkButton quiet onClick={() => cook(plan, g, days)}>
        {day === today ? "Hacerla hoy" : "Hacerla ese día"}
      </LinkButton>
    </Row>
  ))
}
