// Where the owner shops, as Configuración edits it (A46): each store with its name, its chain,
// whether it is the main one, which gets what has no price anywhere, and for Carrefour its kind
// of store (A52). Also what one more store on a trip has to save.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CHAIN_NAME, FORMAT_NAME } from "@/core/format"
import { CHAINS, type Chain, type Plan, STORE_FORMATS, type StoreId } from "@/core/model"
import {
  addStore,
  DEFAULT_FORMAT,
  mainStore,
  makeMain,
  type NameError,
  removeStore,
  renameStore,
  setChain,
  setExtraTrip,
  setFormat,
  storesInOrder,
} from "@/core/prices"
import type { Result } from "@/core/result"
import { act, notify } from "@/effects/store"
import {
  Chip,
  CommitField,
  LinkButton,
  NumberField,
  type Option,
  SelectField,
  TextField,
} from "../controls"
import { Explain, Form, FormLine } from "../layout"
import { ADD_ROW, EDIT_ROW, LIST_COLUMN } from "../shared-looks"

/** What the chain select says of a store of no chain. */
const NO_CHAIN = ""

const CHAIN_OPTIONS: readonly Option[] = [
  [NO_CHAIN, "Sin cadena"],
  ...CHAINS.map((c): Option => [c, CHAIN_NAME[c]]),
]

const FORMAT_OPTIONS: readonly Option[] = STORE_FORMATS.map((f): Option => [f, FORMAT_NAME[f]])

function chainOf(v: string): Chain | null {
  const found = CHAINS.find((c) => c === v)
  return found === undefined ? null : found
}

const remove = (id: StoreId, name: string): void =>
  act((p) => removeStore(p, id), `${name} salió, con sus precios`)

function apply(r: Result<Plan, NameError>, name: string): void {
  if (r.ok) act(() => r.value)
  else notify(r.error === "blank" ? "El nombre no puede quedar vacío" : `Ya hay un ${name.trim()}`)
}

export function StoreList({ plan }: { readonly plan: Plan }) {
  const [name, setName] = useState("")
  const main = mainStore(plan)
  const stores = storesInOrder(plan)
  const add = (): void => {
    const r = addStore(plan, name)
    apply(r, name)
    if (r.ok) setName("")
  }
  return (
    <div className={LIST_COLUMN}>
      {stores.length === 0 && (
        <Explain>
          Con locales, la lista dice cuánto sale cada ida con los precios que cargues.
        </Explain>
      )}
      {stores.length > 0 && (
        <div>
          {stores.map(([id, s]) => (
            <div key={id} className={EDIT_ROW}>
              <CommitField
                value={s.name}
                className="w-44"
                onCommit={(n) => apply(renameStore(plan, id, n), n)}
                aria-label={`Nombre de ${s.name}`}
              />
              <SelectField
                label={`Cadena de ${s.name}`}
                value={s.chain ?? NO_CHAIN}
                options={CHAIN_OPTIONS}
                onValue={(v) => act((p) => setChain(p, id, chainOf(v)))}
              />
              {s.chain === "carrefour" && (
                <SelectField
                  label={`Tipo de local de ${s.name}`}
                  value={s.format ?? DEFAULT_FORMAT}
                  options={FORMAT_OPTIONS}
                  onValue={(v) => {
                    const f = STORE_FORMATS.find((x) => x === v)
                    if (f !== undefined) act((p) => setFormat(p, id, f))
                  }}
                />
              )}
              <Chip on={id === main} onClick={() => act((p) => makeMain(p, id))}>
                Principal
              </Chip>
              <LinkButton quiet onClick={() => remove(id, s.name)}>
                Sacar
              </LinkButton>
            </div>
          ))}
        </div>
      )}
      <form
        className={ADD_ROW}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <TextField
          value={name}
          onValue={setName}
          placeholder="Un local, como Verdulería"
          aria-label="Nuevo local"
        />
        <Button type="submit" variant="outline">
          Agregar
        </Button>
      </form>
      {stores.length > 1 && (
        <Form>
          <FormLine label="Otro local en la misma ida">
            ahorra al menos $
            <NumberField
              label="Lo que tiene que ahorrar otro local en la misma ida"
              value={plan.extraTrip}
              min={0}
              className="w-24"
              onValue={(n) => act((p) => setExtraTrip(p, n))}
            />
          </FormLine>
        </Form>
      )}
    </div>
  )
}
