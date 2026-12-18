// Configuración's pieces over the sample plan.
import type { Entry } from "@/catalogue/entry"
import { useSample } from "@/catalogue/use-sample"
import { ingredientId } from "@/core/model"
import { setIngredient } from "@/core/settings"
import { act } from "@/effects/store"
import { EraseAll, FileActs } from "./data"
import { DiscountList, PaymentList } from "./discounts"
import { GoalList } from "./goals"
import { IngredientList, UtensilList } from "./kitchen"
import { NutritionFields } from "./nutrition-fields"
import { PeopleList, UsualEaters, UsualSnacks } from "./people"
import { PriceFields } from "./price-fields"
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

function Prices({ id }: { readonly id: string }) {
  const { plan, today } = useSample()
  const food = plan.ingredients[ingredientId(id)]
  if (food?.kind !== "food") return null
  return <PriceFields plan={plan} id={ingredientId(id)} food={food} today={today} />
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
        "La lenteja se cuenta en gramos y se precia por kg: tiene precio en Coto y no en la verdulería. Está en cada fila de Ingredientes.",
      draw: () => <Prices id="lenteja" />,
    },
    { name: "Archivo", about: "Exportar e importar.", draw: File },
    { name: "Borrar todo", about: "Tocá y aparece la confirmación.", draw: Erase },
  ],
}
