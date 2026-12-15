// The combobox, one value with a line to create, and the multiselect with its tags.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { Combobox, MultiSelect } from "./combobox"
import type { Option } from "./controls"
import { Text } from "./layout"

const UTENSILS: readonly Option[] = [
  ["bowl", "bowl"],
  ["olla grande", "olla grande"],
  ["sartén", "sartén"],
  ["tabla", "tabla"],
]

function One() {
  const [options, setOptions] = useState<readonly Option[]>([
    ["Guisos", "Guisos"],
    ["Tartas", "Tartas"],
  ])
  const [value, setValue] = useState("Tartas")
  return (
    <Combobox
      label="Categoría"
      value={value}
      options={options}
      onValue={setValue}
      create={{
        text: (typed) => `Nueva categoría: ${typed}`,
        onCreate: (typed) => {
          setOptions([...options, [typed, typed]])
          setValue(typed)
        },
      }}
      placeholder="Elegir"
      className="w-48"
    />
  )
}

function Several({ start }: { readonly start: readonly string[] }) {
  const [chosen, setChosen] = useState(start)
  return (
    <MultiSelect
      label="Usa"
      options={UTENSILS}
      chosen={chosen}
      onChosen={setChosen}
      empty="nada"
      className="w-72"
    />
  )
}

export const entry: Entry = {
  tier: "standard",
  name: "Combobox y multiselect",
  use: "Elegir de una lista que se filtra al escribir. El Combobox toma uno y, con `create`, ofrece al final crear lo escrito: la categoría y el ingrediente de una receta. El MultiSelect toma varios, que quedan como etiquetas en el campo: los utensilios, ingredientes y pasos previos de un paso. Para dos o tres opciones fijas va el SelectField nativo.",
  variants: [
    {
      name: "Combobox",
      about: "Escribí algo que no está para ver la línea de crear.",
      draw: One,
    },
    {
      name: "Multiselect",
      about: "Las etiquetas se sacan con su cruz, y la lista queda abierta al elegir.",
      draw: () => <Several start={["olla grande", "tabla"]} />,
    },
    {
      name: "Multiselect vacío",
      about: "Dice qué significa no elegir nada.",
      draw: () => (
        <>
          <Several start={[]} />
          <Text tone="muted" small>
            En un paso, sin utensilios es «nada».
          </Text>
        </>
      ),
    },
  ],
}
