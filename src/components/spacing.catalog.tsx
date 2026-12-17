// The pieces that place things and the kinds of text, so a screen never writes a gap or a gray.
import { CalendarDaysIcon, CircleDotIcon, HeartIcon } from "lucide-react"
import type { Entry } from "@/catalogue/entry"
import { Card } from "./card"
import { Facts, Form, FormLine, Grid, Grow, Labeled, Row, Stack, Text } from "./layout"

export const entry: Entry = {
  tier: "standard",
  name: "Espacio y texto",
  use: "Row pone cosas en fila y Stack una bajo la otra, con un gap de la escala (none, xs, sm, md, lg, xl); Grow empuja lo que sigue al final. Grid es la grilla de tarjetas de Hoy. Text da el tono de un texto, Labeled une palabras con su control, Form y FormLine arman un formulario de líneas con rótulo, y Facts muestra números con su ícono.",
  variants: [
    {
      name: "Fila y pila",
      about: "Los gaps de la escala, de chico a grande.",
      draw: () => (
        <Stack gap="lg">
          <Row gap="sm">
            <Text>sm</Text>
            <Text>entre</Text>
            <Text>palabras</Text>
          </Row>
          <Row gap="xl">
            <Text>xl</Text>
            <Grow />
            <Text tone="muted">al final</Text>
          </Row>
        </Stack>
      ),
    },
    {
      name: "Tonos de texto",
      about:
        "Gris al lado de lo que importa, tenue para una pista, vino para lo que falta, verde para lo cumplido.",
      draw: () => (
        <Row gap="md">
          <Text>plain</Text>
          <Text tone="muted">muted</Text>
          <Text tone="faint">faint</Text>
          <Text tone="bad">bad</Text>
          <Text tone="good">good</Text>
          <Text small>small</Text>
          <Text strong>strong</Text>
        </Row>
      ),
    },
    {
      name: "Grilla",
      about: "Dos columnas en la compu; una tarjeta ancha ocupa las dos.",
      draw: () => (
        <Grid>
          <Card big>Almuerzo</Card>
          <Card big>Cena</Card>
          <Card big wide tone="cook">
            Cocinar
          </Card>
        </Grid>
      ),
    },
    {
      name: "Hechos y rótulos",
      about: "Los números de una receta, las metas como pastillas, y una palabra con su ícono.",
      draw: () => (
        <Stack gap="md">
          <Facts
            facts={[
              { icon: CircleDotIcon, figure: "4", after: "platos" },
              { icon: HeartIcon, before: "me gusta", figure: "mucho" },
            ]}
          />
          <Facts
            pills
            facts={[
              { before: "Legumbres", figure: "2/2" },
              { tone: "bad", before: "Pescado", figure: "0/1" },
            ]}
          />
          <Labeled>
            <CalendarDaysIcon />
            Dura 3 días
          </Labeled>
        </Stack>
      ),
    },
    {
      name: "Formulario",
      about: "Los rótulos en una columna y cada control al lado del suyo.",
      draw: () => (
        <Form>
          <FormLine label="Nombre">
            <Text>Cebolla</Text>
          </FormLine>
          <FormLine label="Se compra">
            <Text>por u, se conserva 31 días</Text>
          </FormLine>
        </Form>
      ),
    },
  ],
}
