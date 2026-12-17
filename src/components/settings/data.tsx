// The plan as a file: exporting it, importing one in its place, and erasing it all.
import { DownloadIcon, UploadIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { Day } from "@/core/days"
import { emptyPlan, onThisDevice, type Plan } from "@/core/model"
import { downloadPlan, type ImportProblem, readPlanFile } from "@/effects/file"
import { notify, replace } from "@/effects/store"
import { Banner } from "../card"
import { FilePicker } from "../controls"
import { Row } from "../layout"

/** What went wrong with a file, and where in it. */
const problemText = (p: ImportProblem): string => {
  switch (p.kind) {
    case "unreadable":
      return "No se pudo leer el archivo"
    case "not-json":
      return "El archivo no es JSON"
    case "not-an-object":
      return "El archivo no es un plan de Comidainas"
    case "unknown-version":
      return `El archivo es de una versión que no conozco (${p.version})`
    case "invalid":
      return `El archivo tiene un dato que no sirve en ${p.at}`
  }
}

async function importFile(plan: Plan, f: File): Promise<void> {
  const read = await readPlanFile(f)
  if (read.ok) replace(onThisDevice(plan, read.value), `Importado ${f.name}`)
  else notify(problemText(read.error))
}

export function FileActs({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <Row gap="md">
      <Button variant="outline" onClick={() => downloadPlan(plan, today)}>
        <DownloadIcon />
        Exportar
      </Button>
      <FilePicker accept="application/json,.json" onFile={(f) => void importFile(plan, f)}>
        <UploadIcon />
        Importar
      </FilePicker>
    </Row>
  )
}

/** Borrar todo, asked once more before it erases. */
export function EraseAll({ plan }: { readonly plan: Plan }) {
  const [erasing, setErasing] = useState(false)
  if (!erasing)
    return (
      <Row gap="md">
        <Button variant="destructive" onClick={() => setErasing(true)}>
          Borrar todo
        </Button>
      </Row>
    )
  return (
    <Banner
      tone="danger"
      acts={[
        { label: "Cancelar", tone: "outline", press: () => setErasing(false) },
        {
          label: "Borrar todo",
          tone: "danger",
          press: () => {
            replace(onThisDevice(plan, emptyPlan(plan.device)), "Datos borrados")
            setErasing(false)
          },
        },
      ]}
    >
      ¿Borrar todo? Se puede deshacer hasta cerrar la app.
    </Banner>
  )
}
