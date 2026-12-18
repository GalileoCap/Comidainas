// The cards of Hoy, over the sample plan: the meals, between meals, the cooking, the shopping and
// the fridge.
import type { Entry } from "@/catalogue/entry"
import { NOTHING, useSample } from "@/catalogue/use-sample"
import { withoutProposals } from "@/core/batches"
import { addDays } from "@/core/days"
import { tripOn } from "@/core/trips"
import { Grid } from "../layout"
import { CookCard, FridgeCard, MealCard, ShopCard } from "./cards"
import { SnacksCard } from "./snacks-card"

function Day({ ahead }: { readonly ahead: number }) {
  const { plan, today } = useSample()
  const day = addDays(today, ahead)
  const decided = withoutProposals(plan)
  const trip = tripOn(plan, day, today)
  return (
    <Grid>
      <MealCard plan={plan} decided={decided} day={day} meal="lunch" />
      <MealCard plan={plan} decided={decided} day={day} meal="dinner" />
      <SnacksCard plan={plan} day={day} />
      <CookCard plan={plan} decided={decided} day={day} today={today} onCook={NOTHING} />
      {trip.length > 0 && (
        <ShopCard plan={plan} day={day} today={today} items={trip} wide={false} />
      )}
      <FridgeCard plan={plan} decided={decided} day={day} today={today} wide={trip.length === 0} />
    </Grid>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Tarjetas de Hoy",
  use: "Lo que muestra Hoy de un día: cada comida (que abre sus opciones), lo de entre comidas de cada uno, la cocción con Empezar, lo que hay que comprar y lo que queda en la heladera. Son de Hoy: la Semana dibuja las comidas con su propia tarjeta.",
  variants: [
    {
      name: "Hoy",
      about: "Se cocina la tarta y quedan platos en la heladera.",
      draw: () => <Day ahead={0} />,
    },
    { name: "Mañana", about: "Cena afuera y se cocina un snack.", draw: () => <Day ahead={1} /> },
  ],
}
