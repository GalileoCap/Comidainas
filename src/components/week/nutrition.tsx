// The week's nutrition under its days (A10): each metric with its value, its goal and where the
// goal comes from, and what the week could not count.
import { CheckIcon, MinusIcon, TriangleAlertIcon } from "lucide-react"
import { useState } from "react"
import type { Day } from "@/core/days"
import { amount } from "@/core/format"
import { PEOPLE, type Person, type Plan } from "@/core/model"
import { type Metric, weekNutrition } from "@/core/nutrition"
import { cn } from "@/lib/cn"
import { Chip } from "../controls"
import { Explain, Row, Section, Text } from "../layout"
import { ICON } from "../shared-looks"

const goalText = (m: Metric): string =>
  m.value === null
    ? "sin datos todavía"
    : m.min !== undefined && m.max !== undefined
      ? `entre ${amount(m.min)} y ${amount(m.max)}`
      : m.min !== undefined
        ? `al menos ${amount(m.min)}`
        : m.max !== undefined
          ? `como mucho ${amount(m.max)}`
          : "sin meta"

function MetricRow({ m }: { readonly m: Metric }) {
  const Icon = m.met === null ? MinusIcon : m.met ? CheckIcon : TriangleAlertIcon
  return (
    <div className="col-span-full grid grid-cols-subgrid items-baseline gap-x-3 border-b py-1.5">
      <Icon
        className={cn(
          ICON,
          "translate-y-0.5 self-start",
          m.met === null ? "text-muted-foreground" : m.met ? "text-good" : "text-bad",
        )}
      />
      <span>{m.name}</span>
      <span className="text-right tabular-nums">
        {m.value === null ? (
          <Text tone="muted">—</Text>
        ) : (
          <>
            <b className="font-semibold">{amount(m.value)}</b> <Text tone="muted">{m.unit}</Text>
          </>
        )}
      </span>
      {/* On the phone the goal and the source go under the name. */}
      <span className="max-md:col-start-2">
        <Text tone="muted">{goalText(m)}</Text>
      </span>
      <span className="max-md:col-span-2 max-md:col-start-2">
        <Text tone="faint" small>
          {m.source}, evidencia {m.evidence}
        </Text>
      </span>
    </div>
  )
}

export function NutritionSection({
  plan,
  week,
}: {
  readonly plan: Plan
  readonly week: readonly Day[]
}) {
  const [scaled, setScaled] = useState(true)
  const [person, setPerson] = useState<Person>("owner")
  const n = weekNutrition(plan, week, { scaled, person })
  const info = plan.people[person]
  const notes = [
    `Cuenta un plato por cada comida en casa o de vianda, y una vacía por cada una sin comer: ${n.counted} de ${n.meals} esta semana.`,
    n.unknownMeals === 1
      ? "La comida afuera o pedida no suma, porque no se sabe qué tenía."
      : n.unknownMeals > 1
        ? `Las ${n.unknownMeals} comidas afuera o pedidas no suman, porque no se sabe qué tenían.`
        : "",
    n.meatMeals > 0
      ? `${info.name} no come carne ni pescado, y ${n.meatMeals === 1 ? "una comida suya tiene" : `${n.meatMeals} comidas suyas tienen`}.`
      : "",
    info.vegetarian
      ? "Sin carne ni pescado, la vitamina B12 llega sólo del huevo, los lácteos o un suplemento, y la app no la mide (Melina 2016, evidencia fuerte)."
      : "",
    n.missing.length > 0
      ? `Faltan los datos de ${n.missing.join(", ")}: cargalos en Configuración.`
      : "",
    n.untabled.length > 0
      ? `Fibra, proteína, energía y sodio no cuentan ${n.untabled.join(", ")}, que no tienen fila de la tabla: elegila en Configuración.`
      : "",
  ].filter((s) => s !== "")
  return (
    <Section
      title="Nutrición de la semana"
      explain="Las metas son las de las guías alimentarias y las revisiones para un adulto, cada una con su fuente, y en Configuración se elige quién no come carne ni pescado. Las guías piden para todos los almuerzos y cenas de la semana: escaladas, las metas son para las comidas que se cuentan. El desayuno y la merienda no están en el calendario, así que fruta no tiene meta, y fibra, proteína y energía cuentan sólo el almuerzo y la cena. Los nutrientes salen de USDA FoodData Central."
    >
      <Row gap="sm">
        {PEOPLE.map((p) => (
          <Chip key={p} on={person === p} onClick={() => setPerson(p)}>
            {plan.people[p].name}
          </Chip>
        ))}
      </Row>
      <Row gap="sm">
        <Chip on={scaled} onClick={() => setScaled(true)}>
          Para {n.counted} comidas contadas
        </Chip>
        <Chip on={!scaled} onClick={() => setScaled(false)}>
          Para la semana entera
        </Chip>
      </Row>
      <div className="grid max-w-3xl grid-cols-[auto_1fr_auto] md:grid-cols-[auto_auto_auto_auto_1fr]">
        {n.metrics.map((m) => (
          <MetricRow key={m.key} m={m} />
        ))}
      </div>
      {notes.map((s) => (
        <Explain key={s}>{s}</Explain>
      ))}
    </Section>
  )
}
