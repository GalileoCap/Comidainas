// Cooking mode: first getting ingredients and utensils ready, then one step at a time with a clock,
// alarms for the steps that run alone, and reminders of the cook's own.

import { useEffect, useState } from "react"
import { CheckRow } from "@/components/check-row"
import {
  CookingBar,
  CookingFoot,
  CookingFrame,
  CookStep,
  PrepColumns,
  PrepHead,
  ReminderForm,
  Ringing,
  RingingAlarm,
  SideBlock,
  SideHint,
  SideLine,
  type StepState,
  TimerRow,
} from "@/components/cooking/parts"
import { Button } from "@/components/ui/button"
import { type Batch, batchOf, cookingById, withoutProposals } from "@/core/batches"
import {
  cancel,
  goTo,
  minutesLeft,
  remind,
  ringing,
  type Session,
  snooze,
  startSession,
} from "@/core/cooking-session"
import type { Day } from "@/core/days"
import { hm, ingredientLine, relative } from "@/core/format"
import { type Placed, schedule, stepsOfDay, utensilsOf } from "@/core/kitchen"
import type { Plan } from "@/core/model"
import { nowMs, useSecondClock } from "@/effects/clock"
import { useKeys } from "@/effects/keys"
import { beep, keepAwake, useSilent } from "@/effects/sound"

/** The day's plan as it was when the cook opened it, so editing the plan meanwhile does not move it. */
type Frozen = {
  readonly order: readonly Placed[]
  readonly total: number
  readonly utensils: readonly string[]
  readonly batches: readonly Batch[]
}

function freeze(plan: Plan, day: Day): Frozen {
  const decided = withoutProposals(plan)
  const tasks = stepsOfDay(decided, day)
  const { placed, total } = schedule(tasks, plan.utensils)
  const ids = [...new Set(tasks.flatMap((t) => (t.cooking === null ? [] : [t.cooking])))]
  const batches = ids.flatMap((id) => {
    const c = cookingById(decided, id)
    const b = c && batchOf(decided, c)
    return b ? [b] : []
  })
  return { order: placed, total, utensils: utensilsOf(tasks), batches }
}

/** Seconds between beeps while an alarm rings. */
const BEEP_EVERY = 3
const DEFAULT_REMINDER_MINUTES = 5
const DEFAULT_REMINDER = "Recordatorio"

const stateOf = (n: number, at: number): StepState => (n === at ? "now" : n < at ? "done" : "later")

export function CookingView({
  plan,
  day,
  today,
  onClose,
}: {
  readonly plan: Plan
  readonly day: Day
  readonly today: Day
  readonly onClose: () => void
}) {
  const [frozen] = useState(() => freeze(plan, day))
  const { order, total, utensils, batches } = frozen
  const [session, setSession] = useState<Session>(startSession)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set())
  const silent = useSilent()
  const now = useSecondClock()
  const seconds = startedAt === null ? 0 : Math.max(0, (now - startedAt) / 1000)
  const rings = ringing(session, seconds)
  const at = session.at

  useEffect(() => keepAwake(), [])
  const beat = rings.length > 0 ? Math.floor(seconds / BEEP_EVERY) : -1
  useEffect(() => {
    if (beat >= 0) beep()
  }, [beat])

  /** The session's clock, started by the first move forward. */
  const clock = (): number => {
    if (startedAt !== null) return seconds
    setStartedAt(nowMs())
    return 0
  }
  const moveTo = (n: number): void => {
    const t = n > at ? clock() : seconds
    setSession((s) => goTo(s, order, n, t))
  }
  useKeys((k) => {
    if (k.key === " " || k.key === "ArrowDown" || k.key === "ArrowRight") {
      k.prevent()
      moveTo(at + 1)
    }
    if (k.key === "ArrowUp" || k.key === "ArrowLeft") moveTo(at - 1)
  })

  const ingredients = batches.flatMap((b) =>
    b.recipe.ingredients.map((i) => {
      const ing = plan.ingredients[i.ingredient]
      return {
        key: `i:${b.cooking.id}:${i.ingredient}`,
        text: ing ? ingredientLine(ing, i.amount * b.cooking.mult) : i.ingredient,
        recipe: b.recipe.name,
      }
    }),
  )
  const tick = (key: string): void =>
    setReady((r) => {
      const next = new Set(r)
      if (!next.delete(key)) next.add(key)
      return next
    })
  const planned = at <= 0 ? 0 : at > order.length ? total : (order[at - 1]?.start ?? total)
  const action =
    at === 0 ? "Empezar" : at > order.length ? null : order[at - 1]?.passive ? "Puesto" : "Hecho"
  const detail = (t: Placed): string =>
    [
      `${t.minutes} min${t.passive ? ", corre solo" : ""}`,
      t.ingredients.map((i) => plan.ingredients[i]?.name.toLowerCase()).join(", "),
      t.utensils.join(", "),
      t.for !== null && t.for !== day ? `para ${relative(t.for, today)}` : "",
    ]
      .filter(Boolean)
      .join(" · ")

  return (
    <CookingFrame
      bar={
        <CookingBar
          title={batches.map((b) => b.recipe.name).join(" y ")}
          seconds={seconds}
          done={planned / Math.max(total, 1)}
          minutesLeft={minutesLeft(session, order, total, seconds)}
          silent={silent}
          onClose={onClose}
        />
      }
      side={
        <>
          <SideBlock title="Alarmas">
            {session.alarms.map((a) => (
              <TimerRow
                key={a.id}
                text={a.text}
                left={a.at - seconds}
                onSnooze={() => setSession((s) => snooze(s, a.id, seconds))}
                onCancel={() => setSession((s) => cancel(s, a.id))}
              />
            ))}
            {session.alarms.length === 0 && (
              <SideHint>Los pasos que corren solos ponen una al marcarlos.</SideHint>
            )}
          </SideBlock>
          <SideBlock title="Recordatorio">
            <ReminderForm
              initialMinutes={DEFAULT_REMINDER_MINUTES}
              onRemind={(text, minutes) => {
                const t = clock()
                setSession((s) => remind(s, text || DEFAULT_REMINDER, minutes, t))
              }}
            />
          </SideBlock>
          {batches.map((b) => (
            <SideBlock key={b.cooking.id} title={b.recipe.name}>
              {ingredients
                .filter((i) => i.key.startsWith(`i:${b.cooking.id}:`))
                .map((i) => (
                  <SideLine key={i.key}>{i.text}</SideLine>
                ))}
            </SideBlock>
          ))}
        </>
      }
      ringing={
        rings.length > 0 && (
          <Ringing>
            {rings.map((a) => (
              <RingingAlarm
                key={a.id}
                text={a.text}
                onSnooze={() => setSession((s) => snooze(s, a.id, seconds))}
                onSilence={() => setSession((s) => cancel(s, a.id))}
              />
            ))}
          </Ringing>
        )
      }
    >
      <CookStep
        time="0 min"
        text="Preparar ingredientes y utensilios"
        note={`${ready.size} de ${ingredients.length + utensils.length} listos`}
        state={stateOf(0, at)}
        onPress={() => moveTo(0)}
      />
      {at === 0 && (
        <PrepColumns>
          <PrepHead>Ingredientes</PrepHead>
          {ingredients.map((i) => (
            <CheckRow
              key={i.key}
              checked={ready.has(i.key)}
              onToggle={() => tick(i.key)}
              title={i.recipe}
            >
              {i.text}
            </CheckRow>
          ))}
          <PrepHead>Utensilios</PrepHead>
          {utensils.map((u) => (
            <CheckRow key={u} checked={ready.has(`u:${u}`)} onToggle={() => tick(`u:${u}`)}>
              {u}
            </CheckRow>
          ))}
        </PrepColumns>
      )}
      {order.map((t, j) => (
        <CookStep
          key={t.id}
          time={hm(t.start)}
          text={t.text}
          note={detail(t)}
          state={stateOf(j + 1, at)}
          onPress={() => moveTo(j + 1)}
        />
      ))}
      {at > order.length && (
        <CookStep time="" text="Terminaste" note={`A lavar: ${utensils.join(", ")}`} state="now" />
      )}
      <CookingFoot>
        {at > 0 && (
          <Button variant="outline" onClick={() => moveTo(at - 1)}>
            Anterior
          </Button>
        )}
        {action === null ? (
          <Button onClick={onClose}>Cerrar</Button>
        ) : (
          <Button onClick={() => moveTo(at + 1)}>{action}</Button>
        )}
      </CookingFoot>
    </CookingFrame>
  )
}
