// The plan document's types, and the makers of its units. docs/design.md names each concept.
import type { Day, Weekday } from "./days"

export type RecipeId = string & { readonly __brand: "RecipeId" }
export type CookingId = string & { readonly __brand: "CookingId" }
export type IngredientId = string & { readonly __brand: "IngredientId" }
export type StoreId = string & { readonly __brand: "StoreId" }
export type PaymentId = string & { readonly __brand: "PaymentId" }
export type DiscountId = string & { readonly __brand: "DiscountId" }
/** A count of plates: what a batch yields or a meal receives. */
export type Plates = number & { readonly __brand: "Plates" }
/** A count of plates a meal at home needs: the people eating from home and the guests. */
export type Diners = number & { readonly __brand: "Diners" }

export const recipeId = (s: string): RecipeId => s as RecipeId
export const cookingId = (s: string): CookingId => s as CookingId
export const ingredientId = (s: string): IngredientId => s as IngredientId
export const storeId = (s: string): StoreId => s as StoreId
export const paymentId = (s: string): PaymentId => s as PaymentId
export const discountId = (s: string): DiscountId => s as DiscountId
/** A whole, non-negative count. The decoder and the forms check what comes from outside. */
export const plates = (n: number): Plates => n as Plates
export const diners = (n: number): Diners => n as Diners

export type Meal = "lunch" | "dinner"
export const MEALS: readonly Meal[] = ["lunch", "dinner"]

/** The two people the plan is for (A34): the owner and the owner's partner. */
export type Person = "owner" | "partner"
export const PEOPLE: readonly Person[] = ["owner", "partner"]

/**
 * How a person has a meal (A34): at home, from home at work (a vianda), out, or not at all. A vianda
 * takes a plate like eating at home.
 */
export type Presence = "home" | "vianda" | "out" | "skip"
export const PRESENCES: readonly Presence[] = ["home", "vianda", "out", "skip"]

/** Who has a meal: each person's presence, and the guests, who take plates and count nothing. */
export type Eaters = {
  readonly owner: Presence
  readonly partner: Presence
  readonly guests: number
}

/** A person's name, whether they eat no meat or fish (A33), and their weight in kg (A37). */
export type PersonInfo = {
  readonly name: string
  readonly vegetarian?: true
  readonly weight?: number
}

/**
 * A meal recipe goes to lunches and dinners. A snack is cooked and kept apart from the meals (A13).
 * An order is a dish bought ready: it is never cooked, and a meal orders it (A25).
 */
export type RecipeKind = "meal" | "snack" | "order"

/** 1 a little, 2 normal, 3 a lot. */
export type Liking = 1 | 2 | 3

/** Created from a recipe, with its nutrition and price still to load. */
type Incomplete = { readonly incomplete?: true }

/** The food groups the week's nutrition counts (A10), from docs/research/nutricion.md. */
export const FOOD_GROUPS = [
  "veg",
  "starchy",
  "fruit",
  "legume",
  "wholeGrain",
  "refinedGrain",
  "dairy",
  "redMeat",
  "poultry",
  "fish",
  "egg",
  "processedMeat",
  "nuts",
  "fat",
  "sugar",
  "other",
] as const
export type FoodGroup = (typeof FOOD_GROUPS)[number]

/** A vegetable's subgroup: the guides count dark green and red or orange apart. */
export const VEG_GROUPS = ["darkGreen", "redOrange", "otherVeg"] as const
export type VegGroup = (typeof VEG_GROUPS)[number]

/** How a food is bought or weighed: the composition table has a row for each. */
export const FOOD_STATES = ["raw", "cooked", "dry"] as const
export type FoodState = (typeof FOOD_STATES)[number]

/** What 100 g of a food bring: kcal, protein and fiber in grams, sodium in milligrams. */
export type Per100g = {
  readonly kcal: number
  readonly protein: number
  readonly fiber: number
  readonly sodium: number
}

/** What the week's nutrition reads from an ingredient. */
export type Nutrition = {
  readonly group: FoodGroup
  /** Only for a vegetable. */
  readonly veg?: VegGroup
  /** Ultra-processed (NOVA 4). */
  readonly ultra?: true
  /** The row of USDA FoodData Central the nutrients come from, by its FDC id. */
  readonly fdc?: number
  /** The state of that row. Dry legumes and grains weigh more once cooked. */
  readonly state?: FoodState
  readonly per100g?: Per100g
}

/** Another unit a recipe can write a food in, by what one of it weighs (A42): an atado of 500 g. */
export type OtherUnit = { readonly name: string; readonly grams: number }

/** Bought for each cooking, in an amount of its unit, and fresh for `keepsDays` (A6). */
export type Food = Incomplete & {
  readonly kind: "food"
  readonly name: string
  /** The unit the shopping list and the stock count it in. */
  readonly unit: string
  /** Grams of one of its unit, for a unit that is not a weight or a volume. */
  readonly grams?: number
  /** The other units a recipe can write it in (A42). */
  readonly units?: readonly OtherUnit[]
  /** The unit it is sold in, when it is not loose: the list buys whole ones (A42). */
  readonly buyIn?: string
  /** Days it keeps fresh from the day it is bought. */
  readonly keepsDays: number
  /** Loaded in Configuración: without it the ingredient adds nothing to the week's nutrition. */
  readonly nutrition?: Nutrition
  /** Days one purchase lasts in use, for a food not bought for each cooking (A44). */
  readonly lasts?: number
}

/** A pantry ingredient added to taste. It has no amount or expiry, and shopping skips it (A20). */
export type Spice = Incomplete & {
  readonly kind: "spice"
  readonly name: string
  /** Days one purchase lasts, when the list is to remind of it (A44). */
  readonly lasts?: number
}

export type Ingredient = Food | Spice

export type Step = {
  readonly text: string
  readonly minutes: number
  /** Runs on its own (boiling, baking, soaking) and leaves the cook free. */
  readonly passive: boolean
  /** The steps it waits for, by index: the one before it, or a list (empty runs in parallel). */
  readonly after: "previous" | readonly number[]
  readonly utensils: readonly string[]
  /** The days before the cooking it can be done in (A19). */
  readonly ahead: AheadDays
  /** The recipe's ingredients it uses: doing it ahead brings their purchase forward. */
  readonly ingredients: readonly IngredientId[]
}

/**
 * A step can be done from `max` days before its cooking up to `min` days before: a soak the day
 * before is 1 to 1, eggs boiled within the week are 0 to 7, a frozen sofrito is 0 to 90.
 */
export type AheadDays = { readonly min: number; readonly max: number }

export const NOT_AHEAD: AheadDays = { min: 0, max: 0 }

/** A spice's amount, which nothing reads: it is used to taste. */
export const TO_TASTE = 1

/** An amount of an ingredient, in `unit` when the recipe writes another than the ingredient's (A42). */
export type RecipeIngredient = {
  readonly ingredient: IngredientId
  readonly amount: number
  readonly unit?: string
}

export type Recipe = {
  readonly id: RecipeId
  readonly name: string
  readonly kind: RecipeKind
  readonly category: string
  readonly liking: Liking
  readonly plates: Plates
  /** Days it keeps in the fridge, counting the cooking day as day 1. */
  readonly keepsDays: number
  readonly ingredients: readonly RecipeIngredient[]
  readonly steps: readonly Step[]
  /**
   * A meal recipe that usually goes along with another dish, such as a salad (A31). The automatic
   * share serves it beside the dishes of a meal, and by hand it can also be the meal itself.
   */
  readonly side?: true
  /**
   * A snack recipe that blends its fruit, such as a smoothie: its fruit counts one portion a day at
   * most (A38).
   */
  readonly blended?: true
}

/** A recipe cooked on a day, times `mult`. It leaves one batch. */
export type Cooking = {
  readonly id: CookingId
  readonly recipe: RecipeId
  readonly day: Day
  readonly mult: number
  /** Set while the cooking is the recommender's proposal, with its reasons. */
  readonly proposal?: { readonly reasons: readonly string[] }
  /** The owner took its plates out of a meal: the automatic share leaves its free plates alone. */
  readonly manual?: true
}

export type Serving = { readonly cooking: CookingId; readonly plates: Plates }

export type MealEntry =
  | {
      readonly where: "home"
      readonly eaters: Eaters
      /** The dishes that fill the meal: one plate per diner between them. */
      readonly servings: readonly Serving[]
      /** Dishes that go along with them, one portion per diner on top, filling nothing (A31). */
      readonly sides?: readonly Serving[]
      /** Chosen by hand: the automatic share leaves it alone. */
      readonly manual?: true
    }
  /** Eaten at home, ordered ready: it needs no plates (A25). */
  | { readonly where: "order"; readonly eaters: Eaters; readonly recipe: RecipeId }

export type MealKey = `${string}|${Meal}`
export const mealKey = (day: Day, meal: Meal): MealKey => `${day}|${meal}`

/** The day a meal key names. */
export const dayOfKey = (key: string): Day => key.slice(0, 10) as Day

/** The meal a meal key names, or null when the key names none. */
export const mealOfKey = (key: string): Meal | null => {
  const m = key.slice(11)
  return m === "lunch" || m === "dinner" ? m : null
}

/** A weekly minimum or maximum over a category or a recipe, with its source. */
export type Goal = {
  readonly counts: "category" | "recipe"
  readonly which: string
  readonly min?: number
  readonly max?: number
  readonly source: "owner" | "guide"
}

export type Plan = {
  readonly version: 1
  /** This device's short id, which every new id carries so two devices never give the same one. */
  readonly device: string
  /** The last number this device gave to a new id. */
  readonly seq: number
  readonly noShopWeekdays: readonly Weekday[]
  readonly noCookDays: readonly Day[]
  /** The two people the plan is for (A34). */
  readonly people: Readonly<Record<Person, PersonInfo>>
  /** Who usually has each meal, by weekday. */
  readonly eaters: WeekEaters
  /** The kitchen's utensils, one of each, sorted. */
  readonly utensils: readonly string[]
  readonly ingredients: Readonly<Record<IngredientId, Ingredient>>
  readonly recipes: readonly Recipe[]
  readonly goals: readonly Goal[]
  readonly cookings: readonly Cooking[]
  /** Only the meals that differ from the default: at home with the usual diners and nothing served. */
  readonly meals: Readonly<Record<MealKey, MealEntry>>
  /** What each person usually eats between meals (A38). */
  readonly snacks: WeekSnacks
  /** Only the days a person eats between meals other than the usual. */
  readonly daySnacks: Readonly<Record<DaySnacksKey, readonly Snack[]>>
  /** Shopping items ticked, as `day|ingredient`. */
  readonly bought: readonly string[]
  /** What each item ticked bought, by the same key, in the food's own unit (A43). */
  readonly purchases: Readonly<Record<string, number>>
  /** The owner's last count of each food, by ingredient (A43). */
  readonly stock: Readonly<Record<IngredientId, StockCount>>
  /** The owner's last word on each ingredient that lasts (A44). */
  readonly lasting: Readonly<Record<IngredientId, LastingMark>>
  /** Where the owner shops (A46). */
  readonly stores: Readonly<Record<StoreId, Store>>
  /** What a food last cost at a store, as `ingredient|store` (A46). */
  readonly prices: Readonly<Record<string, Price>>
  /** What going to one more store on a trip has to save, in pesos (A46). */
  readonly extraTrip: number
  /** The chain's product each food is bought as, by `ingredient|chain` (A50, A51). */
  readonly products: Readonly<Record<string, ProductTie>>
  /** The ways the owner pays, whose discounts count (A49). */
  readonly payments: Readonly<Record<PaymentId, Payment>>
  /** The discounts the owner loaded (A49). */
  readonly discounts: Readonly<Record<DiscountId, Discount>>
  /** The chains' discounts as the server last read them from their sites, by its id (A52). */
  readonly chainDiscounts: Readonly<Record<string, ChainDiscount>>
  /** The chains' discounts the owner switched off, by the same id (A52). */
  readonly discountsOff: Readonly<Record<string, true>>
}

/** The supermarket chains whose prices the server may fetch (A50). */
export const CHAINS = ["coto", "carrefour", "jumbo", "disco", "vea", "dia", "changomas"] as const
export type Chain = (typeof CHAINS)[number]

/**
 * A place to shop (A46), of a chain or not. The main one gets what has no price anywhere: the
 * first marked main, or the first by id when none is.
 */
export type Store = {
  readonly name: string
  readonly chain?: Chain
  readonly main?: true
  /** The kind of Carrefour store it is, since some of the chain's discounts hold in some only. */
  readonly format?: StoreFormat
}

/** The kinds of Carrefour store (A52). */
export const STORE_FORMATS = ["hyper", "market", "express", "maxi"] as const
export type StoreFormat = (typeof STORE_FORMATS)[number]

/**
 * What one of a food's own unit cost at a store, on `day` (A46). One the server fetched from the
 * store's chain is marked, with the store's promos, which have conditions (A50).
 */
export type Price = {
  readonly perUnit: number
  readonly day: Day
  readonly chain?: true
  readonly promo?: string
  /**
   * What one of the unit cost before the shelf's discount, when it had one (A52). A discount that
   * does not stack with the shelf's takes its percent of this.
   */
  readonly list?: number
  /** The chain's card the shelf price needs, by the app's name for it (A53). Without it, the list price. */
  readonly card?: string
  /** The store's promo by quantity (A53). */
  readonly deal?: PriceDeal
  /** The store's promos do not add to a payment's discount: the larger of the two counts (A53). */
  readonly alone?: true
}

/**
 * A promo by quantity (A53): `amount` of the food's own unit, whole units of the chain's product,
 * cost `percent` less than the shelf price together, as 2 at 35 % less for "2do al 70%".
 */
export type PriceDeal = {
  readonly amount: number
  readonly percent: number
  /** The chain's card it needs, by the app's name for it. */
  readonly card?: string
}

/**
 * A chain's product a food is bought as (A50): its id in the chain's store, its name there, and
 * how many of the food's own unit one of the product's unit holds, as 500 g in a package.
 */
export type ChainProduct = { readonly id: string; readonly name: string; readonly size: number }

/** A food the owner untied from a chain's product, which the app does not tie again (A51). */
export type NoProduct = { readonly none: true }

/** What a food is bought as at a chain: a product, or none the owner wants. */
export type ProductTie = ChainProduct | NoProduct

/** A way to pay, by the name the owner gives it: a bank, a wallet (A49). */
export type Payment = { readonly name: string }

/** The foods a discount can be only for, as the banks name them, by the food groups of each. */
export const DISCOUNT_GROUPS = {
  meat: ["redMeat", "poultry", "processedMeat"],
  produce: ["veg", "starchy", "fruit"],
  fish: ["fish"],
  egg: ["egg"],
  deli: ["processedMeat"],
} as const satisfies Readonly<Record<string, readonly FoodGroup[]>>
export type DiscountGroup = keyof typeof DISCOUNT_GROUPS

/** What a discount's cap is counted over: each purchase, a week from Monday, or a month. */
export const CAP_PERIODS = ["purchase", "week", "month"] as const
export type CapPeriod = (typeof CAP_PERIODS)[number]

/**
 * A discount paying with one of the owner's ways (A49): at a store or at every store of a chain,
 * on some weekdays, a percent off up to a cap of pesos given back, until a day, and maybe only for
 * one group of foods.
 */
export type Discount = {
  readonly where: { readonly store: StoreId } | { readonly chain: Chain }
  readonly weekdays: readonly Weekday[]
  readonly payment: PaymentId
  readonly percent: number
  readonly cap?: { readonly pesos: number; readonly per: CapPeriod }
  /** The last day it holds. */
  readonly until?: Day
  readonly only?: DiscountGroup
}

/**
 * A chain's discount paying in some way, as the server read it from the chain's site (A52): the
 * owner does not edit it, and switches it off when it is wrong.
 */
export type ChainDiscount = {
  readonly chain: Chain
  readonly title: string
  /** The chain's short text of its conditions. */
  readonly note?: string
  /** The ways to pay it holds for, any of them, by the names the server gives every chain. */
  readonly payments: readonly string[]
  readonly weekdays: readonly Weekday[]
  readonly percent: number
  readonly cap?: { readonly pesos: number; readonly per: CapPeriod }
  /** The least a purchase has to cost, in pesos. */
  readonly min?: number
  readonly from?: Day
  readonly until?: Day
  /** Whether it adds to the shelf's discount. When it does not, the larger of the two counts. */
  readonly stacks: boolean
  /** The foods it leaves out. */
  readonly except: readonly DiscountGroup[]
  /** The kinds of Carrefour store it holds in, all when none is said. */
  readonly formats?: readonly StoreFormat[]
}

/**
 * What the owner said of an ingredient that lasts, on `day` (A44): it ran out, or there is still
 * some when the list asked.
 */
export type LastingMark = { readonly said: "out" | "still"; readonly day: Day }

/** How much of a food was left at the end of `day`, counted by the owner, in its own unit (A43). */
export type StockCount = { readonly day: Day; readonly amount: number }

/** One thing eaten between meals (A38): an amount of an ingredient in its unit, or portions of a recipe. */
export type Snack =
  | { readonly ingredient: IngredientId; readonly amount: number }
  | { readonly recipe: RecipeId; readonly portions: number }

/** What each person usually eats between meals, by weekday (A38). */
export type WeekSnacks = Readonly<Record<Person, Readonly<Record<Weekday, readonly Snack[]>>>>

/** The key of what an item ticked on a day bought, and of the tick itself. */
export const boughtKey = (day: Day, ingredient: IngredientId): string => `${day}|${ingredient}`

/** A day and a person, as `day|person`: the key of a day's own snacks. */
export type DaySnacksKey = `${string}|${Person}`
export const daySnacksKey = (day: Day, person: Person): DaySnacksKey => `${day}|${person}`

/** Nothing between meals on any day. */
export const NO_SNACKS: WeekSnacks = {
  owner: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
  partner: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
}

export type MealEaters = Readonly<Record<Meal, Eaters>>
export type WeekEaters = Readonly<Record<Weekday, MealEaters>>

/** The same eaters every day of the week. */
export const everyDay = (d: MealEaters): WeekEaters => ({
  0: d,
  1: d,
  2: d,
  3: d,
  4: d,
  5: d,
  6: d,
})

/** The owner's case (A34): the partner lunches at work, and both have dinner at home. */
export const DEFAULT_EATERS: WeekEaters = everyDay({
  lunch: { owner: "home", partner: "out", guests: 0 },
  dinner: { owner: "home", partner: "home", guests: 0 },
})

export const DEFAULT_PEOPLE: Readonly<Record<Person, PersonInfo>> = {
  owner: { name: "Vos" },
  partner: { name: "Ella" },
}

export const DEFAULT_UTENSILS: readonly string[] = [
  "bowl",
  "colador",
  "cuchillo",
  "fuente de horno",
  "molde",
  "olla chica",
  "olla grande",
  "sartén",
  "tabla",
]

/** No item ticked with what it bought. */
export const NO_PURCHASES: Plan["purchases"] = {}

/** No food counted by the owner. */
export const NO_STOCK: Plan["stock"] = {}

/** Nothing said of any ingredient that lasts. */
export const NO_LASTING: Plan["lasting"] = {}

/** What one more store on a trip has to save when the owner has not said. */
export const EXTRA_TRIP = 3000

/** No store. */
export const NO_STORES: Plan["stores"] = {}

/** No price. */
export const NO_PRICES: Plan["prices"] = {}

/** No food tied to a chain's product. */
export const NO_PRODUCTS: Plan["products"] = {}

/** No way to pay named. */
export const NO_PAYMENTS: Plan["payments"] = {}

/** No discount. */
export const NO_DISCOUNTS: Plan["discounts"] = {}

/** No chain's discount read. */
export const NO_CHAIN_DISCOUNTS: Plan["chainDiscounts"] = {}

/** No chain's discount switched off. */
export const NO_DISCOUNTS_OFF: Plan["discountsOff"] = {}

/** The plan the app starts with: no recipes (A18). */
export const emptyPlan = (device: string): Plan => ({
  version: 1,
  device,
  seq: 0,
  noShopWeekdays: [],
  noCookDays: [],
  people: DEFAULT_PEOPLE,
  eaters: DEFAULT_EATERS,
  utensils: DEFAULT_UTENSILS,
  ingredients: {},
  recipes: [],
  goals: [],
  cookings: [],
  meals: {},
  snacks: NO_SNACKS,
  daySnacks: {},
  bought: [],
  purchases: NO_PURCHASES,
  stock: NO_STOCK,
  lasting: NO_LASTING,
  stores: NO_STORES,
  prices: NO_PRICES,
  extraTrip: EXTRA_TRIP,
  products: NO_PRODUCTS,
  payments: NO_PAYMENTS,
  discounts: NO_DISCOUNTS,
  chainDiscounts: NO_CHAIN_DISCOUNTS,
  discountsOff: NO_DISCOUNTS_OFF,
})

/**
 * The plan in place of `local` on this device: its contents, with this device's id and a `seq`
 * past every id either gave, so a file from another device or from earlier gives no id twice.
 */
export const onThisDevice = (local: Plan, contents: Plan): Plan => ({
  ...contents,
  device: local.device,
  seq: Math.max(local.seq, contents.seq),
})

/** A new id, and the plan that has given it. */
export function nextId(plan: Plan, prefix: string): [string, Plan] {
  const seq = plan.seq + 1
  return [`${prefix}${plan.device}.${seq}`, { ...plan, seq }]
}

export const withMeal = (plan: Plan, day: Day, meal: Meal, entry: MealEntry): Plan => ({
  ...plan,
  meals: { ...plan.meals, [mealKey(day, meal)]: entry },
})
