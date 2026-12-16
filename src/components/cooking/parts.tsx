// The cooking mode's pieces: the frame over the whole app, its bar, the steps in a column, the
// dark side with the alarms, and the alarms that ring on top.
import { BellIcon, XIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
import { hm, mmss } from "@/core/format"
import { cn } from "@/lib/cn"
import { IconButton, LinkButton, NumberField, PlainButton, TextField } from "../controls"
import { Text } from "../layout"

/** The frame: the bar on top, the steps, the side, and what rings over all of it. */
export function CookingFrame({
  bar,
  side,
  ringing,
  children,
}: {
  readonly bar: ReactNode
  readonly side: ReactNode
  readonly ringing: ReactNode
  readonly children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-20 overflow-auto bg-background md:grid md:grid-cols-[1fr_320px] md:grid-rows-[auto_1fr] md:overflow-hidden">
      {bar}
      <div className="relative px-4 pt-3.5 pb-24 md:overflow-auto md:px-12 md:pt-5 md:pb-32">
        {children}
      </div>
      <div className="relative bg-side px-4 pt-5 pb-24 text-side-foreground md:overflow-auto md:p-5.5">
        {side}
      </div>
      {ringing}
    </div>
  )
}

export function CookingBar({
  title,
  seconds,
  done,
  minutesLeft,
  silent,
  onClose,
}: {
  readonly title: string
  readonly seconds: number
  /** How far along the plan is, from 0 to 1. */
  readonly done: number
  readonly minutesLeft: number
  readonly silent: boolean
  readonly onClose: () => void
}) {
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2.5 border-b bg-background px-4 py-2.5 md:col-span-2 md:gap-4 md:px-6 md:py-3">
      <b>{title}</b>
      <span className="text-figure font-semibold tabular-nums">{mmss(seconds)}</span>
      <div className="h-1.5 min-w-20 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-primary"
          // The bar's length is the session's progress, a number no class can hold.
          style={{ width: `${Math.min(100, done * 100)}%` }}
        />
      </div>
      <Text tone="muted">faltan ~{hm(Math.round(minutesLeft))}</Text>
      {silent && <Text tone="muted">sin sonido</Text>}
      <LinkButton onClick={onClose}>Cerrar</LinkButton>
    </div>
  )
}

/** Brings the step the cook is on to the middle of the screen, when it becomes the one. */
const scrollHere = (el: HTMLElement | null): void => el?.scrollIntoView({ block: "center" })

export type StepState = "done" | "now" | "later"

/** A step of the column: its time, what to do and its detail. Pressing it moves there. */
export function CookStep({
  time,
  text,
  note,
  state,
  onPress,
}: {
  readonly time: string
  readonly text: string
  readonly note: string
  readonly state: StepState
  /** Absent on the last line, which only says it is over. */
  readonly onPress?: () => void
}) {
  const now = state === "now"
  const body = (
    <>
      <span className="pt-1 text-small tabular-nums">{time}</span>
      <span>
        {text}
        <small className={cn("block text-small font-normal", now && "text-muted-foreground")}>
          {note}
        </small>
      </span>
    </>
  )
  const look = cn(
    "grid w-full grid-cols-[56px_1fr] gap-3 py-3 text-lead text-muted-foreground/50",
    now && "text-2xl font-medium text-foreground",
    state === "done" && "line-through",
  )
  return (
    <div ref={now ? scrollHere : null}>
      {onPress ? (
        <PlainButton className={look} onClick={onPress}>
          {body}
        </PlainButton>
      ) : (
        <div className={look}>{body}</div>
      )}
    </div>
  )
}

/** What to have ready before the first step, in two columns on the computer. */
export function PrepColumns({ children }: { readonly children: ReactNode }) {
  return <div className="mt-2.5 md:ml-17 md:columns-2">{children}</div>
}

export function PrepHead({ children }: { readonly children: ReactNode }) {
  return (
    <h4 className="mt-3 mb-1.5 text-small font-medium text-muted-foreground first:mt-0">
      {children}
    </h4>
  )
}

/** Anterior and the button that moves on, fixed at the bottom of the steps. */
export function CookingFoot({ children }: { readonly children: ReactNode }) {
  return (
    <div className="fixed right-0 bottom-0 left-0 flex gap-2.5 bg-linear-to-b from-transparent to-background to-30% px-4 py-3 md:right-80 md:px-12 md:py-4">
      {children}
    </div>
  )
}

/** A part of the dark side under its small heading. */
export function SideBlock({
  title,
  children,
}: {
  readonly title: string
  readonly children: ReactNode
}) {
  return (
    <div className="mb-5.5">
      <h3 className="mb-2 text-small font-medium text-side-muted">{title}</h3>
      {children}
    </div>
  )
}

export function SideHint({ children }: { readonly children: ReactNode }) {
  return <span className="text-side-muted">{children}</span>
}

export function SideLine({ children }: { readonly children: ReactNode }) {
  return <div className="py-0.5">{children}</div>
}

const DARK =
  "h-auto rounded-sm bg-side-raised px-1.5 text-xs leading-4.5 text-side-foreground hover:bg-side-hover"

/** An alarm counting down, with a minute more and cancel. */
export function TimerRow({
  text,
  left,
  onSnooze,
  onCancel,
}: {
  readonly text: string
  /** Seconds to go; zero or less is due. */
  readonly left: number
  readonly onSnooze: () => void
  readonly onCancel: () => void
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5 border-b border-side-raised py-1.5">
      <span>{text}</span>
      <b
        className={cn(
          "min-w-10 text-right font-medium tabular-nums",
          left <= 0 ? "text-due" : "text-timer",
        )}
      >
        {left <= 0 ? "ya" : mmss(left)}
      </b>
      <PlainButton className={DARK} title="Un minuto más" onClick={onSnooze}>
        +1
      </PlainButton>
      <IconButton icon={XIcon} label="Cancelar" className={DARK} onClick={onCancel} />
    </div>
  )
}

/** A reminder of the cook's own: what, and in how many minutes. */
export function ReminderForm({
  initialMinutes,
  onRemind,
}: {
  readonly initialMinutes: number
  readonly onRemind: (text: string, minutes: number) => void
}) {
  const [text, setText] = useState("")
  const [minutes, setMinutes] = useState(initialMinutes)
  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        onRemind(text.trim(), minutes)
        setText("")
      }}
    >
      <TextField
        value={text}
        onValue={setText}
        placeholder="Revisar los huevos"
        aria-label="Qué recordar"
        className="min-w-0 flex-1 border-0 bg-side-raised text-side-foreground"
      />
      <NumberField
        value={minutes}
        onValue={setMinutes}
        min={1}
        label="Minutos"
        className="w-14 border-0 bg-side-raised text-side-foreground"
      />
      <IconButton icon={BellIcon} label="Poner" type="submit" className={DARK} />
    </form>
  )
}

/** The alarms ringing, on top of everything until silenced. */
export function Ringing({ children }: { readonly children: ReactNode }) {
  return (
    <div className="fixed top-17.5 right-3 left-3 z-30 flex flex-col gap-2 md:right-auto md:left-1/2 md:-translate-x-1/2">
      {children}
    </div>
  )
}

export function RingingAlarm({
  text,
  onSnooze,
  onSilence,
}: {
  readonly text: string
  readonly onSnooze: () => void
  readonly onSilence: () => void
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-alarm py-2.5 pr-3 pl-4 font-semibold text-alarm-foreground shadow-xl [&>svg]:size-4">
      <BellIcon />
      <span className="flex-1">{text}</span>
      <Button variant="outline" onClick={onSnooze}>
        +1 min
      </Button>
      <Button variant="outline" onClick={onSilence}>
        Silenciar
      </Button>
    </div>
  )
}
