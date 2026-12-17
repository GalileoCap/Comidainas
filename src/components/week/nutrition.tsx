// The week's nutrition under its days (A10, A35): the two people side by side, each metric as a bar
// that says whether it is met, short or over, what is off first, and the recipes that fix it.
import { ChevronDownIcon, ChevronRightIcon, CircleHelpIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { recipeById } from "@/core/batches"
import type { Day } from "@/core/days"
import { removeCooking } from "@/core/edits"
import { amount, quantity } from "@/core/format"
import type { Metric, MetricKey } from "@/core/metrics"
import { PEOPLE, type Person, type Plan, type RecipeId, type Snack } from "@/core/model"
import { type WeekNutrition, weekNutrition } from "@/core/nutrition"
import {
  cookingToDrop,
  type Fix,
  fixesFor,
  type Standing,
  standing,
  type WeekAt,
} from "@/core/nutrition-fixes"
import { proposeRecipe } from "@/core/recommend"
import { addDaily } from "@/core/snacks"
import { act, notify } from "@/effects/store"
import { cn } from "@/lib/cn"
import { Chip, PlainButton } from "../controls"
import { Explain, Row, Section, Stack, Text } from "../layout"
import { PopMenu } from "../pop-menu"
import { Dish } from "../quantities"

type Weeks = Readonly<Record<Person, WeekNutrition>>

/** What a tap on a fix's recipe does: propose it in the week, or take its cooking out. */
type OnFix = (how: "add" | "drop", r: RecipeId) => void

/** A metric of each person, or nothing for someone whose week does not show it. */
type Line = { readonly key: MetricKey; readonly of: Readonly<Record<Person, Metric | undefined>> }

const STATUS: Readonly<Record<Standing, string>> = {
  met: "Bien",
  short: "Falta",
  over: "Sobra",
  none: "",
}

const goalText = (m: Metric): string =>
  m.min !== undefined && m.max !== undefined
    ? `entre ${amount(m.min)} y ${amount(m.max)}`
    : m.min !== undefined
      ? `al menos ${amount(m.min)}`
      : m.max !== undefined
        ? `como mucho ${amount(m.max)}`
        : "sin meta"

const valueText = (m: Metric): string =>
  m.value === null ? "sin datos" : `${amount(m.value)} ${m.unit}`.trim()

/** How far along its goal a metric is, as the share of the bar it fills. */
function fill(m: Metric): number {
  const goal = m.min ?? m.max
  if (m.value === null || goal === undefined) return 0
  return goal === 0 ? (m.value > 0 ? 1 : 0) : Math.min(1, m.value / goal)
}

function Gauge({ m }: { readonly m: Metric | undefined }) {
  if (!m) return <Text tone="faint">—</Text>
  const s = standing(m)
  return (
    <span className="flex flex-col gap-0.5" title={`${valueText(m)}, ${goalText(m)}`}>
      <span className="h-2 overflow-hidden rounded-full bg-muted">
        <span
          className={cn("block h-full w-(--fill) rounded-full", s === "met" ? "bg-good" : "bg-bad")}
          style={{ "--fill": `${Math.round(fill(m) * 100)}%` }}
        />
      </span>
      <Text tone={s === "met" ? "good" : "bad"} small>
        {STATUS[s]}
      </Text>
    </span>
  )
}

/** The metric's numbers for each person and where its goal comes from, behind a question mark. */
function About({ plan, line }: { readonly plan: Plan; readonly line: Line }) {
  const any = PEOPLE.map((p) => line.of[p]).find((m) => m !== undefined)
  if (!any) return null
  return (
    <PopMenu
      label={`De dónde sale ${any.name.toLowerCase()}`}
      className="inline-flex text-muted-foreground hover:text-foreground"
      renderMenu={() => (
        <Stack gap="xs">
          {PEOPLE.map((p) => {
            const m = line.of[p]
            return (
              m && (
                <span key={p}>
                  {plan.people[p].name}: {valueText(m)}, {goalText(m)}
                </span>
              )
            )
          })}
          <Text tone="muted" small>
            {any.source}, evidencia {any.evidence}
          </Text>
        </Stack>
      )}
    >
      <CircleHelpIcon className="size-3.5" />
    </PopMenu>
  )
}

/** What the fixes of a line need: each person's week, where the fixes act, and what a tap does. */
/** One more of a snack every day of these people's usual. */
type OnDaily = (who: readonly Person[], s: Snack) => void

type Fixing = {
  readonly weeks: Weeks
  readonly at: WeekAt
  readonly onFix: OnFix
  readonly onDaily: OnDaily
}

type Group = { who: Person[]; verb: "Sumá" | "Sacá"; fix: Fix }

/** A fix that a tap applies: a recipe to propose or take out, or one a day between meals. */
const FIX_LINK = "rounded-md px-1 hover:bg-muted"

/** What a group says when it names no recipe. */
const noneText = (g: Group): string =>
  g.fix.noRoom
    ? "las recetas que lo traen no entran en la semana"
    : g.verb === "Sumá"
      ? "ninguna receta del recetario lo trae"
      : "nada de la semana lo trae"

/** The recipes that fix a line, once for everyone who has the same ones. */
function Fixes({
  plan,
  line,
  fixing,
}: {
  readonly plan: Plan
  readonly line: Line
  readonly fixing: Fixing
}) {
  const { weeks, at, onFix, onDaily } = fixing
  const groups = new Map<string, Group>()
  for (const p of PEOPLE) {
    const m = line.of[p]
    if (!m) continue
    const s = standing(m)
    if (s !== "short" && s !== "over") continue
    const fix = fixesFor(plan, weeks[p], m, p, at)
    const verb = s === "short" ? "Sumá" : "Sacá"
    const daily = fix.daily && ("ingredient" in fix.daily ? fix.daily.ingredient : "")
    const k = `${verb} ${fix.recipes.join()} ${fix.noRoom} ${daily}`
    const g = groups.get(k)
    if (g) g.who.push(p)
    else groups.set(k, { who: [p], verb, fix })
  }
  const several = groups.size > 1
  return [...groups.values()].map((g) => (
    <span
      key={g.who.join()}
      className="col-span-full flex flex-wrap items-center gap-x-3 pb-1 text-small"
    >
      <Text tone="muted">
        {several
          ? `${g.who.map((p) => plan.people[p].name).join(" y ")}, ${g.verb.toLowerCase()}`
          : g.verb}
        :
      </Text>
      {g.fix.recipes.map((id) =>
        g.verb === "Sacá" && cookingToDrop(plan, at.days, at.today, id) === null ? (
          <span key={id} title="Ya está cocinada" className="px-1 opacity-60">
            <Dish plan={plan} recipe={id} />
          </span>
        ) : (
          <PlainButton
            key={id}
            title={g.verb === "Sumá" ? "Proponerla en la semana" : "Sacar su cocción de la semana"}
            className={FIX_LINK}
            onClick={() => onFix(g.verb === "Sumá" ? "add" : "drop", id)}
          >
            <Dish plan={plan} recipe={id} />
          </PlainButton>
        ),
      )}
      {g.fix.daily && <Daily plan={plan} snack={g.fix.daily} onAdd={(s) => onDaily(g.who, s)} />}
      {g.fix.recipes.length === 0 && !g.fix.daily && <Text tone="muted">{noneText(g)}</Text>}
    </span>
  ))
}

/** "Sumá" one a day of an ingredient between meals, to the usual of each person in the line. */
function Daily({
  plan,
  snack,
  onAdd,
}: {
  readonly plan: Plan
  readonly snack: Snack
  readonly onAdd: (s: Snack) => void
}) {
  if (!("ingredient" in snack)) return null
  const ing = plan.ingredients[snack.ingredient]
  if (ing?.kind !== "food") return null
  return (
    <PlainButton
      title="Sumarlo todos los días a lo habitual de entre comidas"
      className={FIX_LINK}
      onClick={() => onAdd(snack)}
    >
      {quantity(ing, snack.amount)} de {ing.name.toLowerCase()} por día
    </PlainButton>
  )
}

function MetricLine({
  plan,
  line,
  fixing,
}: {
  readonly plan: Plan
  readonly line: Line
  readonly fixing: Fixing
}) {
  return (
    <div className="col-span-full grid grid-cols-subgrid items-center gap-y-1 border-b py-2">
      <Name plan={plan} line={line} />
      {PEOPLE.map((p) => (
        <Gauge key={p} m={line.of[p]} />
      ))}
      <Fixes plan={plan} line={line} fixing={fixing} />
    </div>
  )
}

/** A metric's name, with the question mark that opens its numbers. */
function Name({ plan, line }: { readonly plan: Plan; readonly line: Line }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {PEOPLE.map((p) => line.of[p]?.name).find((n) => n !== undefined)}
      <About plan={plan} line={line} />
    </span>
  )
}

/** A metric with no goal: only its value, for each person. */
function ValueLine({ plan, line }: { readonly plan: Plan; readonly line: Line }) {
  return (
    <div className="col-span-full grid grid-cols-subgrid items-baseline border-b py-1.5">
      <Name plan={plan} line={line} />
      {PEOPLE.map((p) => {
        const m = line.of[p]
        return (
          <Text key={p} tone="muted">
            {m ? valueText(m) : "—"}
          </Text>
        )
      })}
    </div>
  )
}

/** Where a line goes: off its goal for someone, on it for everyone, or with no goal. */
function placeOf(line: Line): "off" | "met" | "none" {
  const s = PEOPLE.flatMap((p) => {
    const m = line.of[p]
    return m ? [standing(m)] : []
  })
  if (s.some((x) => x === "short" || x === "over")) return "off"
  return s.includes("met") ? "met" : "none"
}

function Table({
  plan,
  weeks,
  children,
}: {
  readonly plan: Plan
  readonly weeks: Weeks
  readonly children: ReactNode
}) {
  return (
    <div className="grid max-w-2xl grid-cols-[minmax(7rem,1fr)_minmax(3.5rem,8rem)_minmax(3.5rem,8rem)] gap-x-4">
      <span />
      {PEOPLE.map((p) => (
        <span key={p} className="flex flex-col">
          <Text strong>{plan.people[p].name}</Text>
          <Text tone="muted" small>
            {weeks[p].counted} de {weeks[p].meals} comidas
          </Text>
        </span>
      ))}
      {children}
    </div>
  )
}

/** A group's heading, which opens and closes the group when it has `onToggle`. */
function Heading({
  open,
  onToggle,
  children,
}: {
  readonly open?: boolean
  readonly onToggle?: () => void
  readonly children: ReactNode
}) {
  if (!onToggle) return <h3 className="col-span-full pt-3 font-semibold">{children}</h3>
  const Icon = open ? ChevronDownIcon : ChevronRightIcon
  return (
    <h3 className="col-span-full pt-3">
      <PlainButton
        aria-expanded={open}
        className="inline-flex items-center gap-1 font-semibold"
        onClick={onToggle}
      >
        <Icon className="size-4" />
        {children}
      </PlainButton>
    </h3>
  )
}

/** What the week could not count or should know, for each person. */
function notesOf(plan: Plan, weeks: Weeks): readonly string[] {
  const out = new Set<string>()
  for (const p of PEOPLE) {
    const n = weeks[p]
    const info = plan.people[p]
    if (n.meatMeals > 0)
      out.add(
        `${info.name} no come carne ni pescado, y ${n.meatMeals === 1 ? "una comida suya tiene" : `${n.meatMeals} comidas suyas tienen`}.`,
      )
    if (n.missing.length > 0)
      out.add(`Faltan los datos de ${n.missing.join(", ")}: cargalos en Configuración.`)
    if (n.untabled.length > 0)
      out.add(
        `Fibra, proteína, energía y sodio no cuentan ${n.untabled.join(", ")}, que no tienen fila de la tabla: elegila en Configuración.`,
      )
  }
  return [...out]
}

export function NutritionSection({
  plan,
  week,
  today,
}: {
  readonly plan: Plan
  readonly week: readonly Day[]
  /** Proposals go on the days after it, as Completar's do. */
  readonly today: Day
}) {
  const [scaled, setScaled] = useState(true)
  const [showMet, setShowMet] = useState(false)
  const [showNone, setShowNone] = useState(false)
  const fix: OnFix = (how, id) => {
    const r = recipeById(plan, id)
    if (!r) return
    if (how === "add") {
      const next = proposeRecipe(plan, week, today, r)
      if (next) act(() => next)
      else notify(`La semana no tiene lugar para ${r.name}`)
      return
    }
    const c = cookingToDrop(plan, week, today, id)
    if (c) act((p) => removeCooking(p, c))
    else notify(`${r.name} ya está cocinada`)
  }
  const weeks: Weeks = {
    owner: weekNutrition(plan, week, { scaled, person: "owner" }),
    partner: weekNutrition(plan, week, { scaled, person: "partner" }),
  }
  const daily: OnDaily = (who, snack) =>
    act((p) => who.reduce((out, person) => addDaily(out, person, snack, today), p))
  const fixing: Fixing = { weeks, at: { days: week, today }, onFix: fix, onDaily: daily }
  const keys = [...new Set(PEOPLE.flatMap((p) => weeks[p].metrics.map((m) => m.key)))]
  const lines: readonly Line[] = keys.map((key) => ({
    key,
    of: {
      owner: weeks.owner.metrics.find((m) => m.key === key),
      partner: weeks.partner.metrics.find((m) => m.key === key),
    },
  }))
  const off = lines.filter((l) => placeOf(l) === "off")
  const met = lines.filter((l) => placeOf(l) === "met")
  const none = lines.filter((l) => placeOf(l) === "none")
  return (
    <Section title="Nutrición de la semana">
      <Row gap="sm">
        <Chip on={scaled} onClick={() => setScaled(true)}>
          Metas para las comidas contadas
        </Chip>
        <Chip on={!scaled} onClick={() => setScaled(false)}>
          Para la semana entera
        </Chip>
      </Row>
      <Table plan={plan} weeks={weeks}>
        {off.length > 0 && <Heading>Para corregir</Heading>}
        {off.map((l) => (
          <MetricLine key={l.key} plan={plan} line={l} fixing={fixing} />
        ))}
        {met.length > 0 && (
          <Heading open={showMet} onToggle={() => setShowMet(!showMet)}>
            Cumplido ({met.length})
          </Heading>
        )}
        {showMet && met.map((l) => <MetricLine key={l.key} plan={plan} line={l} fixing={fixing} />)}
        {none.length > 0 && (
          <Heading open={showNone} onToggle={() => setShowNone(!showNone)}>
            Sin meta ({none.length})
          </Heading>
        )}
        {showNone && none.map((l) => <ValueLine key={l.key} plan={plan} line={l} />)}
      </Table>
      {notesOf(plan, weeks).map((s) => (
        <Explain key={s}>{s}</Explain>
      ))}
    </Section>
  )
}
