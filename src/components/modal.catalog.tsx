// A window over the screen for editing one thing.
import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { Button } from "@/components/ui/button"
import { LinkButton } from "./controls"
import { Form, FormLine, Text } from "./layout"
import { Modal, ModalClose } from "./modal"

function Window() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Abrir
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cebolla"
        foot={
          <>
            <LinkButton quiet onClick={() => setOpen(false)}>
              Sacar del catálogo
            </LinkButton>
            <ModalClose>
              <Button>Listo</Button>
            </ModalClose>
          </>
        }
      >
        <Form>
          <FormLine label="Unidad">
            <Text>u</Text>
          </FormLine>
          <FormLine label="Dura">
            <Text>31 días</Text>
          </FormLine>
        </Form>
      </Modal>
    </>
  )
}

export const entry: Entry = {
  tier: "standard",
  name: "Ventana",
  use: "Para editar una cosa entera, como un paso de receta o un ingrediente: título, campos y un pie con lo que la cierra. Todo diálogo pasa por acá, y un gate lo sostiene.",
  variants: [{ name: "Un ingrediente", about: "Abre con el botón.", draw: Window }],
}
