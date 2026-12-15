// The cooking mode's pieces, alone and in their frame.
import type { Entry } from "@/catalogue/entry"
import { NOTHING } from "@/catalogue/use-sample"
import { CheckRow } from "../check-row"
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
  TimerRow,
} from "./parts"

function Frame({ ringing }: { readonly ringing: boolean }) {
  return (
    <CookingFrame
      bar={
        <CookingBar
          title="Tarta de espinaca"
          seconds={754}
          done={0.4}
          minutesLeft={32}
          silent={false}
          onClose={NOTHING}
        />
      }
      side={
        <>
          <SideBlock title="Alarmas">
            <TimerRow text="Hornear" left={1500} onSnooze={NOTHING} onCancel={NOTHING} />
            <TimerRow text="Revisar" left={0} onSnooze={NOTHING} onCancel={NOTHING} />
          </SideBlock>
          <SideBlock title="Recordatorio">
            <ReminderForm initialMinutes={5} onRemind={NOTHING} />
          </SideBlock>
          <SideBlock title="Tarta de espinaca">
            <SideLine>2 atados de espinaca</SideLine>
            <SideHint>Los pasos que corren solos ponen una alarma.</SideHint>
          </SideBlock>
        </>
      }
      ringing={
        ringing && (
          <Ringing>
            <RingingAlarm text="Hornear" onSnooze={NOTHING} onSilence={NOTHING} />
          </Ringing>
        )
      }
    >
      <CookStep
        time="0 min"
        text="Preparar ingredientes y utensilios"
        note="3 de 5 listos"
        state="done"
        onPress={NOTHING}
      />
      <CookStep
        time="10 min"
        text="Saltear con el pimentón"
        note="8 min · sartén"
        state="now"
        onPress={NOTHING}
      />
      <CookStep
        time="18 min"
        text="Armar la tarta y hornear"
        note="35 min, corre solo"
        state="later"
        onPress={NOTHING}
      />
      <CookingFoot>
        <span>Anterior · Hecho</span>
      </CookingFoot>
    </CookingFrame>
  )
}

export const entry: Entry = {
  tier: "special",
  name: "Modo cocina",
  use: "La pantalla entera de cocinar: la barra con el reloj y el avance, los pasos en columna (el actual grande), el costado oscuro con alarmas, recordatorio e ingredientes, y las alarmas que suenan arriba de todo.",
  variants: [
    {
      name: "Cocinando",
      about: "En el segundo paso, con dos alarmas.",
      tall: true,
      draw: () => <Frame ringing={false} />,
    },
    {
      name: "Sonando",
      about: "Una alarma llegó a cero.",
      tall: true,
      draw: () => <Frame ringing />,
    },
    {
      name: "Preparación",
      about: "Antes del primer paso: lo que hay que tener listo, en dos columnas en la compu.",
      draw: () => (
        <PrepColumns>
          <PrepHead>Ingredientes</PrepHead>
          <CheckRow checked onToggle={NOTHING}>
            2 atados de espinaca
          </CheckRow>
          <PrepHead>Utensilios</PrepHead>
          <CheckRow checked={false} onToggle={NOTHING}>
            sartén
          </CheckRow>
        </PrepColumns>
      ),
    },
  ],
}
