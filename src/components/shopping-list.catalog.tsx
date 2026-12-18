// What to buy on a day.
import type { Entry } from "@/catalogue/entry"
import { PROPOSED } from "@/catalogue/sample"
import { useSample } from "@/catalogue/use-sample"
import { accept } from "@/core/edits"
import { ShoppingList } from "./shopping-list"

function List() {
  const { plan, today } = useSample()
  return <ShoppingList plan={plan} day={today} today={today} />
}

/** The proposed lentejas taken: Coto's second package at half makes the list take two (A53). */
function WithPromo() {
  const { plan, today } = useSample()
  return <ShoppingList plan={accept(plan, PROPOSED)} day={today} today={today} />
}

export const entry: Entry = {
  tier: "special",
  name: "Lista de compras",
  use: "Las compras de un día, para tildar mientras se compra. La usan Hoy y el carrito de la Semana.",
  variants: [
    { name: "Hoy", about: "Lo que pide la muestra para hoy.", draw: List },
    {
      name: "Con una promo por cantidad",
      about: "Las lentejas duran, y la segunda a mitad de precio hace llevar dos paquetes.",
      draw: WithPromo,
    },
  ],
}
