// The counted foods (A43): how much is left at the end of the day, until when each part keeps,
// a field to count it again, and a picker to start counting another.
import { Combobox } from "@/components/combobox"
import { NumberField, type Option } from "@/components/controls"
import { Explain, Text } from "@/components/layout"
import type { Day } from "@/core/days"
import { quantity, short } from "@/core/format"
import { ingredientId, type Plan } from "@/core/model"
import { type Lot, type PantryRow, pantryRows } from "@/core/stock"
import { setStock } from "@/core/stock-edits"
import { act } from "@/effects/store"
import { LIST_COLUMN } from "../shared-looks"

/** No food picked yet to start counting. */
const NONE_PICKED = ""

/** Until when each part keeps: "2 u hasta el jue 19 · 6 u hasta el sáb 21". */
const keeps = (row: PantryRow): string =>
  row.lots.map((l: Lot) => `${quantity(row.food, l.amount)} hasta el ${short(l.until)}`).join(" · ")

export function PantryList({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const rows = pantryRows(plan, today)
  const shown = new Set<string>(rows.map((r) => r.id))
  const others: readonly Option[] = Object.entries(plan.ingredients)
    .filter(([k, ing]) => ing.kind === "food" && !shown.has(k))
    .map(([k, ing]): Option => [k, ing.name])
    .toSorted((a, b) => a[1].localeCompare(b[1], "es"))
  return (
    <div className={LIST_COLUMN}>
      <Explain>
        Lo que queda al final de hoy: lo que contaste, más lo que tildaste en la lista, menos lo que
        usan las cocciones y lo que se come entre comidas. Si no coincide, escribí cuánto hay.
      </Explain>
      {rows.length === 0 && <Text tone="muted">Todavía no hay nada contado.</Text>}
      <div>
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-3 border-b py-2">
            <NumberField
              value={Number(row.total.toFixed(2))}
              min={0}
              decimals
              label={`Cuánto hay de ${row.food.name}`}
              onValue={(n) => act((p) => setStock(p, row.id, today, n))}
            />
            <span className="w-10 shrink-0 text-muted-foreground">{row.food.unit}</span>
            <span className="min-w-0">
              <span className="font-medium">{row.food.name}</span>
              {row.lots.length > 0 && (
                <Text tone="muted" small>
                  {" "}
                  {keeps(row)}
                </Text>
              )}
            </span>
          </div>
        ))}
      </div>
      <Combobox
        value={NONE_PICKED}
        options={others}
        onValue={(k) => act((p) => setStock(p, ingredientId(k), today, 0))}
        placeholder="Contar otro ingrediente"
        label="Contar otro ingrediente"
        className="max-w-xs"
      />
    </div>
  )
}
