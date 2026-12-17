// What lasts a while.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { LastingList } from "./lasting-list"

function Sample() {
  const { plan, today } = useSample()
  return <LastingList plan={plan} today={today} />
}

export const entry: Entry = {
  tier: "special",
  name: "Lo que dura",
  use: "Lo que dura un tiempo, con cuándo se termina y Me quedé sin (A44). Lo muestra la Despensa.",
  variants: [
    {
      name: "Aceite, provenzal y pimentón",
      about:
        "El aceite se terminó, el provenzal se termina en unos días, y el pimentón nunca se tildó.",
      draw: Sample,
    },
  ],
}
