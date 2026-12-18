// Configuración's pieces over the sample plan.

import { useState } from "react"
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import type { ChainItem } from "@/core/chain-prices"
import { ingredientId } from "@/core/model"
import { ok } from "@/core/result"
import { setIngredient } from "@/core/settings"
import { act } from "@/effects/store"
import { LinkButton } from "../controls"
import { EraseAll, FileActs } from "./data"
import { DiscountList, PaymentList } from "./discounts"
import { GoalList } from "./goals"
import { IngredientList, UtensilList } from "./kitchen"
import { NutritionFields } from "./nutrition-fields"
import { PeopleList, UsualEaters, UsualSnacks } from "./people"
import { PriceFields } from "./price-fields"
import { ProductSearch, type Search } from "./product-search"
import { StoreList } from "./stores"
import { UnitFields } from "./unit-fields"

function Kitchen({
  part,
}: {
  readonly part: "people" | "eaters" | "snacks" | "utensils" | "ingredients"
}) {
  const { plan, today } = useSample()
  if (part === "people") return <PeopleList plan={plan} />
  if (part === "eaters") return <UsualEaters plan={plan} today={today} />
  if (part === "snacks") return <UsualSnacks plan={plan} today={today} />
  if (part === "utensils") return <UtensilList plan={plan} />
  return <IngredientList plan={plan} today={today} />
}

function Stores() {
  return <StoreList plan={useSample().plan} />
}

function Payments() {
  return <PaymentList plan={useSample().plan} />
}

function Discounts() {
  const { plan, today } = useSample()
  return <DiscountList plan={plan} today={today} />
}

function Goals() {
  const { plan } = useSample()
  return <GoalList plan={plan} />
}

function Nutrition({ id }: { readonly id: string }) {
  const { plan } = useSample()
  const food = plan.ingredients[ingredientId(id)]
  if (food?.kind !== "food") return null
  return (
    <NutritionFields
      food={food}
      onFood={(f) => act((p) => setIngredient(p, ingredientId(id), f))}
    />
  )
}

function Units({ id }: { readonly id: string }) {
  const { plan } = useSample()
  const food = plan.ingredients[ingredientId(id)]
  if (food?.kind !== "food") return null
  return <UnitFields plan={plan} id={ingredientId(id)} food={food} />
}

/** What the catalogue's search finds in any chain, without the server. */
const FOUND: readonly ChainItem[] = [
  { id: "00040160", name: "Espinaca X Uni", unit: "un", price: 1274.15, promo: "15%Dto" },
  { id: "00565170", name: "Espinaca Congelada Granja Del Sol 500g", unit: "un", price: 3806.25 },
  { id: "00040161", name: "Espinaca Hoja X Kg", unit: "kg", price: 4999 },
]

const sampleSearch: Search = () => Promise.resolve(ok(FOUND))

function Prices({ id }: { readonly id: string }) {
  const { plan, today } = useSample()
  const food = plan.ingredients[ingredientId(id)]
  if (food?.kind !== "food") return null
  return (
    <PriceFields
      plan={plan}
      id={ingredientId(id)}
      food={food}
      today={today}
      search={sampleSearch}
    />
  )
}

/** The search window alone, opened by a link as the price fields open it. */
function Search() {
  const { plan, today } = useSample()
  const [open, setOpen] = useState(false)
  const food = plan.ingredients[ingredientId("lenteja")]
  if (food?.kind !== "food") return null
  return (
    <>
      <LinkButton onClick={() => setOpen(true)}>Buscar lenteja en Día</LinkButton>
      {open && (
        <ProductSearch
          id={ingredientId("lenteja")}
          food={food}
          chain="dia"
          today={today}
          onClose={() => setOpen(false)}
          search={sampleSearch}
        />
      )}
    </>
  )
}

function File() {
  const { plan, today } = useSample()
  return <FileActs plan={plan} today={today} />
}

function Erase() {
  return <EraseAll plan={useSample().plan} />
}

export const entry: Entry = {
  tier: "special",
  name: "Configuración",
  use: "Lo que edita Configuración: las dos personas, quién come cada comida por día, los locales, las metas de variedad, los utensilios, el catálogo de ingredientes con su nutrición, el plan como archivo y borrar todo (que pregunta antes).",
  variants: [
    {
      name: "Personas",
      about: "Los dos, cada uno con su nombre y si es vegetariano.",
      draw: () => <Kitchen part="people" />,
    },
    {
      name: "Quién come",
      about: "Una fila por día de la semana, con cada comida.",
      draw: () => <Kitchen part="eaters" />,
    },
    {
      name: "Entre comidas",
      about:
        "Lo habitual de cada uno por día de la semana, con un botón para copiarlo a los demás días.",
      draw: () => <Kitchen part="snacks" />,
    },
    {
      name: "Locales",
      about: "Coto, de la cadena y principal, y una verdulería sin cadena.",
      draw: Stores,
    },
    {
      name: "Medios de pago",
      about: "ICBC y Cuenta DNI, por nombre.",
      draw: Payments,
    },
    {
      name: "Descuentos",
      about:
        "Uno de ICBC en Coto que vale hoy, con tope por mes, y uno de Cuenta DNI vencido, tachado.",
      draw: Discounts,
    },
    {
      name: "Metas",
      about: "Una por categoría y otra por receta, con sus límites.",
      draw: Goals,
    },
    {
      name: "Utensilios",
      about: "Uno en uso no se puede sacar.",
      draw: () => <Kitchen part="utensils" />,
    },
    {
      name: "Ingredientes",
      about: "Con una especia.",
      draw: () => <Kitchen part="ingredients" />,
    },
    {
      name: "Nutrición de un ingrediente",
      about: "Una verdura con su fila de la tabla y su color. Está en cada fila de Ingredientes.",
      draw: () => <Nutrition id="espinaca" />,
    },
    {
      name: "Nutrición sin gramos",
      about: "Unas tapas ultraprocesadas, sin fila de la tabla.",
      draw: () => <Nutrition id="tapas" />,
    },
    {
      name: "Unidades de un ingrediente",
      about:
        "La espinaca va por atado, con lo que pesa uno y la pieza que ofrece la tabla. Está en cada fila de Ingredientes.",
      draw: () => <Units id="espinaca" />,
    },
    {
      name: "Unidades con otra para comprar",
      about: "La lenteja se cuenta en gramos y se compra por paquete de 500 g.",
      draw: () => <Units id="lenteja" />,
    },
    {
      name: "Precios de un ingrediente",
      about:
        "La lenteja se cuenta en gramos y se precia por kg. Está unida a un producto de Coto, que le da el precio con su promo, y no tiene precio en la verdulería. Está en cada fila de Ingredientes.",
      draw: () => <Prices id="lenteja" />,
    },
    {
      name: "Buscar el producto en la cadena",
      about:
        "La espinaca no está unida a ningún producto de Coto. Buscar en Coto abre la ventana, con resultados de muestra: la congelada de 500 g trae 1,67 atados, y la que va por kg, 3,33.",
      draw: () => <Prices id="espinaca" />,
    },
    {
      name: "Ventana de buscar un producto",
      about:
        "Sola, para una lenteja en Día: busca con resultados de muestra, y lo que se elige queda unido aunque el plan de muestra no tenga un local de Día.",
      draw: Search,
    },
    { name: "Archivo", about: "Exportar e importar.", draw: File },
    { name: "Borrar todo", about: "Tocá y aparece la confirmación.", draw: Erase },
  ],
}
