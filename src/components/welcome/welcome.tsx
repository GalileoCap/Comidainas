// The first visit: make a new plan or join one, since no plan lives on a device without one on
// the server (A45, docs/plan-sync.md, La primera vez).
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { tokenIn } from "@/core/join"
import type { Result } from "@/core/result"
import type { SyncProblem } from "@/effects/sync"
import { Problem } from "../card"
import { TextField } from "../controls"
import { Explain, Row, Section, Stack } from "../layout"
import { problemText } from "../settings/sync"

type Trouble = SyncProblem | "no-token"

const troubleText = (t: Trouble): string =>
  t === "no-token"
    ? "Eso no es un link para sumarse ni un token. Copialo entero del otro dispositivo."
    : problemText(t)

const NO_NETWORK = "La primera vez hace falta conexión, para crear el plan o traerlo."

type Step = Promise<Result<null, SyncProblem>>

/** Crear un plan nuevo, and Sumarme a un plan with its link or token pasted. */
export function Welcome({
  onCreate,
  onJoin,
}: {
  readonly onCreate: () => Step
  readonly onJoin: (token: string) => Step
}) {
  const [pasted, setPasted] = useState("")
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const run = async (step: () => Step): Promise<void> => {
    setBusy(true)
    setTrouble(null)
    const done = await step()
    setBusy(false)
    if (!done.ok) setTrouble(done.error)
  }
  const join = (): void => {
    const token = tokenIn(pasted)
    if (token === null) setTrouble("no-token")
    else void run(() => onJoin(token))
  }
  return (
    <Stack gap="lg">
      <Explain>{NO_NETWORK}</Explain>
      {trouble !== null && <Problem>{troubleText(trouble)}</Problem>}
      <Section
        title="Crear un plan nuevo"
        explain="Empieza vacío. Después sumás los otros dispositivos con un link."
      >
        <Row gap="md">
          <Button disabled={busy} onClick={() => void run(onCreate)}>
            Crear un plan nuevo
          </Button>
        </Row>
      </Section>
      <Section
        title="Sumarme a un plan"
        explain="Pegá el link que muestra Configuración en el otro dispositivo, o abrilo desde acá."
      >
        <Row gap="md">
          <TextField
            value={pasted}
            onValue={setPasted}
            placeholder="https://comidainas.smplworks.net/#sumarse=…"
            aria-label="Link para sumarse"
          />
          <Button variant="outline" disabled={busy} onClick={join}>
            Sumarme
          </Button>
        </Row>
      </Section>
    </Stack>
  )
}
