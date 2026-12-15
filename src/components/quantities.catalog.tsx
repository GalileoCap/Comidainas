// A dish with its recipe's dot, a count with its icon, and the − n + stepper.
import { CircleDotIcon, UserIcon } from "lucide-react"
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { LENTEJAS, TARTA } from "@/catalogue/sample"
import { useSample } from "@/catalogue/use-sample"
import { Row } from "./layout"
import { Dish, Qty, Stepper } from "./quantities"

function Dishes() {
  const { plan } = useSample()
  return (
    <Row gap="lg">
      <Dish plan={plan} recipe={TARTA} />
      <Dish plan={plan} recipe={LENTEJAS} proposal />
    </Row>
  )
}

function Step() {
  const [n, setN] = useState(2)
  return <Stepper value={n} min={1} label="Personas" onValue={setN} />
}

export const entry: Entry = {
  tier: "standard",
  name: "Platos y cantidades",
  use: "Dish nombra una receta con el punto de su color, hueco si es una propuesta. Qty es un número con el ícono de lo que cuenta. Stepper sube y baja un número sin pasar de su mínimo.",
  variants: [
    { name: "Platos", about: "Uno decidido y uno propuesto.", draw: Dishes },
    {
      name: "Cantidades",
      about: "Platos y personas.",
      draw: () => (
        <Row gap="lg">
          <Qty n={4} icon={CircleDotIcon} title="platos" />
          <Qty n={2} icon={UserIcon} title="personas" />
        </Row>
      ),
    },
    { name: "Stepper", about: "Las personas de una comida.", draw: Step },
  ],
}
