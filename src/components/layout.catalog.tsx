// The page and its frame: the header as data in its shapes, the sections, the shell of the app.
import {
  CheckIcon,
  CircleDotIcon,
  ClockIcon,
  CookingPotIcon,
  TriangleAlertIcon,
} from "lucide-react"
import type { Entry } from "@/catalogue/entry"
import { NOTHING } from "@/catalogue/use-sample"
import { Problem } from "./card"
import { ActButton, Explain, Main, Page, PageHead, Section, Shell } from "./layout"

export const entry: Entry = {
  tier: "layout",
  name: "Página",
  use: "Toda pantalla es una Page: el encabezado se pasa como datos (título, subtítulo, flechas, metas, estado, acciones y números) y la pantalla no dibuja ninguno. Lo de adentro va en Sections, Cards o componentes especiales. `wide` es para la Semana, que usa todo el ancho.",
  variants: [
    {
      name: "Con flechas",
      about: "Hoy: el día, su fecha y las flechas para pasar de día.",
      draw: () => (
        <Page
          header={{
            title: "Hoy",
            subtitle: "lunes 14 de diciembre",
            paging: { prev: "Anterior", next: "Siguiente", onPrev: NOTHING, onNext: NOTHING },
          }}
        >
          <Explain>Lo de la página va acá, espaciado por la página.</Explain>
        </Page>
      ),
    },
    {
      name: "Ancha, con metas, estado y acciones",
      about: "La Semana: metas como pastillas, cómo está la semana y las acciones al final.",
      draw: () => (
        <Page
          wide
          header={{
            title: "Semana",
            subtitle: "14 al 20 de diciembre",
            goals: [
              { icon: CheckIcon, tone: "good", before: "Legumbres", figure: "2/2" },
              { icon: TriangleAlertIcon, tone: "bad", before: "Pescado", figure: "0/1" },
            ],
            status: { icon: TriangleAlertIcon, tone: "bad", before: "3 platos faltan" },
            acts: [
              { label: "Completar", press: NOTHING },
              {
                label: "Recetas",
                icon: CookingPotIcon,
                tone: "outline",
                pressed: true,
                press: NOTHING,
              },
            ],
          }}
        >
          <Explain>Una fila por día.</Explain>
        </Page>
      ),
    },
    {
      name: "Encabezado de una receta",
      about:
        "PageHead suelto, con la línea de arriba y los números de abajo, sobre el color de la receta.",
      draw: () => (
        <PageHead
          header={{
            eyebrow: "Comida, Tartas",
            title: "Tarta de espinaca",
            acts: [{ label: "Editar", tone: "outline", press: NOTHING }],
            facts: [
              { icon: CircleDotIcon, figure: "4", after: "platos" },
              { icon: ClockIcon, figure: "53 min" },
            ],
          }}
        />
      ),
    },
    {
      name: "Secciones",
      about:
        "Configuración, la receta y el editor: un título, una línea que explica, y lo que tiene.",
      draw: () => (
        <>
          <Section title="Utensilios" explain="Los que hay en la cocina y cuántos.">
            <span>olla grande, sartén</span>
          </Section>
          <Section title="Archivo">
            <ActButton act={{ label: "Exportar", tone: "outline", press: NOTHING }} />
          </Section>
        </>
      ),
    },
    {
      name: "La app",
      about:
        "Shell pone el menú al costado en la compu y abajo en el teléfono; Main es lo que scrollea. Problem cruza arriba cuando no se pudo guardar.",
      tall: true,
      draw: () => (
        <Shell>
          <span>menú</span>
          <Main>
            <Problem>No se pudo guardar: los cambios viven sólo en esta pestaña.</Problem>
          </Main>
        </Shell>
      ),
    },
  ],
}
