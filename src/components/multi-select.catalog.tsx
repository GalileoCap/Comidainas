// A button that opens a list of boxes.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { MultiSelect } from "./multi-select"

function Pick() {
  const [chosen, setChosen] = useState<readonly string[]>(["olla grande"])
  return (
    <MultiSelect
      label="Usa"
      options={[
        ["olla grande", "olla grande"],
        ["sartén", "sartén"],
        ["bowl", "bowl"],
      ]}
      chosen={chosen}
      onChosen={setChosen}
      empty="nada"
    />
  )
}

export const entry: Entry = {
  tier: "standard",
  name: "Selección múltiple",
  use: "Elegir varios de una lista sin que se cierre al tildar: los utensilios o ingredientes de un paso.",
  variants: [{ name: "Utensilios", about: "El botón dice lo elegido.", draw: Pick }],
}
