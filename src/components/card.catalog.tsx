// The surfaces on the page: cards in their tones, the banner that asks, the tag and the number.
import { TriangleAlertIcon, UtensilsIcon } from "lucide-react"
import type { Entry } from "@/catalogue/entry"
import { NOTHING } from "@/catalogue/use-sample"
import { Banner, Card, CardLabel, StepNumber } from "./card"
import { Grid } from "./layout"

export const entry: Entry = {
  tier: "standard",
  name: "Tarjetas y avisos",
  use: "Toda superficie sobre la página es una Card: `big` en Hoy, chica en la Semana y el editor. El tono dice de qué se trata. Un componente que además abre un menú usa cardClass en vez de Card. Banner pide algo con sus acciones, y StepNumber numera un paso.",
  variants: [
    {
      name: "Tonos",
      about:
        "plain, cook (la cocción del día), short (le falta algo), out (se come afuera), muted (una nota).",
      draw: () => (
        <Grid>
          {(["plain", "cook", "short", "out", "muted"] as const).map((tone) => (
            <Card key={tone} tone={tone}>
              <CardLabel icon={UtensilsIcon} cook={tone === "cook"}>
                {tone}
              </CardLabel>
            </Card>
          ))}
        </Grid>
      ),
    },
    {
      name: "Banners",
      about: "El vino pide completar algo; el rojo confirma algo que borra.",
      draw: () => (
        <>
          <Banner icon={TriangleAlertIcon} acts={[{ label: "Completar", press: NOTHING }]}>
            3 comidas de la semana sin plato
          </Banner>
          <Banner
            tone="danger"
            acts={[
              { label: "Cancelar", tone: "outline", press: NOTHING },
              { label: "Borrar todo", tone: "danger", press: NOTHING },
            ]}
          >
            ¿Borrar todo?
          </Banner>
        </>
      ),
    },
    {
      name: "Número de paso",
      about: "En el vino. En una receta toma su color (ver Receta para leer).",
      draw: () => <StepNumber n={1} />,
    },
  ],
}
