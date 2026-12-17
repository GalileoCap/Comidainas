// What lasts a while (A44): when each runs out, counted from the last time it was ticked, and
// "Me quedé sin" to put it on the next trip.
import { LinkButton } from "@/components/controls"
import { Text } from "@/components/layout"
import type { Day } from "@/core/days"
import { dateLine } from "@/core/format"
import { type Lasting, lastingRows, sayLasting } from "@/core/lasting"
import type { Plan } from "@/core/model"
import { act } from "@/effects/store"

/** Where it stands, in words. */
const standing = (at: Lasting): string =>
  at.kind === "out"
    ? "Se terminó: va en la próxima compra"
    : at.kind === "unknown"
      ? "Todavía no lo tildaste en una compra"
      : `Se termina cerca del ${dateLine(at.runsOut)}`

export function LastingList({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const rows = lastingRows(plan, today)
  if (rows.length === 0)
    return (
      <Text tone="muted">
        Nada todavía. En Configuración, un ingrediente puede durar un tiempo en lugar de contarse.
      </Text>
    )
  return (
    <div>
      {rows.map((row) => (
        <div key={row.id} className="flex flex-wrap items-baseline gap-x-3 border-b py-2">
          <span className="font-medium">{row.name}</span>
          <Text tone={row.at.kind === "out" ? "bad" : "muted"} small>
            {standing(row.at)}
          </Text>
          {row.at.kind !== "out" && (
            <LinkButton
              quiet
              className="ml-auto"
              onClick={() => act((p) => sayLasting(p, row.id, "out", today), `Sin ${row.name}`)}
            >
              Me quedé sin
            </LinkButton>
          )}
        </div>
      ))}
    </div>
  )
}
