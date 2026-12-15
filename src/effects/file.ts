// Exporting the plan to a file and importing it back (A3).
import type { Day } from "@/core/days"
import { type DecodeError, decodeExport, exportPlan } from "@/core/document"
import type { Plan } from "@/core/model"
import { err, type Result } from "@/core/result"

export type ImportProblem =
  { readonly kind: "unreadable" } | { readonly kind: "not-json" } | DecodeError

/** The file's name for a day: `comidainas-2026-12-14.json`. */
const exportName = (day: Day): string => `comidainas-${day}.json`

/**
 * Hand the browser the plan as a JSON file to save.
 * @effects writes a file through the browser's download
 */
export function downloadPlan(plan: Plan, day: Day): void {
  const blob = new Blob([JSON.stringify(exportPlan(plan), null, 2)], {
    type: "application/json",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = exportName(day)
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Read a file the owner picked and decode it as a plan.
 * @effects reads a file
 */
export async function readPlanFile(file: Blob): Promise<Result<Plan, ImportProblem>> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return err({ kind: "unreadable" })
  }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return err({ kind: "not-json" })
  }
  return decodeExport(raw)
}
