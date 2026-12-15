// The app's navigation.
import type { Entry } from "@/catalogue/entry"
import { Nav } from "./nav"

export const entry: Entry = {
  tier: "layout",
  name: "Menú de la app",
  use: "Las pantallas, con deshacer y rehacer: al costado en la compu, abajo en el teléfono. El número junto a Semana son las comidas sin plato.",
  variants: [
    {
      name: "En Hoy, con huecos",
      about: "La pantalla actual marcada, y dos comidas sin plato.",
      draw: () => <Nav route={{ screen: "today", day: null }} holes={2} canUndo canRedo={false} />,
    },
  ],
}
