// Cooking mode: first getting ingredients and utensils ready, then one step at a time with a clock,
// alarms for the steps that run alone, and reminders of the cook's own.

import { BellIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { CheckRow } from "@/components/check-row"
import { IconButton, LinkButton, NumberField, PlainButton, TextField } from "@/components/controls"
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
import { amount, hm, mmss, relative } from "@/core/format"
import { type Placed, schedule, stepsOfDay, utensilsOf } from "@/core/kitchen"
import type { Plan } from "@/core/model"
import { nowMs, useSecondClock } from "@/effects/clock"
import { useKeys } from "@/effects/keys"
import { beep, keepAwake, useSilent } from "@/effects/sound"
import { cn } from "@/lib/cn"
import { cooking as looks } from "@/looks/cooking-looks"
import { layout } from "@/looks/layout-looks"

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

/** Brings the step the cook is on to the middle of the screen, when it becomes the one. */
const scrollHere = (el: HTMLElement | null): void => el?.scrollIntoView({ block: "center" })

/** Seconds between beeps while an alarm rings. */
const BEEP_EVERY = 3
const DEFAULT_REMINDER_MINUTES = 5
const DEFAULT_REMINDER = "Recordatorio"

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
  const [reminder, setReminder] = useState("")
  const [reminderMinutes, setReminderMinutes] = useState(DEFAULT_REMINDER_MINUTES)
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
        text: `${amount(i.amount * b.cooking.mult)} ${ing ? `${ing.unit} ${ing.name.toLowerCase()}` : i.ingredient}`,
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
  const stepClass = (n: number): string =>
    cn(looks.step, n === at && looks.now, n < at && looks.done)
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
    <div className={looks.overlay}>
      <div className={looks.bar}>
        <b>{batches.map((b) => b.recipe.name).join(" y ")}</b>
        <span className={looks.clock}>{mmss(seconds)}</span>
        <div className={looks.progress}>
          <div
            className={looks.fill}
            style={{ width: `${Math.min(100, (planned / Math.max(total, 1)) * 100)}%` }}
          />
        </div>
        <span className={layout.muted}>
          faltan ~{hm(Math.round(minutesLeft(session, order, total, seconds)))}
        </span>
        {silent && <span className={layout.muted}>sin sonido</span>}
        <LinkButton onClick={onClose}>Cerrar</LinkButton>
      </div>
      <div className={looks.steps}>
        <div ref={at === 0 ? scrollHere : null}>
          <PlainButton className={stepClass(0)} onClick={() => moveTo(0)}>
            <span className={looks.time}>0 min</span>
            <span>
              Preparar ingredientes y utensilios
              <small className={cn(looks.note, at === 0 && looks.noteNow)}>
                {ready.size} de {ingredients.length + utensils.length} listos
              </small>
            </span>
          </PlainButton>
        </div>
        {at === 0 && (
          <div className={looks.prep}>
            <h4 className={looks.prepHead}>Ingredientes</h4>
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
            <h4 className={looks.prepHead}>Utensilios</h4>
            {utensils.map((u) => (
              <CheckRow key={u} checked={ready.has(`u:${u}`)} onToggle={() => tick(`u:${u}`)}>
                {u}
              </CheckRow>
            ))}
          </div>
        )}
        {order.map((t, j) => (
          <div key={t.id} ref={j + 1 === at ? scrollHere : null}>
            <PlainButton className={stepClass(j + 1)} onClick={() => moveTo(j + 1)}>
              <span className={looks.time}>{hm(t.start)}</span>
              <span>
                {t.text}
                <small className={cn(looks.note, j + 1 === at && looks.noteNow)}>{detail(t)}</small>
              </span>
            </PlainButton>
          </div>
        ))}
        {at > order.length && (
          <div ref={scrollHere} className={stepClass(at)}>
            <span />
            <span>
              Terminaste
              <small className={cn(looks.note, looks.noteNow)}>
                A lavar: {utensils.join(", ")}
              </small>
            </span>
          </div>
        )}
        <div className={looks.bottom}>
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
        </div>
      </div>
      <div className={looks.side}>
        <h3 className={looks.sideHead}>Alarmas</h3>
        <div className={looks.sideBlock}>
          {session.alarms.map((a) => {
            const left = a.at - seconds
            return (
              <div key={a.id} className={looks.timer}>
                <span>{a.text}</span>
                <b className={cn(looks.left, left <= 0 && looks.due)}>
                  {left <= 0 ? "ya" : mmss(left)}
                </b>
                <PlainButton
                  className={looks.dark}
                  title="Un minuto más"
                  onClick={() => setSession((s) => snooze(s, a.id, seconds))}
                >
                  +1
                </PlainButton>
                <IconButton
                  icon={XIcon}
                  label="Cancelar"
                  className={looks.dark}
                  onClick={() => setSession((s) => cancel(s, a.id))}
                />
              </div>
            )
          })}
          {session.alarms.length === 0 && (
            <span className={looks.hint}>Los pasos que corren solos ponen una al marcarlos.</span>
          )}
        </div>
        <h3 className={looks.sideHead}>Recordatorio</h3>
        <form
          className={cn(looks.form, looks.sideBlock)}
          onSubmit={(e) => {
            e.preventDefault()
            const t = clock()
            setSession((s) => remind(s, reminder.trim() || DEFAULT_REMINDER, reminderMinutes, t))
            setReminder("")
          }}
        >
          <TextField
            value={reminder}
            onValue={setReminder}
            placeholder="Revisar los huevos"
            aria-label="Qué recordar"
            className={looks.field}
          />
          <NumberField
            value={reminderMinutes}
            onValue={setReminderMinutes}
            min={1}
            label="Minutos"
            className={looks.minutes}
          />
          <IconButton icon={BellIcon} label="Poner" type="submit" className={looks.dark} />
        </form>
        {batches.map((b) => (
          <div key={b.cooking.id}>
            <h3 className={looks.sideHead}>{b.recipe.name}</h3>
            <div className={looks.sideBlock}>
              {ingredients
                .filter((i) => i.key.startsWith(`i:${b.cooking.id}:`))
                .map((i) => (
                  <div key={i.key} className={looks.item}>
                    {i.text}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
      {rings.length > 0 && (
        <div className={looks.alarms}>
          {rings.map((a) => (
            <div key={a.id} className={looks.alarm}>
              <BellIcon />
              <span className={layout.grow}>{a.text}</span>
              <Button variant="outline" onClick={() => setSession((s) => snooze(s, a.id, seconds))}>
                +1 min
              </Button>
              <Button variant="outline" onClick={() => setSession((s) => cancel(s, a.id))}>
                Silenciar
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
