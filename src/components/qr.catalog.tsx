// The QR code with a join link.
import type { Entry } from "@/catalogue/entry"
import { SAMPLE_TOKEN } from "@/catalogue/sample"
import { joinLink } from "@/core/join"
import { Qr } from "./qr"

export const entry: Entry = {
  tier: "standard",
  name: "QR",
  use: "Un texto que la cámara del celular abre, como el link para sumar un dispositivo al plan. Oscuro sobre claro en los dos temas.",
  variants: [
    {
      name: "Link para sumarse",
      about: "Configuración, General, Sincronización.",
      draw: () => <Qr text={joinLink(SAMPLE_TOKEN)} label="QR del link para sumarse al plan" />,
    },
  ],
}
