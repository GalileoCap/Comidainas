// Despensa: what is in the kitchen of each counted food, how long it keeps, and the owner's count
// (A43), and when what lasts runs out (A44).
import { Page, Section } from "@/components/layout"
import { LastingList } from "@/components/pantry/lasting-list"
import { PantryList } from "@/components/pantry/pantry-list"
import type { Day } from "@/core/days"
import type { Plan } from "@/core/model"

export function PantryView({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <Page header={{ title: "Despensa" }}>
      <Section title="Lo contado">
        <PantryList plan={plan} today={today} />
      </Section>
      <Section title="Lo que dura">
        <LastingList plan={plan} today={today} />
      </Section>
    </Page>
  )
}
