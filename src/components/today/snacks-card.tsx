// Hoy's card for what each of the two eats between meals (A38). It loads apart from Hoy, since its
// search field would take the first load over its budget (C1).
import { AppleIcon } from "lucide-react"
import type { Day } from "@/core/days"
import { short } from "@/core/format"
import { PEOPLE, type Plan } from "@/core/model"
import { ownSnacks, setDaySnacks, snacksOn, usualSnacks } from "@/core/snacks"
import { act } from "@/effects/store"
import { CardLabel, cardClass } from "../card"
import { LinkButton } from "../controls"
import { Row, Stack, Text } from "../layout"
import { SnacksFields } from "../snacks"

/** What each of the two eats between meals on the day (A38): the usual, changed for this day only. */
export function SnacksCard({ plan, day }: { readonly plan: Plan; readonly day: Day }) {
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
