// Sincronización: whether this device is up to date with its plan, the link that joins another
// device, a new token and leaving the plan (A45, docs/plan-sync.md).
import { CopyIcon, RefreshCwIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { Button } from "@/components/ui/button"
import { joinLink } from "@/core/join"
import { copyText } from "@/effects/clipboard"
import { notify } from "@/effects/store"
import { replaceToken, type SyncProblem, type SyncStatus } from "@/effects/sync"
import { Banner } from "../card"
import { Explain, Row, Stack, Text } from "../layout"

// The QR's encoder comes only when this section opens.
const Qr = lazy(() => import("../qr").then((m) => ({ default: m.Qr })))

/** What went wrong with the last sync, and what to do about it. */
export const problemText = (p: SyncProblem): string => {
  switch (p) {
    case "offline":
      return "Sin conexión. Los cambios esperan acá y se suben cuando vuelva."
    case "unauthorized":
      return "El servidor no reconoce el token. Si lo cambiaste en otro dispositivo, salí del plan y sumate con el link nuevo."
    case "clock":
      return "El reloj de este dispositivo está adelantado. Corregilo y volvé a sincronizar."
    case "server":
      return "El servidor respondió con un error. Se vuelve a intentar solo."
    case "outdated":
      return "Otro dispositivo usa una versión más nueva de la app. Recargá la página para actualizarla."
  }
}

const stateText = (s: SyncStatus): string => {
  if (s.syncing) return "Sincronizando…"
  if (s.pending === 1) return "1 cambio espera para subir."
  if (s.pending > 1) return `${s.pending} cambios esperan para subir.`
  return "Al día."
}

/** Whether this device is up to date, and a button that syncs now. */
export function SyncState({
  status,
  onSync,
}: {
  readonly status: SyncStatus
  readonly onSync: () => void
}) {
  return (
    <Stack gap="sm">
      <Row gap="md">
        <Text>{stateText(status)}</Text>
        <Button variant="outline" disabled={status.syncing} onClick={onSync}>
          <RefreshCwIcon />
          Sincronizar
        </Button>
      </Row>
      {status.problem !== null && <Text tone="bad">{problemText(status.problem)}</Text>}
    </Stack>
  )
}

async function copyLink(token: string): Promise<void> {
  const copied = await copyText(joinLink(token))
  notify(copied.ok ? "Link copiado" : "El navegador no dejó copiar. Copialo a mano.")
}

/** The link that joins another device, with its QR for a phone's camera. */
export function JoinAnother({ token }: { readonly token: string }) {
  const link = joinLink(token)
  return (
    <Stack gap="md">
      <Explain>
        Abrilo en el otro dispositivo, o apuntale la cámara del celular al QR. Quien tenga el link
        puede ver y cambiar el plan.
      </Explain>
      <Suspense>
        <Qr text={link} label="QR del link para sumarse al plan" />
      </Suspense>
      <Row gap="md">
        <Text tone="muted" small>
          <span className="break-all">{link}</span>
        </Text>
      </Row>
      <Row gap="md">
        <Button variant="outline" onClick={() => void copyLink(token)}>
          <CopyIcon />
          Copiar link
        </Button>
      </Row>
    </Stack>
  )
}

/**
 * Asks the server for a new token, and says how it went.
 * @effects calls the server, writes IndexedDB, the sync status and the store
 */
export async function rotateAndTell(): Promise<void> {
  const done = await replaceToken()
  if (done.ok) notify("Token nuevo. Los otros dispositivos se suman de nuevo con el link nuevo.")
  else if (done.error === "not-joined") notify("Este dispositivo no está en un plan.")
  else notify(problemText(done.error))
}

type Asking = "token" | "leave" | null

/** Token nuevo and Salir del plan, each asked once more before it acts. */
export function PlanActs({
  onRotate,
  onLeave,
}: {
  readonly onRotate: () => void
  readonly onLeave: () => void
}) {
  const [asking, setAsking] = useState<Asking>(null)
  const cancel = { label: "Cancelar", tone: "outline", press: () => setAsking(null) } as const
  if (asking === "token")
    return (
      <Banner
        acts={[
          cancel,
          {
            label: "Token nuevo",
            tone: "danger",
            press: () => {
              setAsking(null)
              onRotate()
            },
          },
        ]}
      >
        ¿Cambiar el token? El link de ahora deja de andar, y los otros dispositivos se suman de
        nuevo con el nuevo.
      </Banner>
    )
  if (asking === "leave")
    return (
      <Banner
        tone="danger"
        acts={[
          cancel,
          {
            label: "Salir del plan",
            tone: "danger",
            press: () => {
              setAsking(null)
              onLeave()
            },
          },
        ]}
      >
        ¿Salir del plan? Este dispositivo se queda sin él, y los demás lo siguen teniendo.
      </Banner>
    )
  return (
    <Row gap="md">
      <Button variant="outline" onClick={() => setAsking("token")}>
        Token nuevo
      </Button>
      <Button variant="destructive" onClick={() => setAsking("leave")}>
        Salir del plan
      </Button>
    </Row>
  )
}
