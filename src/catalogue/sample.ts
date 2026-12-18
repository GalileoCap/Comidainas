// The plan the catalogue draws with: three recipes and an order, cooked around today, with two
// goals, a proposal, a meal eaten out, a meal ordered, a spice and an incomplete ingredient, so
// each piece shows its states.
import { addDays, type Day, weekday } from "@/core/days"
import {
  boughtKey,
  cookingId,
  discountId,
  emptyPlan,
  type Ingredient,
  ingredientId,
  NOT_AHEAD,
  type Plan,
  paymentId,
  plates,
  type Recipe,
  recipeId,
  type Step,
  storeId,
  withMeal,
} from "@/core/model"
import { priceKey, productKey } from "@/core/prices"

const step = (text: string, minutes: number, more: Partial<Step> = {}): Step => ({
  text,
  minutes,
  passive: false,
  after: "previous",
  utensils: [],
  ahead: NOT_AHEAD,
  ingredients: [],
  ...more,
})

const ING: Readonly<Record<string, Ingredient>> = {
  espinaca: {
    kind: "food",
    name: "Espinaca",
    unit: "atado",
    grams: 300,
    keepsDays: 4,
    nutrition: {
      group: "veg",
      veg: "darkGreen",
      fdc: 168462,
      state: "raw",
      per100g: { kcal: 23, protein: 2.9, fiber: 2.2, sodium: 79 },
    },
  },
  // Without the grams of a pack or a row of the table, so the week says what it could not count.
  tapas: {
    kind: "food",
    name: "Tapas de tarta",
    unit: "paq",
    keepsDays: 10,
    nutrition: { group: "refinedGrain", ultra: true },
  },
  huevo: {
    kind: "food",
    name: "Huevo",
    unit: "u",
    grams: 50,
    keepsDays: 20,
    nutrition: {
      group: "egg",
      fdc: 171287,
      state: "raw",
      per100g: { kcal: 143, protein: 12.6, fiber: 0, sodium: 142 },
    },
  },
  lenteja: {
    kind: "food",
    name: "Lentejas",
    unit: "g",
    units: [{ name: "paq", grams: 500 }],
    buyIn: "paq",
    keepsDays: 180,
    nutrition: {
      group: "legume",
      fdc: 172420,
      state: "dry",
      per100g: { kcal: 352, protein: 24.6, fiber: 10.7, sodium: 6 },
    },
  },
  banana: { kind: "food", name: "Banana", unit: "u", keepsDays: 5, incomplete: true },
  pimenton: { kind: "spice", name: "Pimentón", lasts: 180 },
  aceite: { kind: "food", name: "Aceite", unit: "ml", keepsDays: 365, lasts: 90 },
  provenzal: { kind: "spice", name: "Provenzal", lasts: 90 },
}

const RECIPES: readonly Recipe[] = [
  {
    id: recipeId("tarta"),
    name: "Tarta de espinaca",
    kind: "meal",
    category: "Tartas",
    liking: 2,
    plates: plates(4),
    keepsDays: 3,
    ingredients: [
      { ingredient: ingredientId("espinaca"), amount: 2 },
      { ingredient: ingredientId("tapas"), amount: 1 },
      { ingredient: ingredientId("huevo"), amount: 3 },
      { ingredient: ingredientId("pimenton"), amount: 1 },
    ],
    steps: [
      step("Lavar y picar la espinaca", 10, {
        utensils: ["tabla", "cuchillo"],
        ingredients: [ingredientId("espinaca")],
      }),
      step("Saltear con el pimentón", 8, { utensils: ["sartén"] }),
      step("Armar la tarta y hornear", 35, { passive: true, utensils: ["fuente de horno"] }),
    ],
  },
  {
    id: recipeId("lentejas"),
    name: "Lentejas guisadas",
    kind: "meal",
    category: "Guisos",
    liking: 3,
    plates: plates(6),
    keepsDays: 4,
    ingredients: [{ ingredient: ingredientId("lenteja"), amount: 500 }],
    steps: [
      step("Remojar las lentejas", 5, {
        ahead: { min: 1, max: 1 },
        utensils: ["bowl"],
        ingredients: [ingredientId("lenteja")],
      }),
      step("Guisar", 50, { passive: true, utensils: ["olla grande"] }),
    ],
  },
  {
    id: recipeId("ensalada"),
    name: "Ensalada de espinaca",
    kind: "meal",
    side: true,
    category: "Ensaladas",
    liking: 2,
    plates: plates(4),
    keepsDays: 2,
    ingredients: [{ ingredient: ingredientId("espinaca"), amount: 1 }],
    steps: [step("Lavar y cortar la espinaca", 10, { utensils: ["tabla"] })],
  },
  {
    id: recipeId("budin"),
    name: "Budín de banana",
    kind: "snack",
    category: "Dulces",
    liking: 3,
    plates: plates(8),
    keepsDays: 5,
    ingredients: [
      { ingredient: ingredientId("banana"), amount: 3 },
      { ingredient: ingredientId("huevo"), amount: 2 },
    ],
    steps: [
      step("Pisar y mezclar", 10, { utensils: ["bowl"] }),
      step("Hornear", 45, { passive: true }),
    ],
  },
  {
    id: recipeId("tequenos"),
    name: "Tequeños",
    kind: "order",
    category: "Para picar",
    liking: 3,
    plates: plates(1),
    keepsDays: 1,
    ingredients: [],
    steps: [],
  },
]

export const TARTA = recipeId("tarta")
export const LENTEJAS = recipeId("lentejas")
export const BUDIN = recipeId("budin")
/** The tarta cooked today with a salad to go along, and the lentejas the recommender proposes. */
export const COOKED = cookingId("c1")
export const PROPOSED = cookingId("c3")

/** The sample plan, with its cookings placed around `today`. */
export function samplePlan(today: Day): Plan {
  const base: Plan = {
    ...emptyPlan("muestra"),
    seq: 10,
    ingredients: Object.fromEntries(Object.entries(ING).map(([k, v]) => [ingredientId(k), v])),
    recipes: RECIPES,
    goals: [
      { counts: "category", which: "Tartas", min: 1, source: "owner" },
      { counts: "recipe", which: "lentejas", min: 1, max: 2, source: "owner" },
    ],
    // Eggs counted yesterday and bananas ticked two days ago: the Despensa has both (A43).
    stock: { [ingredientId("huevo")]: { day: addDays(today, -1), amount: 4 } },
    bought: [
      boughtKey(addDays(today, -2), ingredientId("banana")),
      boughtKey(addDays(today, -85), ingredientId("provenzal")),
      boughtKey(addDays(today, -40), ingredientId("aceite")),
    ],
    // The oil ran out yesterday, and the provenzal runs out in five days (A44).
    lasting: { [ingredientId("aceite")]: { said: "out", day: addDays(today, -1) } },
    purchases: { [boughtKey(addDays(today, -2), ingredientId("banana"))]: 6 },
    // Two stores, the chain the main one, with a few prices (A46). The spinach saves enough at
    // the greengrocer's to split today's trip.
    stores: {
      [storeId("s1")]: { name: "Coto", chain: "coto", main: true },
      [storeId("s2")]: { name: "Verdulería" },
    },
    prices: {
      [priceKey(ingredientId("espinaca"), storeId("s1"))]: {
        perUnit: 2500,
        day: addDays(today, -6),
      },
      [priceKey(ingredientId("espinaca"), storeId("s2"))]: {
        perUnit: 1200,
        day: addDays(today, -3),
      },
      [priceKey(ingredientId("lenteja"), storeId("s1"))]: {
        perUnit: 4.2,
        list: 5,
        day: today,
        chain: true,
        promo: "2do al 50%",
        deal: { amount: 1000, percent: 25 },
        alone: true,
      },
      [priceKey(ingredientId("banana"), storeId("s2"))]: { perUnit: 350, day: addDays(today, -2) },
    },
    // The lentils are tied to a Coto product, whose price the server fetched today (A50), with a
    // second package at half (A53).
    products: {
      [productKey(ingredientId("lenteja"), "coto")]: {
        id: "00012345",
        name: "Lentejas Coto 500 Gr",
        size: 500,
      },
    },
    // Three ways to pay (A49). Today Coto takes 20 % off with ICBC, up to $ 5.000 a month, and the
    // Cuenta DNI discount at every Coto ended yesterday, so it shows crossed out.
    payments: {
      [paymentId("p1")]: { name: "ICBC" },
      [paymentId("p2")]: { name: "Cuenta DNI" },
      [paymentId("p3")]: { name: "Comunidad Coto" },
    },
    // Coto's own card takes 15 % off today, and does not add to a shelf promo (A52). Its Naranja X
    // discount shows nowhere: the owner has no Naranja X.
    chainDiscounts: {
      "coto:658": {
        chain: "coto",
        title: "15% con Comunidad Coto",
        note: "Exclusivo en sucursales. Sin límite de reintegro.",
        payments: ["Comunidad Coto"],
        weekdays: [weekday(today)],
        percent: 15,
        stacks: false,
        except: [],
      },
      "coto:667": {
        chain: "coto",
        title: "30% con Naranja X",
        payments: ["Naranja X"],
        weekdays: [weekday(today)],
        percent: 30,
        cap: { pesos: 12000, per: "week" },
        stacks: false,
        except: [],
      },
    },
    discounts: {
      [discountId("d1")]: {
        where: { store: storeId("s1") },
        weekdays: [weekday(today)],
        payment: paymentId("p1"),
        percent: 20,
        cap: { pesos: 5000, per: "month" },
      },
      [discountId("d2")]: {
        where: { chain: "coto" },
        weekdays: [1, 2, 3, 4, 5],
        payment: paymentId("p2"),
        percent: 15,
        until: addDays(today, -1),
      },
    },
    cookings: [
      { id: cookingId("c1"), recipe: recipeId("tarta"), day: today, mult: 1 },
      { id: cookingId("c2"), recipe: recipeId("budin"), day: addDays(today, 1), mult: 1 },
      { id: cookingId("c4"), recipe: recipeId("ensalada"), day: today, mult: 1 },
      {
        id: cookingId("c3"),
        recipe: recipeId("lentejas"),
        day: addDays(today, 2),
        mult: 1,
        proposal: { reasons: ["te gusta mucho", "no la comiste esta semana"] },
      },
    ],
  }
  const out = withMeal(base, addDays(today, 1), "dinner", {
    where: "home",
    eaters: { owner: "out", partner: "out", guests: 0 },
    servings: [],
  })
  return withMeal(out, addDays(today, 2), "dinner", {
    where: "order",
    eaters: { owner: "home", partner: "home", guests: 0 },
    recipe: recipeId("tequenos"),
  })
}

/** A plan token of the right length that opens nothing, for the sync pieces. */
export const SAMPLE_TOKEN = "muestra".padEnd(43, "0")
