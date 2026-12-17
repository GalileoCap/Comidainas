// Despensa: what is in the kitchen of each counted food, how long it keeps, and the owner's count.
import { Page } from "@/components/layout"
import { PantryList } from "@/components/pantry/pantry-list"
import type { Day } from "@/core/days"
import type { Plan } from "@/core/model"

export function PantryView({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <Page header={{ title: "Despensa" }}>
      <PantryList plan={plan} today={today} />
    </Page>
  )
}
