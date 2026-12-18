// A food's price at each store, in its ingredient's form (A46): by the kilo or the litre for one
// counted in grams or millilitres, with the day it is from.
import type { Day } from "@/core/days"
import { short } from "@/core/format"
import type { Food, IngredientId, Plan } from "@/core/model"
import { pricedPer, priceKey, removePrice, setPrice, storesInOrder } from "@/core/prices"
import { act } from "@/effects/store"
import { LinkButton, NumberField } from "../controls"
import { FormLine, Text } from "../layout"

/** What a field with no price shows. */
const NO_PRICE = 0

export function PriceFields({
  plan,
  id,
  food,
  today,
}: {
  readonly plan: Plan
  readonly id: IngredientId
  readonly food: Food
  readonly today: Day
}) {
  const per = pricedPer(food)
  return storesInOrder(plan).map(([store, s]) => {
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
              del {short(price.day)}
            </Text>
            <LinkButton quiet onClick={() => act((p) => removePrice(p, id, store))}>
              Sacar
            </LinkButton>
          </>
        )}
      </FormLine>
    )
  })
}
