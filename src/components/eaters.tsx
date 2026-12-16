// Who has a meal (A34): how each of the two has it, and the guests. The meal menu and the usual
// meals of Configuración both edit it.
import { type Eaters, PEOPLE, type Plan, PRESENCES } from "@/core/model"
import { PRESENCE_NAME } from "@/core/people"
import { type Option, SelectField } from "./controls"
import { Stack } from "./layout"
import { Stepper } from "./quantities"

const OPTIONS: readonly Option[] = PRESENCES.map((p) => [p, PRESENCE_NAME[p]])

const ROW = "flex items-center justify-between gap-3"

export function EatersFields({
  plan,
  eaters,
  onEaters,
  label,
}: {
  readonly plan: Plan
  readonly eaters: Eaters
  readonly onEaters: (e: Eaters) => void
  /** The meal these eaters are for, which each field's label names. */
  readonly label: string
}) {
  return (
    <Stack gap="sm">
      {PEOPLE.map((who) => (
        <div key={who} className={ROW}>
          <span>{plan.people[who].name}</span>
          <SelectField
            value={eaters[who]}
            options={OPTIONS}
            label={`${plan.people[who].name}, ${label}`}
            onValue={(v) => {
              const p = PRESENCES.find((x) => x === v)
              if (p) onEaters({ ...eaters, [who]: p })
            }}
          />
        </div>
      ))}
      <div className={ROW}>
        <span>Invitados</span>
        <Stepper
          value={eaters.guests}
          min={0}
          label={`Invitados, ${label}`}
          onValue={(n) => onEaters({ ...eaters, guests: n })}
        />
      </div>
    </Stack>
  )
}
