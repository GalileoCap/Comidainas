// How numbers, days and durations read in Spanish.
import { addDays, type Day, dayOfMonth, monthOf, WEEK, weekday } from "./days"
import type {
  AheadDays,
  CapPeriod,
  Chain,
  ChainDiscount,
  Discount,
  DiscountGroup,
  FoodGroup,
  FoodState,
  Ingredient,
  Plan,
  RecipeKind,
  StoreFormat,
  VegGroup,
} from "./model"
import { packOf } from "./units"

export const WEEKDAY_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"] as const
/** A weekday in one letter, as a row of day toggles shows it: X is miércoles. */
export const WEEKDAY_LETTER = ["D", "L", "M", "X", "J", "V", "S"] as const
export const WEEKDAY_LONG = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const
export const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const
export const LIKING = { 1: "poco", 2: "normal", 3: "mucho" } as const
export const MEAL_NAME = { lunch: "Almuerzo", dinner: "Cena" } as const

export const GROUP_NAME: Readonly<Record<FoodGroup, string>> = {
  veg: "Verdura",
  starchy: "Verdura feculenta (papa, batata, choclo)",
  fruit: "Fruta",
  legume: "Legumbre",
  wholeGrain: "Cereal integral",
  refinedGrain: "Cereal refinado",
  dairy: "Lácteo",
  redMeat: "Carne roja",
  poultry: "Ave",
  fish: "Pescado",
  egg: "Huevo",
  processedMeat: "Carne procesada (fiambre, embutido)",
  nuts: "Frutos secos y semillas",
  fat: "Aceite y grasa",
  sugar: "Azúcar y dulces",
  other: "Otro",
}

/** A table row's state, as the weight a recipe gives: dry lentils or cooked lentils. */
export const STATE_NAME: Readonly<Record<FoodState, string>> = {
  raw: "peso en crudo",
  cooked: "peso cocido",
  dry: "peso en seco",
}

export const VEG_NAME: Readonly<Record<VegGroup, string>> = {
  darkGreen: "Verde oscura",
  redOrange: "Roja o naranja",
  otherVeg: "Otra",
}

export const KIND_NAME: Readonly<Record<RecipeKind, string>> = {
  meal: "Comida",
  snack: "Snack",
  order: "Pedido",
}

/** "lun 14" */
export const short = (d: Day): string => `${WEEKDAY_SHORT[weekday(d)]} ${dayOfMonth(d)}`

/** "Lunes 14" */
export const long = (d: Day): string => `${WEEKDAY_LONG[weekday(d)]} ${dayOfMonth(d)}`

/** "14 de diciembre" */
export const dateLine = (d: Day): string => `${dayOfMonth(d)} de ${MONTHS[monthOf(d)]}`

/** "hoy", "mañana" or "lun 14" */
export const relative = (d: Day, today: Day): string =>
  d === today ? "hoy" : d === addDays(today, 1) ? "mañana" : short(d)

/** "1 h 20 min", "45 min" */
export const hm = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${Math.floor(minutes / 60)} h`
}

/** "1:05" */
export const mmss = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

/** An amount with at most two decimals, none trailing, and a decimal comma: 1,5, 200, 0,25. */
export const amount = (n: number): string =>
  Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))).replace(".", ",")

/** "1 plato", "3 platos" */
export const plural = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`

/** Where a plate eaten on `day` comes from: "de hoy", "de ayer", "del lun 14". */
export const madeWhen = (cooked: Day, day: Day): string =>
  cooked === day ? "de hoy" : addDays(cooked, 1) === day ? "de ayer" : `del ${short(cooked)}`

/** "14 al 20 de diciembre", or "29 de diciembre al 4 de enero" across months. */
export const span = (from: Day, to: Day): string =>
  monthOf(from) === monthOf(to)
    ? `${dayOfMonth(from)} al ${dateLine(to)}`
    : `${dateLine(from)} al ${dateLine(to)}`

/** "3 días", "2 semanas", "1 mes": weeks and months when the days are whole ones. */
export const daysText = (n: number): string =>
  n >= 30 && n % 30 === 0
    ? plural(n / 30, "mes", "meses")
    : n >= 7 && n % 7 === 0
      ? plural(n / 7, "semana", "semanas")
      : plural(n, "día", "días")

/** "se hace 1 día antes", "se puede hacer hasta 3 meses antes", or nothing for the cooking day. */
export const aheadText = (a: AheadDays): string =>
  a.max === 0
    ? ""
    : a.min === a.max
      ? `se hace ${daysText(a.max)} antes`
      : a.min === 0
        ? `se puede hacer hasta ${daysText(a.max)} antes`
        : `se hace de ${daysText(a.min)} a ${daysText(a.max)} antes`

/** "200 g", in `unit` when a recipe writes another than the ingredient's, or "a gusto" for a spice. */
export const quantity = (ing: Ingredient | undefined, n: number, unit?: string): string =>
  ing?.kind === "spice" ? "a gusto" : `${amount(n)}${ing || unit ? ` ${unit ?? ing?.unit}` : ""}`

/**
 * What a shopping item buys: "2 atado, 1000 g" for a food sold in units of its own (A42), and
 * otherwise its amount.
 */
export function boughtQuantity(ing: Ingredient | undefined, n: number): string {
  const pack = ing?.kind === "food" ? packOf(ing) : null
  if (pack === null || ing?.kind !== "food" || ing.buyIn === undefined) return quantity(ing, n)
  return `${amount(n / pack)} ${ing.buyIn}, ${quantity(ing, n)}`
}

/** "3 u huevo" for the prep list, or "pimentón a gusto". */
export const ingredientLine = (ing: Ingredient, n: number, unit?: string): string =>
  ing.kind === "spice"
    ? `${ing.name.toLowerCase()} a gusto`
    : `${amount(n)} ${unit ?? ing.unit} ${ing.name.toLowerCase()}`

/** "45 min, 20 activos": the time in the kitchen and the part that takes the cook's hands. */
export const timeText = (total: number, active: number): string =>
  active === total ? hm(total) : `${hm(total)}, ${hm(active)} activos`

const PESOS = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
})

/** An amount of money, in whole pesos: "$ 12.345". */
export const money = (n: number): string => PESOS.format(n)

export const CHAIN_NAME: Readonly<Record<Chain, string>> = {
  coto: "Coto",
  carrefour: "Carrefour",
  jumbo: "Jumbo",
  disco: "Disco",
  vea: "Vea",
  dia: "Día",
  changomas: "ChangoMás",
}

export const DISCOUNT_GROUP_NAME: Readonly<Record<DiscountGroup, string>> = {
  meat: "carnes",
  produce: "frutas y verduras",
  fish: "pescados",
  egg: "huevos",
  deli: "fiambrería",
}

export const CAP_NAME: Readonly<Record<CapPeriod, string>> = {
  purchase: "por compra",
  week: "por semana",
  month: "por mes",
}

/** What a discount says of a store or a way to pay it names that is gone. */
const GONE = "uno que ya no está"

/** Where a discount holds: a store by its name, or every store of a chain. */
export const discountPlace = (plan: Plan, d: Discount): string =>
  "store" in d.where
    ? (plan.stores[d.where.store]?.name ?? GONE)
    : `todo ${CHAIN_NAME[d.where.chain]}`

const AND = new Intl.ListFormat("es", { type: "conjunction" })

/** The days, the cap and the last day of a discount, as its line ends. */
function discountTerms(d: Pick<Discount, "weekdays" | "cap" | "until">): readonly string[] {
  const days = WEEK.filter((w) => d.weekdays.includes(w)).map((w) => WEEKDAY_SHORT[w])
  return [
    AND.format(days),
    ...(d.cap === undefined ? [] : [`tope ${money(d.cap.pesos)} ${CAP_NAME[d.cap.per]}`]),
    ...(d.until === undefined ? [] : [`hasta el ${dateLine(d.until)}`]),
  ]
}

/** A discount in one line: "20% en Coto con ICBC · lun y mié · tope $ 5.000 por mes". */
export function discountLine(plan: Plan, d: Discount): string {
  const pay = plan.payments[d.payment]?.name ?? GONE
  return [
    `${d.percent}% en ${discountPlace(plan, d)} con ${pay}`,
    ...(d.only === undefined ? [] : [`sólo ${DISCOUNT_GROUP_NAME[d.only]}`]),
    ...discountTerms(d),
  ].join(" · ")
}

export const FORMAT_NAME: Readonly<Record<StoreFormat, string>> = {
  hyper: "Hiper",
  market: "Market",
  express: "Express",
  maxi: "Maxi",
}

/**
 * A chain's discount in one line, with the owner's way to pay it: "25% en Día con Naranja X · sáb
 * · tope $ 9.500 por semana · compra mínima $ 20.000 · no se suma a la promo".
 */
export function chainDiscountLine(d: ChainDiscount, payment: string): string {
  const formats = d.formats === undefined ? [] : d.formats.map((f) => FORMAT_NAME[f])
  const left = d.except.map((g) => DISCOUNT_GROUP_NAME[g])
  return [
    `${d.percent}% en ${CHAIN_NAME[d.chain]} con ${payment}`,
    ...(formats.length === 0 ? [] : [`sólo ${AND.format(formats)}`]),
    ...(left.length === 0 ? [] : [`sin ${AND.format(left)}`]),
    ...(d.min === undefined ? [] : [`compra mínima ${money(d.min)}`]),
    ...(d.stacks ? [] : ["no se suma a la promo"]),
    ...discountTerms(d),
  ].join(" · ")
}
