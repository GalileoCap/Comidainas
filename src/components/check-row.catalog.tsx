// A row to tick, as shopping and the cooking's preparation use it.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { CheckRow } from "./check-row"

function Rows() {
  const [done, setDone] = useState(false)
  return (
    <div>
      <CheckRow checked={done} onToggle={() => setDone(!done)} amount="2 atados">
        Espinaca
      </CheckRow>
      <CheckRow checked onToggle={() => setDone(!done)}>
        Sartén
      </CheckRow>
    </div>
  )
}

export const entry: Entry = {
  tier: "standard",
  name: "Fila para tildar",
  use: "Algo que se tilda: una compra, un ingrediente o utensilio a tener listo. La cantidad va en su columna.",
  variants: [{ name: "Con y sin cantidad", about: "Tildada, se tacha.", draw: Rows }],
}
