// Datos: exportar el plan a un archivo, importarlo de vuelta, y borrar todo para empezar de cero.
import { DownloadIcon, UploadIcon } from "lucide-react"
import { useState } from "react"
import { FilePicker } from "@/components/controls"
import { Button } from "@/components/ui/button"
import type { Day } from "@/core/days"
import { emptyPlan, type Plan } from "@/core/model"
import { downloadPlan, type ImportProblem, readPlanFile } from "@/effects/file"
import { notify, replace } from "@/effects/store"
import { data as looks } from "@/looks/data-looks"
import { layout } from "@/looks/layout-looks"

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

async function importFile(f: File): Promise<void> {
  const read = await readPlanFile(f)
  if (read.ok) replace(read.value, `Importado ${f.name}`)
  else notify(problemText(read.error))
}

export function DataView({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [erasing, setErasing] = useState(false)
  const meals = Object.keys(plan.meals).length
  return (
    <div className={layout.page}>
      <h1 className={layout.title}>Datos</h1>
      <div className={looks.counts}>
        <span>
          <b>{plan.recipes.length}</b> recetas
        </span>
        <span>
          <b>{Object.keys(plan.ingredients).length}</b> ingredientes
        </span>
        <span>
          <b>{plan.cookings.length}</b> cocciones
        </span>
        <span>
          <b>{meals}</b> comidas cambiadas
        </span>
      </div>
      <div className={looks.block}>
        <h2 className={layout.section}>Archivo</h2>
        <p className={looks.text}>
          Todo se guarda en este navegador. Exportá un archivo para tener una copia o pasarlo a otro
          dispositivo, e importalo ahí: reemplaza lo que haya, y se puede deshacer.
        </p>
        <div className={looks.acts}>
          <Button variant="outline" onClick={() => downloadPlan(plan, today)}>
            <DownloadIcon />
            Exportar
          </Button>
          <FilePicker accept="application/json,.json" onFile={(f) => void importFile(f)}>
            <UploadIcon />
            Importar
          </FilePicker>
        </div>
      </div>
      <div className={looks.block}>
        <h2 className={layout.section}>Empezar de cero</h2>
        <p className={looks.text}>
          Borra las recetas, los ingredientes, las cocciones y las compras.
        </p>
        {erasing ? (
          <div className={looks.confirm}>
            <span className={layout.grow}>
              ¿Borrar todo? Se puede deshacer hasta cerrar la app.
            </span>
            <Button variant="outline" onClick={() => setErasing(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                replace(emptyPlan(), "Datos borrados")
                setErasing(false)
              }}
            >
              Borrar todo
            </Button>
          </div>
        ) : (
          <Button variant="destructive" onClick={() => setErasing(true)}>
            Borrar todo
          </Button>
        )}
      </div>
    </div>
  )
}
