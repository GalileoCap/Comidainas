// Sincronización's pieces, over made-up states: none of them calls the server.
import type { Entry } from "@/catalogue/entry"
import { SAMPLE_TOKEN } from "@/catalogue/sample"
import type { SyncStatus } from "@/effects/sync"
import { JoinAnother, PlanActs, SyncState } from "./sync"

const UP_TO_DATE: SyncStatus = {
  ready: true,
  token: SAMPLE_TOKEN,
  joining: false,
  syncing: false,
  pending: 0,
  problem: null,
  at: 0,
}
const WAITING: SyncStatus = { ...UP_TO_DATE, pending: 3, problem: "offline" }
const OUTDATED: SyncStatus = { ...UP_TO_DATE, problem: "outdated" }

const nothing = (): void => undefined

export const entry: Entry = {
  tier: "special",
  name: "Sincronización",
  use: "Configuración, General: si este dispositivo está al día con su plan, el link para sumar otro, token nuevo y salir del plan.",
  variants: [
    {
      name: "Al día",
      about: "Nada espera para subir.",
      draw: () => <SyncState status={UP_TO_DATE} onSync={nothing} />,
    },
    {
      name: "Sin conexión",
      about: "Tres cambios esperan, y el último intento no tuvo red.",
      draw: () => <SyncState status={WAITING} onSync={nothing} />,
    },
    {
      name: "App vieja",
      about: "Otro dispositivo escribió con una versión más nueva.",
      draw: () => <SyncState status={OUTDATED} onSync={nothing} />,
    },
    {
      name: "Sumar otro dispositivo",
      about: "El link con su QR. Copiar link sí copia.",
      draw: () => <JoinAnother token={SAMPLE_TOKEN} />,
    },
    {
      name: "Token y plan",
      about: "Tocá cualquiera y aparece la confirmación, que acá no hace nada.",
      draw: () => <PlanActs onRotate={nothing} onLeave={nothing} />,
    },
  ],
}
