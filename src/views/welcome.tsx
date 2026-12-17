// The screen of the first visit, before this device has a plan.
import { Page } from "@/components/layout"
import { Welcome } from "@/components/welcome/welcome"
import { joinPlan, startPlan } from "@/effects/sync"

export function WelcomeView() {
  return (
    <Page header={{ title: "Comidainas" }}>
      <Welcome onCreate={startPlan} onJoin={joinPlan} />
    </Page>
  )
}
