// The native controls, each wrapped once: buttons without a look, links, icons, chips and fields.
import { DownloadIcon, PencilIcon } from "lucide-react"
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { NOTHING } from "@/catalogue/use-sample"
import {
  Chip,
  CommitField,
  FilePicker,
  IconButton,
  LinkButton,
  NumberField,
  PlainButton,
  RemovablePill,
  SearchField,
  SelectField,
  TextArea,
  TextField,
} from "./controls"
import { Row, Stack, Text } from "./layout"

function Fields() {
  const [n, setN] = useState(4)
  const [text, setText] = useState("")
  const [name, setName] = useState("Tarta")
  const [unit, setUnit] = useState("g")
  return (
    <Stack gap="md">
      <Row gap="md">
        <NumberField label="Platos" value={n} min={1} onValue={setN} />
        <TextField value={text} onValue={setText} placeholder="Texto" />
        <CommitField value={name} onCommit={setName} aria-label="Nombre" />
        <SelectField
          label="Unidad"
          value={unit}
          options={[
            ["g", "g"],
            ["kg", "kg"],
          ]}
          onValue={setUnit}
        />
      </Row>
      <Text tone="muted">
        {n} · {text} · {name} · {unit}
      </Text>
    </Stack>
  )
}

function Search() {
  const [text, setText] = useState("")
  return <SearchField value={text} onValue={setText} label="Buscar" />
}

function Chips() {
  const [on, setOn] = useState(true)
  return (
    <Row gap="sm">
      <Chip on={on} onClick={() => setOn(!on)}>
        Corre solo
      </Chip>
      <Chip on={!on} onClick={() => setOn(!on)}>
        No el mismo día
      </Chip>
    </Row>
  )
}

function Pills() {
  const [left, setLeft] = useState(["tabla", "olla grande", "sartén"])
  return (
    <Row gap="sm">
      {left.map((u) => (
        <RemovablePill
          key={u}
          label={`Sacar ${u}`}
          onRemove={() => setLeft(left.filter((x) => x !== u))}
        >
          {u}
        </RemovablePill>
      ))}
    </Row>
  )
}

function Area() {
  const [text, setText] = useState("Tarta de espinaca\n- 2 atados de espinaca")
  return <TextArea value={text} onValue={setText} aria-label="Receta como texto" />
}

export const entry: Entry = {
  tier: "standard",
  name: "Controles",
  use: "Una pantalla nunca escribe un botón ni un campo nativo: usa estos. Button (de ui) para acciones con peso, LinkButton para una acción liviana, IconButton para un ícono solo con su nombre, Chip para algo prendido o apagado, RemovablePill para algo de una lista que se saca, PlainButton para una tarjeta o fila que actúa. NumberField toma números, CommitField pasa el texto al salir, TextField al tipear. Para elegir de una lista larga, o crear, está el Combobox.",
  variants: [
    {
      name: "Botones livianos",
      about:
        "Un link que actúa, el gris chico, un ícono con su nombre y una fila sin aspecto propio.",
      draw: () => (
        <Row gap="lg">
          <LinkButton onClick={NOTHING}>+ Ingrediente</LinkButton>
          <LinkButton quiet onClick={NOTHING}>
            No cocino hoy
          </LinkButton>
          <IconButton icon={PencilIcon} label="Editar" onClick={NOTHING} />
          <PlainButton onClick={NOTHING}>Una fila que actúa</PlainButton>
          <FilePicker accept=".json" onFile={NOTHING}>
            <DownloadIcon />
            Elegir archivo
          </FilePicker>
        </Row>
      ),
    },
    {
      name: "Chips",
      about: "Prendido u apagado, como el tipo de receta o los días sin compras.",
      draw: Chips,
    },
    {
      name: "Pastillas que se sacan",
      about: "Los utensilios o las otras unidades de un ingrediente, cada una con su cruz.",
      draw: Pills,
    },
    {
      name: "Campos",
      about: "Número, texto, texto que se confirma y select nativo.",
      draw: Fields,
    },
    { name: "Búsqueda", about: "La caja de buscar de las recetas y del catálogo.", draw: Search },
    { name: "Texto largo", about: "La receta pegada como texto.", draw: Area },
  ],
}
