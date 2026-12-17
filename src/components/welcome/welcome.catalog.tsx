// The first visit, with made-up answers: none of them calls the server.
import type { Entry } from "@/catalogue/entry"
import { err, ok } from "@/core/result"
import { Welcome } from "./welcome"

const fine = async () => ok(null)
const offline = async () => err("offline" as const)

export const entry: Entry = {
  tier: "special",
  name: "Primera vez",
  use: "Lo único que ve un dispositivo sin plan: crear uno nuevo o sumarse a uno con su link.",
  variants: [
    {
      name: "Primera vez",
      about: "Crear no hace nada acá. Sumarse con algo que no es un link muestra el error.",
      draw: () => <Welcome onCreate={fine} onJoin={fine} />,
    },
    {
      name: "Sin conexión",
      about: "Crear o sumarse, sin red.",
      draw: () => <Welcome onCreate={offline} onJoin={offline} />,
    },
  ],
}
