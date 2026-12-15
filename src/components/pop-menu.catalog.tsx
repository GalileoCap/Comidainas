// A card or chip that opens a menu about itself, and the parts of the menu.
import type { Entry } from "@/catalogue/entry"
import { NOTHING } from "@/catalogue/use-sample"
import { pillClass } from "./card"
import { Stack } from "./layout"
import {
  MenuFoot,
  MenuGroup,
  MenuHead,
  MenuItem,
  MenuLine,
  MenuList,
  MenuSep,
  MenuTitle,
  PopMenu,
} from "./pop-menu"

export const entry: Entry = {
  tier: "standard",
  name: "Menú de algo",
  use: "Lo que se toca para ver sus opciones (una comida, una cocción, el día) es un PopMenu. El menú se arma con sus partes: título, ítems que actúan, líneas que muestran, separador; el ancho tiene cabeza y pie fijos y una lista que scrollea.",
  variants: [
    {
      name: "Menú chico",
      about: "Tocá la pastilla.",
      draw: () => (
        <PopMenu
          label="Opciones"
          className={pillClass({})}
          renderMenu={(close) => (
            <>
              <MenuTitle>lun 14, cena</MenuTitle>
              <MenuItem on onClick={close}>
                Tarta de espinaca
              </MenuItem>
              <MenuLine quiet>No queda nada más</MenuLine>
              <MenuSep />
              <MenuItem onClick={close}>Como afuera</MenuItem>
            </>
          )}
        >
          Cena
        </PopMenu>
      ),
    },
    {
      name: "Menú ancho",
      about: "Cabeza con búsqueda, lista por grupos y pie.",
      draw: () => (
        <PopMenu
          wide
          label="Cocinar"
          className={pillClass({})}
          renderMenu={() => (
            <Stack gap="none">
              <MenuHead>
                <MenuTitle>Cocinar el lun 14</MenuTitle>
              </MenuHead>
              <MenuList>
                <MenuGroup>Tartas</MenuGroup>
                <MenuItem onClick={NOTHING}>Tarta de espinaca</MenuItem>
              </MenuList>
              <MenuFoot>
                <MenuItem onClick={NOTHING}>Prefiero no cocinar este día</MenuItem>
              </MenuFoot>
            </Stack>
          )}
        >
          + Cocinar
        </PopMenu>
      ),
    },
  ],
}
