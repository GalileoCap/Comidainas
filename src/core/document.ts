// The plan as a file (A3): decoding what comes from outside, and the export the encoder takes.
import { parseDay } from "./days"
import {
  amountOf,
  Bad,
  bool,
  count,
  day,
  isObj,
  list,
  type Obj,
  obj,
  oneOf,
  optional,
  positive,
  record,
  str,
  weekdayOf,
} from "./decode"
import { chainDiscountsOf, discountsOf, discountsOffOf, paymentsOf } from "./decode-discounts"
import { eatersOf, eatersOrCount, peopleOf, weekEatersOf } from "./decode-people"
import { extraTripOf, pricesOf, productsOf, storesOf } from "./decode-prices"
import { daySnacksOf, weekSnacksOf } from "./decode-snacks"
import { lastingOf, purchasesOf, stockOf } from "./decode-stock"
import {
  type AheadDays,
  type Cooking,
  cookingId,
  FOOD_GROUPS,
  FOOD_STATES,
  type Food,
  type FoodGroup,
  type FoodState,
  type Goal,
  type Ingredient,
  ingredientId,
  type Liking,
  type Meal,
  type MealEntry,
  type MealKey,
  mealKey,
  type Nutrition,
  type OtherUnit,
  PEOPLE,
  type Per100g,
  type Plan,
  plates,
  type Recipe,
  recipeId,
  type Serving,
  type Step,
  VEG_GROUPS,
  type VegGroup,
} from "./model"
import { priceParts, productParts } from "./prices"
import { err, ok, type Result } from "./result"
import { converts } from "./units"

/** Where the document is wrong, as a path into it. */
export type DecodeError =
  | { readonly kind: "not-an-object" }
  | { readonly kind: "unknown-version"; readonly version: string }
  | { readonly kind: "invalid"; readonly at: string }

/** The only shape a file is written in, and only `exportPlan` makes it. */
export type ExportV1 = { readonly app: "comidainas"; readonly plan: Plan }

export const exportPlan = (plan: Plan): ExportV1 => ({ app: "comidainas", plan })

const likingOf = (v: unknown, at: string): Liking | Bad =>
  v === 1 || v === 2 || v === 3 ? v : new Bad(at)

function per100g(v: unknown, at: string): Per100g | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const kcal = amountOf(o["kcal"], `${at}.kcal`)
  const protein = amountOf(o["protein"], `${at}.protein`)
  const fiber = amountOf(o["fiber"], `${at}.fiber`)
  const sodium = amountOf(o["sodium"], `${at}.sodium`)
  if (kcal instanceof Bad) return kcal
  if (protein instanceof Bad) return protein
  if (fiber instanceof Bad) return fiber
  if (sodium instanceof Bad) return sodium
  return { kcal, protein, fiber, sodium }
}

function nutrition(v: unknown, at: string): Nutrition | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const group = oneOf<FoodGroup>(FOOD_GROUPS)(o["group"], `${at}.group`)
  const veg = optional(o["veg"], `${at}.veg`, oneOf<VegGroup>(VEG_GROUPS))
  const fdc = optional(o["fdc"], `${at}.fdc`, count)
  const state = optional(o["state"], `${at}.state`, oneOf<FoodState>(FOOD_STATES))
  const per = optional(o["per100g"], `${at}.per100g`, per100g)
  if (group instanceof Bad) return group
  if (veg instanceof Bad) return veg
  if (fdc instanceof Bad) return fdc
  if (state instanceof Bad) return state
  if (per instanceof Bad) return per
  if (o["ultra"] !== undefined && o["ultra"] !== true) return new Bad(`${at}.ultra`)
  return {
    group,
    ...(veg === undefined ? {} : { veg }),
    ...(o["ultra"] ? { ultra: true as const } : {}),
    ...(fdc === undefined ? {} : { fdc }),
    ...(state === undefined ? {} : { state }),
    ...(per === undefined ? {} : { per100g: per }),
  }
}

function ingredient(v: unknown, at: string): Ingredient | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  if (name instanceof Bad) return name
  if (o["incomplete"] !== undefined && o["incomplete"] !== true) return new Bad(`${at}.incomplete`)
  const mark: { readonly incomplete?: true } = o["incomplete"] ? { incomplete: true } : {}
  const lasts = optional(o["lasts"], `${at}.lasts`, positive)
  if (lasts instanceof Bad) return lasts
  const lasting = lasts === undefined ? {} : { lasts }
  if (o["kind"] === "spice") return { kind: "spice", name, ...mark, ...lasting }
  // A file written before spices existed has no kind: every ingredient in it is a food.
  if (o["kind"] !== "food" && o["kind"] !== undefined) return new Bad(`${at}.kind`)
  const unit = str(o["unit"], `${at}.unit`)
  const keepsDays = positive(o["keepsDays"], `${at}.keepsDays`)
  const n = optional(o["nutrition"], `${at}.nutrition`, nutrition)
  const grams = gramsOf(o, at)
  const units = optional(o["units"], `${at}.units`, (x, a) => list(x, a, otherUnit))
  const buyIn = optional(o["buyIn"], `${at}.buyIn`, str)
  if (unit instanceof Bad) return unit
  if (keepsDays instanceof Bad) return keepsDays
  if (n instanceof Bad) return n
  if (grams instanceof Bad) return grams
  if (units instanceof Bad) return units
  if (buyIn instanceof Bad) return buyIn
  const food: Food = {
    kind: "food",
    name,
    unit,
    keepsDays,
    ...mark,
    ...(grams === undefined ? {} : { grams }),
    ...(units === undefined ? {} : { units }),
    ...(buyIn === undefined ? {} : { buyIn }),
    ...(n === undefined ? {} : { nutrition: n }),
    ...lasting,
  }
  return buyIn === undefined || converts(food, buyIn) ? food : new Bad(`${at}.buyIn`)
}

/** The grams of a food's unit. A file written before units has them in the nutrition. */
function gramsOf(o: Obj, at: string): number | undefined | Bad {
  if (o["grams"] !== undefined) return positive(o["grams"], `${at}.grams`)
  const n = o["nutrition"]
  return isObj(n)
    ? optional(n["gramsPerUnit"], `${at}.nutrition.gramsPerUnit`, positive)
    : undefined
}

function otherUnit(v: unknown, at: string): OtherUnit | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const name = str(o["name"], `${at}.name`)
  const grams = positive(o["grams"], `${at}.grams`)
  if (name instanceof Bad) return name
  if (grams instanceof Bad) return grams
  return { name, grams }
}

/** A file written before the window has `aheadDays`, the most days ahead, and no least. */
function aheadOf(o: Obj, at: string): AheadDays | Bad {
  if (o["ahead"] === undefined) {
    const max = count(o["aheadDays"], `${at}.aheadDays`)
    return max instanceof Bad ? max : { min: 0, max }
  }
  const a = obj(o["ahead"], `${at}.ahead`)
  if (a instanceof Bad) return a
  const min = count(a["min"], `${at}.ahead.min`)
  const max = count(a["max"], `${at}.ahead.max`)
  if (min instanceof Bad) return min
  if (max instanceof Bad) return max
  return min <= max ? { min, max } : new Bad(`${at}.ahead`)
}

function step(v: unknown, at: string): Step | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const text = str(o["text"], `${at}.text`)
  const minutes = count(o["minutes"], `${at}.minutes`)
  const passive = bool(o["passive"], `${at}.passive`)
  const after = o["after"] === "previous" ? "previous" : list(o["after"], `${at}.after`, count)
  const utensils = list(o["utensils"], `${at}.utensils`, str)
  const ahead = aheadOf(o, at)
  const ingredients = list(o["ingredients"], `${at}.ingredients`, (x, a) => {
    const s = str(x, a)
    return s instanceof Bad ? s : ingredientId(s)
  })
  if (text instanceof Bad) return text
  if (minutes instanceof Bad) return minutes
  if (passive instanceof Bad) return passive
  if (after instanceof Bad) return after
  if (utensils instanceof Bad) return utensils
  if (ahead instanceof Bad) return ahead
  if (ingredients instanceof Bad) return ingredients
  return { text, minutes, passive, after, utensils, ahead, ingredients }
}

function recipe(v: unknown, at: string): Recipe | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const id = str(o["id"], `${at}.id`)
  const name = str(o["name"], `${at}.name`)
  const kind =
    o["kind"] === "meal" || o["kind"] === "snack" || o["kind"] === "order"
      ? o["kind"]
      : new Bad(`${at}.kind`)
  const category = str(o["category"], `${at}.category`)
  const liking = likingOf(o["liking"], `${at}.liking`)
  const yields = positive(o["plates"], `${at}.plates`)
  const keepsDays = positive(o["keepsDays"], `${at}.keepsDays`)
  const ingredients = list(o["ingredients"], `${at}.ingredients`, (x, a) => {
    const i = obj(x, a)
    if (i instanceof Bad) return i
    const ing = str(i["ingredient"], `${a}.ingredient`)
    const amount = positive(i["amount"], `${a}.amount`)
    const unit = optional(i["unit"], `${a}.unit`, str)
    if (ing instanceof Bad) return ing
    if (amount instanceof Bad) return amount
    if (unit instanceof Bad) return unit
    return { ingredient: ingredientId(ing), amount, ...(unit === undefined ? {} : { unit }) }
  })
  const steps = list(o["steps"], `${at}.steps`, step)
  const side = o["side"] === true || o["side"] === undefined ? o["side"] : new Bad(`${at}.side`)
  const blended =
    o["blended"] === true || o["blended"] === undefined ? o["blended"] : new Bad(`${at}.blended`)
  if (id instanceof Bad) return id
  if (name instanceof Bad) return name
  if (kind instanceof Bad) return kind
  if (category instanceof Bad) return category
  if (liking instanceof Bad) return liking
  if (yields instanceof Bad) return yields
  if (keepsDays instanceof Bad) return keepsDays
  if (ingredients instanceof Bad) return ingredients
  if (steps instanceof Bad) return steps
  if (side instanceof Bad) return side
  if (blended instanceof Bad) return blended
  return {
    id: recipeId(id),
    name,
    kind,
    category,
    liking,
    plates: plates(yields),
    keepsDays,
    ingredients,
    steps,
    ...(side && { side }),
    ...(blended && { blended }),
  }
}

function cooking(v: unknown, at: string): Cooking | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const id = str(o["id"], `${at}.id`)
  const rid = str(o["recipe"], `${at}.recipe`)
  const d = day(o["day"], `${at}.day`)
  const mult = positive(o["mult"], `${at}.mult`)
  const proposal = optional(o["proposal"], `${at}.proposal`, (x, a) => {
    const p = obj(x, a)
    if (p instanceof Bad) return p
    const reasons = list(p["reasons"], `${a}.reasons`, str)
    return reasons instanceof Bad ? reasons : { reasons }
  })
  if (id instanceof Bad) return id
  if (rid instanceof Bad) return rid
  if (d instanceof Bad) return d
  if (mult instanceof Bad) return mult
  if (proposal instanceof Bad) return proposal
  if (o["manual"] !== undefined && o["manual"] !== true) return new Bad(`${at}.manual`)
  const base = {
    id: cookingId(id),
    recipe: recipeId(rid),
    day: d,
    mult,
    ...(o["manual"] === true && { manual: true as const }),
  }
  return proposal ? { ...base, proposal } : base
}

function serving(v: unknown, at: string): Serving | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const id = str(o["cooking"], `${at}.cooking`)
  const n = count(o["plates"], `${at}.plates`)
  if (id instanceof Bad) return id
  if (n instanceof Bad) return n
  return { cooking: cookingId(id), plates: plates(n) }
}

function mealEntry(v: unknown, at: string): MealEntry | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const n =
    o["eaters"] === undefined
      ? eatersOrCount(o["diners"], `${at}.diners`)
      : eatersOf(o["eaters"], `${at}.eaters`)
  if (n instanceof Bad) return n
  // A meal eaten out was its own kind before: it is the two of them out, and nothing served.
  if (o["where"] === "out")
    return { where: "home", eaters: { owner: "out", partner: "out", guests: 0 }, servings: [] }
  if (o["where"] === "order") {
    const rid = str(o["recipe"], `${at}.recipe`)
    return rid instanceof Bad ? rid : { where: "order", eaters: n, recipe: recipeId(rid) }
  }
  if (o["where"] !== "home") return new Bad(`${at}.where`)
  const servings = list(o["servings"], `${at}.servings`, serving)
  const sides = optional(o["sides"], `${at}.sides`, (x, a) => list(x, a, serving))
  if (servings instanceof Bad) return servings
  if (sides instanceof Bad) return sides
  if (o["manual"] !== true && o["manual"] !== undefined) return new Bad(`${at}.manual`)
  return {
    where: "home",
    eaters: n,
    servings,
    ...(sides !== undefined && sides.length > 0 && { sides }),
    ...(o["manual"] === true && { manual: true as const }),
  }
}

const MEAL_KEY = /^(\d{4}-\d{2}-\d{2})\|(lunch|dinner)$/

function meals(v: unknown, at: string): Readonly<Record<MealKey, MealEntry>> | Bad {
  const r = record(v, at, mealEntry)
  if (r instanceof Bad) return r
  const out: Record<MealKey, MealEntry> = {}
  for (const [k, entry] of Object.entries(r)) {
    const m = k.match(MEAL_KEY)
    const d = m?.[1] === undefined ? undefined : parseDay(m[1])
    const meal: Meal | undefined = m?.[2] === "lunch" || m?.[2] === "dinner" ? m[2] : undefined
    if (!d?.ok || meal === undefined) return new Bad(`${at}.${k}`)
    out[mealKey(d.value, meal)] = entry
  }
  return out
}

function goal(v: unknown, at: string): Goal | Bad {
  const o = obj(v, at)
  if (o instanceof Bad) return o
  const counts =
    o["counts"] === "category" || o["counts"] === "recipe" ? o["counts"] : new Bad(`${at}.counts`)
  const which = str(o["which"], `${at}.which`)
  const source =
    o["source"] === "owner" || o["source"] === "guide" ? o["source"] : new Bad(`${at}.source`)
  const min = optional(o["min"], `${at}.min`, count)
  const max = optional(o["max"], `${at}.max`, count)
  if (counts instanceof Bad) return counts
  if (which instanceof Bad) return which
  if (source instanceof Bad) return source
  if (min instanceof Bad) return min
  if (max instanceof Bad) return max
  return {
    counts,
    which,
    source,
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
  }
}

/** A file written before utensils were one of each counts them: its names are kept. */
function utensilsOf(v: unknown): readonly string[] | Bad {
  if (Array.isArray(v)) return list(v, "utensils", str)
  const counted = record(v, "utensils", count)
  return counted instanceof Bad ? counted : Object.keys(counted).toSorted()
}

function planOf(o: Obj): Plan | Bad {
  // A file written before devices had ids has none. Importing gives it this device's, and a stored
  // one gets a new id when the store loads it.
  const device = o["device"] === undefined ? "" : str(o["device"], "device")
  const seq = count(o["seq"], "seq")
  const noShopWeekdays = list(o["noShopWeekdays"], "noShopWeekdays", weekdayOf)
  const noCookDays = list(o["noCookDays"], "noCookDays", day)
  const people = peopleOf(o["people"], "people")
  const weekEaters =
    o["eaters"] === undefined
      ? weekEatersOf(o["diners"], "diners")
      : weekEatersOf(o["eaters"], "eaters")
  const utensils = utensilsOf(o["utensils"])
  const ingredients = record(o["ingredients"], "ingredients", ingredient)
  const recipes = list(o["recipes"], "recipes", recipe)
  const goals = list(o["goals"], "goals", goal)
  const cookings = list(o["cookings"], "cookings", cooking)
  const ms = meals(o["meals"], "meals")
  const bought = list(o["bought"], "bought", str)
  const purchases = purchasesOf(o["purchases"])
  const stock = stockOf(o["stock"])
  const lasting = lastingOf(o["lasting"])
  const stores = storesOf(o["stores"])
  const prices = pricesOf(o["prices"])
  const extraTrip = extraTripOf(o["extraTrip"])
  const products = productsOf(o["products"])
  const payments = paymentsOf(o["payments"])
  const discounts = discountsOf(o["discounts"])
  const chainDiscounts = chainDiscountsOf(o["chainDiscounts"])
  const discountsOff = discountsOffOf(o["discountsOff"])
  const snacks = weekSnacksOf(o["snacks"], "snacks")
  const daySnacks = daySnacksOf(o["daySnacks"], "daySnacks")
  if (device instanceof Bad) return device
  if (seq instanceof Bad) return seq
  if (noShopWeekdays instanceof Bad) return noShopWeekdays
  if (noCookDays instanceof Bad) return noCookDays
  if (people instanceof Bad) return people
  if (weekEaters instanceof Bad) return weekEaters
  if (utensils instanceof Bad) return utensils
  if (ingredients instanceof Bad) return ingredients
  if (recipes instanceof Bad) return recipes
  if (goals instanceof Bad) return goals
  if (cookings instanceof Bad) return cookings
  if (ms instanceof Bad) return ms
  if (bought instanceof Bad) return bought
  if (purchases instanceof Bad) return purchases
  if (stock instanceof Bad) return stock
  if (lasting instanceof Bad) return lasting
  if (stores instanceof Bad) return stores
  if (prices instanceof Bad) return prices
  if (extraTrip instanceof Bad) return extraTrip
  if (products instanceof Bad) return products
  if (payments instanceof Bad) return payments
  if (discounts instanceof Bad) return discounts
  if (chainDiscounts instanceof Bad) return chainDiscounts
  if (discountsOff instanceof Bad) return discountsOff
  if (snacks instanceof Bad) return snacks
  if (daySnacks instanceof Bad) return daySnacks
  const out: Plan = {
    version: 1,
    device,
    seq,
    noShopWeekdays,
    noCookDays,
    people,
    eaters: weekEaters,
    utensils,
    ingredients,
    recipes,
    goals,
    cookings,
    meals: ms,
    snacks,
    daySnacks,
    bought,
    purchases,
    stock,
    lasting,
    stores,
    prices,
    extraTrip,
    products,
    payments,
    discounts,
    chainDiscounts,
    discountsOff,
  }
  return references(out)
}

/** Every cooking and every ordered meal names a recipe in the plan, and every serving a cooking. */
function references(p: Plan): Plan | Bad {
  const recipeIds = new Set(p.recipes.map((r) => r.id))
  const cookingIds = new Set(p.cookings.map((c) => c.id))
  for (const [i, c] of p.cookings.entries())
    if (!recipeIds.has(c.recipe)) return new Bad(`cookings[${i}].recipe`)
  for (const [k, m] of Object.entries(p.meals)) {
    if (m.where === "order" && !recipeIds.has(m.recipe)) return new Bad(`meals.${k}.recipe`)
    if (m.where !== "home") continue
    for (const [i, s] of m.servings.entries())
      if (!cookingIds.has(s.cooking)) return new Bad(`meals.${k}.servings[${i}]`)
    if (m.sides)
      for (const [i, s] of m.sides.entries())
        if (!cookingIds.has(s.cooking)) return new Bad(`meals.${k}.sides[${i}]`)
  }
  const snackLists = [
    ...Object.values(p.daySnacks),
    ...PEOPLE.flatMap((who) => Object.values(p.snacks[who])),
  ]
  for (const k of Object.keys(p.purchases))
    if (!(k.slice(11) in p.ingredients)) return new Bad(`purchases.${k}`)
  for (const k of Object.keys(p.stock)) if (!(k in p.ingredients)) return new Bad(`stock.${k}`)
  for (const k of Object.keys(p.lasting)) if (!(k in p.ingredients)) return new Bad(`lasting.${k}`)
  for (const k of Object.keys(p.prices)) {
    const [ing, store] = priceParts(k)
    if (!(ing in p.ingredients) || !(store in p.stores)) return new Bad(`prices.${k}`)
  }
  for (const k of Object.keys(p.products)) {
    const parts = productParts(k)
    if (parts === undefined || !(parts[0] in p.ingredients)) return new Bad(`products.${k}`)
  }
  for (const [k, d] of Object.entries(p.discounts)) {
    if (!(d.payment in p.payments)) return new Bad(`discounts.${k}.payment`)
    if ("store" in d.where && !(d.where.store in p.stores)) return new Bad(`discounts.${k}.where`)
  }
  for (const s of snackLists.flat()) {
    if ("ingredient" in s && !(s.ingredient in p.ingredients)) return new Bad("snacks")
    if ("recipe" in s && !recipeIds.has(s.recipe)) return new Bad("snacks")
  }
  for (const [i, r] of p.recipes.entries()) {
    for (const [j, x] of r.ingredients.entries()) {
      const ing = p.ingredients[x.ingredient]
      if (ing === undefined) return new Bad(`recipes[${i}].ingredients[${j}]`)
      if (x.unit !== undefined && (ing.kind !== "food" || !converts(ing, x.unit)))
        return new Bad(`recipes[${i}].ingredients[${j}].unit`)
    }
  }
  return p
}

/** The plan in an exported file, checked field by field, or the first place it is wrong. */
export function decodeExport(raw: unknown): Result<Plan, DecodeError> {
  if (!isObj(raw) || raw["app"] !== "comidainas" || !isObj(raw["plan"]))
    return err({ kind: "not-an-object" })
  const p = raw["plan"]
  if (p["version"] !== 1) return err({ kind: "unknown-version", version: String(p["version"]) })
  const out = planOf(p)
  return out instanceof Bad ? err({ kind: "invalid", at: out.at }) : ok(out)
}
