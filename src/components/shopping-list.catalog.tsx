// What to buy on a day.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { tripOn } from "@/core/shopping"
import { ShoppingList } from "./shopping-list"

function List() {
  const { plan, today } = useSample()
  return <ShoppingList plan={plan} day={today} items={tripOn(plan, today, today)} />
}

export const entry: Entry = {
  tier: "special",
  name: "Lista de compras",
  use: "Las compras de un día, para tildar mientras se compra. La usan Hoy y el carrito de la Semana.",
  variants: [{ name: "Hoy", about: "Lo que pide la muestra para hoy.", draw: List }],
}
