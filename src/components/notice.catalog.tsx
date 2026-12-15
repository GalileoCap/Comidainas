// The message at the bottom of the screen.
import type { Entry } from "@/catalogue/entry"
import { NoticeBar } from "./notice"

export const entry: Entry = {
  tier: "standard",
  name: "Aviso",
  use: "Lo que dice el store después de un cambio, unos segundos, con Deshacer si se puede deshacer. Lo dibuja la app, no una pantalla.",
  variants: [
    {
      name: "Con Deshacer",
      about: "Después de un cambio que se deshace.",
      tall: true,
      draw: () => <NoticeBar notice={{ id: 1, text: "Receta guardada", undo: true }} />,
    },
    {
      name: "Sólo texto",
      about: "Algo que no se pudo hacer.",
      tall: true,
      draw: () => (
        <NoticeBar notice={{ id: 2, text: "No hay otra receta para ese día", undo: false }} />
      ),
    },
  ],
}
