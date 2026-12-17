// Hoy's card for what each of the two eats between meals (A38), to read: the Semana plans it.
import { AppleIcon } from "lucide-react"
import { recipeById, withoutProposals } from "@/core/batches"
import type { Day } from "@/core/days"
import { PEOPLE, type Plan } from "@/core/model"
import { portions, snackGaps } from "@/core/snack-cookings"
import { snacksOn, snacksText } from "@/core/snacks"
import { CardLabel, cardClass } from "../card"
import { Stack, Text } from "../layout"

/**
 * What each of the two eats between meals on the day, and the portions of a snack recipe with no
 * cooking decided. A day with nothing says so, to make it seen.
 */
export function SnacksCard({ plan, day }: { readonly plan: Plan; readonly day: Day }) {
  const lines = PEOPLE.map((who) => ({ who, text: snacksText(plan, snacksOn(plan, day, who)) }))
  const empty = lines.every((l) => l.text === "")
  const gaps = snackGaps(withoutProposals(plan), [day])
  return (
    <section className={cardClass({})}>
      <CardLabel icon={AppleIcon}>Entre comidas</CardLabel>
      <Stack gap="xs">
        {empty && <Text tone="muted">Nada. Se planea en la Semana.</Text>}
        {lines.map(
          (l) =>
            l.text !== "" && (
              <span key={l.who}>
                <Text tone="muted">{plan.people[l.who].name}:</Text> {l.text}
              </span>
            ),
        )}
        {gaps.map((g) => (
          <Text key={`${g.person}${g.recipe}`} tone="bad" small>
            {recipeById(plan, g.recipe)?.name}: {portions(g.missing)} sin cocción
          </Text>
        ))}
      </Stack>
    </section>
  )
}
