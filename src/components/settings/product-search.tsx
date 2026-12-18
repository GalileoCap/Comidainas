// Ties a food to a chain's product (A50, docs/plan-precios.md, 6d): the owner searches the
// chain's store, picks the product, and says how much of the food one of it holds when the app
// cannot tell. From then on the server fetches its price each day.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { type ChainItem, guessSize, linkProduct } from "@/core/chain-prices"
import type { Day } from "@/core/days"
import { CHAIN_NAME, money } from "@/core/format"
import type { Chain, Food, IngredientId } from "@/core/model"
import type { Result } from "@/core/result"
import type { ApiError } from "@/effects/api"
import { searchProducts } from "@/effects/chain-prices"
import { act } from "@/effects/store"
import { cn } from "@/lib/cn"
import { NumberField, PlainButton, SearchField } from "../controls"
import { FormLine, Row, Stack, Text } from "../layout"
import { Modal, ModalClose } from "../modal"
import { ACCENTED, EDIT_ROW } from "../shared-looks"

/** A search of a chain's store, as the server makes it. */
export type Search = (
  chain: Chain,
  q: string,
) => Promise<Result<readonly ChainItem[], ApiError | "not-joined">>

const PROBLEM: Readonly<Record<ApiError | "not-joined", string>> = {
  "not-joined":
    "Para buscar en las cadenas, el plan tiene que estar en el servidor: Configuración, Datos.",
  offline: "Sin red. Probá cuando vuelva.",
  unauthorized: "El servidor no reconoce este plan.",
  clock: "La cadena no respondió. Probá de nuevo.",
  server: "La cadena no respondió. Probá de nuevo.",
}

/** What the window shows under the search. */
type Found =
  | { readonly at: "idle" }
  | { readonly at: "searching" }
  | { readonly at: "failed"; readonly why: string }
  | { readonly at: "found"; readonly items: readonly ChainItem[] }

/** What a size field with nothing the app could tell shows. */
const NO_SIZE = 0

export function ProductSearch({
  id,
  food,
  chain,
  today,
  onClose,
  search = searchProducts,
}: {
  readonly id: IngredientId
  readonly food: Food
  readonly chain: Chain
  readonly today: Day
  readonly onClose: () => void
  /** How the window searches: the server's, unless the catalogue gives another. */
  readonly search?: Search
}) {
  const [q, setQ] = useState(food.name)
  const [found, setFound] = useState<Found>({ at: "idle" })
  const [chosen, setChosen] = useState<ChainItem | null>(null)
  const [size, setSize] = useState(NO_SIZE)
  const run = async (): Promise<void> => {
    setFound({ at: "searching" })
    setChosen(null)
    const got = await search(chain, q)
    setFound(got.ok ? { at: "found", items: got.value } : { at: "failed", why: PROBLEM[got.error] })
  }
  const choose = (item: ChainItem): void => {
    setChosen(item)
    setSize(guessSize(food, item) ?? NO_SIZE)
  }
  const ready = chosen !== null && size > 0
  return (
    <Modal
      open
      onClose={onClose}
      title={`${food.name} en ${CHAIN_NAME[chain]}`}
      description="Elegí el producto que comprás. Su precio se actualiza solo cada día."
      foot={
        <ModalClose>
          <Button
            disabled={!ready}
            onClick={() => {
              if (chosen !== null) act((p) => linkProduct(p, id, chain, chosen, size, today))
            }}
          >
            Listo
          </Button>
        </ModalClose>
      }
    >
      <Stack gap="md">
        <Row gap="sm">
          <SearchField
            value={q}
            onValue={setQ}
            label={`Buscar en ${CHAIN_NAME[chain]}`}
            onEnter={() => void run()}
          />
          <Button variant="outline" onClick={() => void run()}>
            Buscar
          </Button>
        </Row>
        <Results found={found} chosen={chosen} onChoose={choose} />
        {chosen !== null && (
          <FormLine label={chosen.unit === "kg" ? "Un kg son" : "Uno trae"}>
            <NumberField
              label={`Cuánto ${food.unit} trae uno de ${chosen.name}`}
              value={size}
              min={0}
              decimals
              className="w-24"
              onValue={setSize}
            />
            {food.unit}
          </FormLine>
        )}
      </Stack>
    </Modal>
  )
}

function Results({
  found,
  chosen,
  onChoose,
}: {
  readonly found: Found
  readonly chosen: ChainItem | null
  readonly onChoose: (item: ChainItem) => void
}) {
  if (found.at === "idle") return null
  if (found.at === "searching") return <Text tone="muted">Buscando…</Text>
  if (found.at === "failed") return <Text tone="muted">{found.why}</Text>
  if (found.items.length === 0)
    return <Text tone="muted">No encontró nada. Probá otras palabras.</Text>
  return (
    <ul className="relative max-h-72 overflow-y-auto">
      {found.items.map((item) => (
        <li key={item.id}>
          <PlainButton
            className={cn(EDIT_ROW, "w-full text-left", item.id === chosen?.id && ACCENTED)}
            aria-pressed={item.id === chosen?.id}
            onClick={() => onChoose(item)}
          >
            <span className="flex-1">{item.name}</span>
            <span className="tabular-nums">
              {money(item.price)} {item.unit === "kg" ? "el kg" : "c/u"}
            </span>
            {item.promo !== undefined && (
              <Text tone="muted" small>
                {item.promo}
              </Text>
            )}
          </PlainButton>
        </li>
      ))}
    </ul>
  )
}
