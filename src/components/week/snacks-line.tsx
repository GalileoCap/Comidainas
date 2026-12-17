// What the two eat between meals on a day of the Semana (A38): a line under the meals, and its menu
// to change it for that day and cook a snack recipe that lacks a cooking.
import { recipeById } from "@/core/batches"
import { addDays, type Day } from "@/core/days"
import { short } from "@/core/format"
import { PEOPLE, type Plan } from "@/core/model"
import { coverGap, portions, type SnackGap, snackGaps } from "@/core/snack-cookings"
import { ownSnacks, setDaySnacks, snacksOn, snacksText, usualSnacks } from "@/core/snacks"
import { act } from "@/effects/store"
import { cn } from "@/lib/cn"
import { cardClass } from "../card"
import { LinkButton } from "../controls"
import { Row, Stack, Text } from "../layout"
import { PopMenu } from "../pop-menu"
import { SnacksFields } from "../snacks"

/** The days a cooking made for a gap looks ahead to cover, as Completar's week. */
const AHEAD = 7

/** A gap as its line says it: "Licuado: 1 porción sin cocción". */
const gapText = (plan: Plan, g: SnackGap): string =>
  `${recipeById(plan, g.recipe)?.name}: ${portions(g.missing)} sin cocción`

export function SnacksLine({ plan, day }: { readonly plan: Plan; readonly day: Day }) {
  const lines = PEOPLE.map((who) => ({ who, text: snacksText(plan, snacksOn(plan, day, who)) }))
  const gaps = snackGaps(plan, [day])
  const empty = lines.every((l) => l.text === "")
  return (
    <PopMenu
      wide
      label={`${short(day)}, entre comidas: opciones`}
      className={cn(
        empty
          ? "self-start rounded-lg border border-dashed border-foreground/25 px-3 py-1 text-small text-muted-foreground hover:border-primary hover:text-foreground"
          : cn(cardClass({ lifts: true }), "flex flex-col gap-0.5 text-small"),
      )}
      renderMenu={() => <SnacksMenu plan={plan} day={day} />}
    >
      {empty ? (
        "+ Entre comidas"
      ) : (
        <>
          <Text tone="muted">Entre comidas</Text>
          {lines.map(
            (l) =>
              l.text !== "" && (
                <span key={l.who}>
                  <Text tone="muted">{plan.people[l.who].name}:</Text> {l.text}
                </span>
              ),
          )}
          {gaps.map((g) => (
            <Text key={`${g.person}${g.recipe}`} tone="bad">
              {gapText(plan, g)}
            </Text>
          ))}
        </>
      )}
    </PopMenu>
  )
}

/** Each one's snacks of the day, to change for that day only, and the cooking of a gap. */
function SnacksMenu({ plan, day }: { readonly plan: Plan; readonly day: Day }) {
  const days = Array.from({ length: AHEAD }, (_, n) => addDays(day, n))
  return (
    <Stack gap="lg">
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
            {snackGaps(plan, [day])
              .filter((g) => g.person === who)
              .map((g) => (
                <Row key={g.recipe} gap="sm">
                  <Text tone="bad" small>
                    {gapText(plan, g)}
                  </Text>
                  <LinkButton quiet onClick={() => act((p) => coverGap(p, days, g, false) ?? p)}>
                    Cocinarla ese día
                  </LinkButton>
                </Row>
              ))}
          </Stack>
        )
      })}
    </Stack>
  )
}
