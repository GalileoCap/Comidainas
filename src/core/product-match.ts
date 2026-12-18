// Which chain's product a food is bought as, chosen by the app (A51, docs/plan-precios.md, 6e).
// The product has to name every word of the food, and nothing made from it that the food does not
// name. Of those that name it first, the cheapest by the food's own unit wins.
import { type ChainItem, guessSize } from "./chain-prices"
import { type Chain, type Food, type IngredientId, ingredientId, type Plan } from "./model"
import { productKey } from "./prices"

/** Words that join, which a name may have or not. */
const JOINING = new Set(["de", "del", "la", "el", "los", "las", "y", "con", "en", "x", "a", "al"])

/** A word as it is compared: no accent, no case, no plural, no gender. */
function stem(word: string): string {
  const w = word
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
  const one =
    w.length > 4 && w.endsWith("ces")
      ? `${w.slice(0, -3)}z`
      : w.length > 4 && /[lnrdzj]es$/.test(w)
        ? w.slice(0, -2)
        : w.length > 3 && w.endsWith("s")
          ? w.slice(0, -1)
          : w
  return one.length > 3 && one.endsWith("a") ? `${one.slice(0, -1)}o` : one
}

/** Words as they are compared. */
const stems = (ws: readonly string[]): ReadonlySet<string> => new Set(ws.map(stem))

/**
 * Words of a product made from a food, or of one only named after it. A product with one of them
 * is not the food, unless the food's name has it too.
 */
const MADE_OF = stems([
  "sopa",
  "salsa",
  "pure",
  "caldo",
  "jugo",
  "sabor",
  "saborizado",
  "saborizada",
  "galletita",
  "snack",
  "chip",
  "helado",
  "mermelada",
  "pate",
  "ketchup",
  "triturado",
  "extracto",
  "deshidratado",
  "polvo",
  "pascua",
  "alfajor",
  "barra",
  "yogur",
  "postre",
  "tarta",
  "empanada",
  "pizza",
  "rebozado",
  "relleno",
  "nugget",
  "hamburguesa",
  "aderezo",
  "condimento",
  "pickle",
  "encurtido",
  "shampoo",
  "jabon",
  "perfume",
  "alimento",
  "aceite",
  "lata",
  "conserva",
  "salmuera",
  "remojado",
  "cocido",
  "condimentado",
  "mezcla",
  "tetra",
  "noqui",
  "fideo",
  "tallarin",
  "spaghetti",
  "tirabuzon",
  "mostachol",
  "fetuccine",
  "pasta",
  "raviol",
  "sorrentino",
  "canelon",
  "lasagna",
  "medallon",
  "formita",
  "tirita",
  "bocadito",
  "milanesa",
  "bastoncito",
])

/** Words of a product that is the food kept another way: it is chosen only when nothing else fits. */
const KEPT_OTHERWISE = stems(["congelado", "bebible", "deshidratado", "ultracongelado"])

/** A name's words, stemmed, without the joining ones. */
const words = (name: string): readonly string[] =>
  name
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w !== "")
    .map(stem)
    .filter((w) => !JOINING.has(w))

/**
 * How well the product's name says the food, lower is better: kept another way, then where it
 * first says it. Undefined when it does not say all of it, or says something made of it.
 */
function namesAt(food: readonly string[], product: readonly string[]): number | undefined {
  const other = (w: string) => !food.includes(w)
  if (!food.every((w) => product.includes(w))) return undefined
  if (product.some((w) => MADE_OF.has(w) && other(w))) return undefined
  const kept = product.some((w) => KEPT_OTHERWISE.has(w) && other(w)) ? product.length : 0
  return kept + Math.min(...food.map((w) => product.indexOf(w)))
}

/** The product chosen and how many of the food's unit one of it holds. */
export type Pick = { readonly product: ChainItem; readonly size: number }

/** The product of a search the food is bought as, if one fits. */
export function pickProduct(food: Food, found: readonly ChainItem[]): Pick | undefined {
  const own = words(food.name)
  if (own.length === 0) return undefined
  let best: { readonly pick: Pick; readonly at: number; readonly perUnit: number } | undefined
  for (const product of found) {
    const at = namesAt(own, words(product.name))
    const size = at === undefined ? undefined : guessSize(food, product)
    if (at === undefined || size === undefined || size <= 0) continue
    const perUnit = product.price / size
    const better = best === undefined || at < best.at || (at === best.at && perUnit < best.perUnit)
    if (better) best = { pick: { product, size }, at, perUnit }
  }
  return best?.pick
}

/**
 * The foods to tie, each with a chain the owner has a store of where it has no product, in the
 * order of their ids. One the owner untied stays untied.
 */
export function untied(plan: Plan): readonly (readonly [IngredientId, Chain])[] {
  const chains = [
    ...new Set(Object.values(plan.stores).flatMap((s) => (s.chain === undefined ? [] : [s.chain]))),
  ].toSorted()
  return Object.entries(plan.ingredients)
    .filter(([, ing]) => ing.kind === "food")
    .map(([k]) => ingredientId(k))
    .toSorted()
    .flatMap((ing) =>
      chains
        .filter((chain) => plan.products[productKey(ing, chain)] === undefined)
        .map((chain) => [ing, chain] as const),
    )
}
