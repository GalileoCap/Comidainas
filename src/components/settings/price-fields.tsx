// A food's price at each store, in its ingredient's form (A46): by the kilo or the litre for one
// counted in grams or millilitres, with the day it is from. A store of a chain takes its price from
// the chain's product the food is tied to (A50).
import { useState } from "react"
import { unlinkProduct } from "@/core/chain-prices"
import type { Day } from "@/core/days"
import { CHAIN_NAME, short } from "@/core/format"
import { CHAINS, type Chain, type Food, type IngredientId, type Plan } from "@/core/model"
import {
  pricedPer,
  priceKey,
  productKey,
  removePrice,
  setPrice,
  storesInOrder,
} from "@/core/prices"
import { act } from "@/effects/store"
import { LinkButton, NumberField } from "../controls"
import { FormLine, Text } from "../layout"
import { ProductSearch, type Search } from "./product-search"

/** What a field with no price shows. */
const NO_PRICE = 0

export function PriceFields({
  plan,
  id,
  food,
  today,
  search,
}: {
  readonly plan: Plan
  readonly id: IngredientId
  readonly food: Food
  readonly today: Day
  /** How the product window searches, when not the server's. */
  readonly search?: Search
}) {
  const [searching, setSearching] = useState<Chain | null>(null)
  const per = pricedPer(food)
  const chains = CHAINS.filter((c) => Object.values(plan.stores).some((s) => s.chain === c))
  return (
    <>
      {storesInOrder(plan).map(([store, s]) => {
        const price = plan.prices[priceKey(id, store)]
        return (
          <FormLine key={store} label={`En ${s.name}`}>
            $
            <NumberField
              label={`Precio de ${food.name} en ${s.name}, por ${per.unit}`}
              value={price === undefined ? NO_PRICE : price.perUnit * per.k}
              min={0}
              decimals
              className="w-24"
              onValue={(n) =>
                act((p) =>
                  n > 0 ? setPrice(p, id, store, n / per.k, today) : removePrice(p, id, store),
                )
              }
            />
            por {per.unit}
            {price !== undefined && (
              <>
                <Text tone="muted" small>
                  {price.chain === true ? "de la cadena, " : ""}del {short(price.day)}
                  {price.promo === undefined ? "" : ` · ${price.promo}`}
                </Text>
                <LinkButton quiet onClick={() => act((p) => removePrice(p, id, store))}>
                  Sacar
                </LinkButton>
              </>
            )}
          </FormLine>
        )
      })}
      {chains.map((chain) => {
        const product = plan.products[productKey(id, chain)]
        return (
          <FormLine key={chain} label={`Producto de ${CHAIN_NAME[chain]}`}>
            {product === undefined || "none" in product ? (
              <LinkButton onClick={() => setSearching(chain)}>
                Buscar en {CHAIN_NAME[chain]}
              </LinkButton>
            ) : (
              <>
                <Text>{product.name}</Text>
                <LinkButton quiet onClick={() => setSearching(chain)}>
                  Cambiar
                </LinkButton>
                <LinkButton quiet onClick={() => act((p) => unlinkProduct(p, id, chain))}>
                  Desunir
                </LinkButton>
              </>
            )}
          </FormLine>
        )
      })}
      {searching !== null && (
        <ProductSearch
          id={id}
          food={food}
          chain={searching}
          today={today}
          onClose={() => setSearching(null)}
          {...(search === undefined ? {} : { search })}
        />
      )}
    </>
  )
}
