// The ways the owner pays and the discounts that count for them, as Configuración edits them (A49,
// A52). The ways to pay are toggles: those the chains' discounts name, the chains' cards and the
// owner's own. The chains' discounts of the ways ticked show with a switch, and the owner loads
// the rest by hand. A loaded one past its last day shows crossed out until it is removed.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { type Day, parseDay, WEEK } from "@/core/days"
import {
  addPayment,
  expired,
  ownedChainDiscounts,
  paymentChoices,
  paymentNamed,
  removeDiscount,
  saveDiscount,
  switchDiscount,
  tickPayment,
} from "@/core/discounts"
import {
  CAP_NAME,
  CHAIN_NAME,
  chainDiscountLine,
  DISCOUNT_GROUP_NAME,
  discountLine,
  WEEKDAY_SHORT,
} from "@/core/format"
import {
  CAP_PERIODS,
  type CapPeriod,
  CHAINS,
  DISCOUNT_GROUPS,
  type Discount,
  type DiscountGroup,
  type DiscountId,
  discountId,
  type Plan,
  paymentId,
  storeId,
} from "@/core/model"
import { storesInOrder } from "@/core/prices"
import { act, notify } from "@/effects/store"
import { Chip, LinkButton, NumberField, type Option, SelectField, TextField } from "../controls"
import { Explain, Form, FormLine, Row, Stack, Text } from "../layout"
import { Modal, ModalClose } from "../modal"
import { ADD_ROW, EDIT_ROW, LIST_COLUMN } from "../shared-looks"

/** A way to pay ticked or not. Unticking one warns when its loaded discounts go with it. */
function tick(plan: Plan, name: string, on: boolean): void {
  const id = paymentNamed(plan, name)
  const loaded = id !== undefined && Object.values(plan.discounts).some((d) => d.payment === id)
  act(
    (p) => tickPayment(p, name, on),
    on || !loaded ? undefined : `${name} salió, con sus descuentos`,
  )
}

export function PaymentList({ plan }: { readonly plan: Plan }) {
  const [name, setName] = useState("")
  const choices = paymentChoices(plan)
  const add = (): void => {
    const r = addPayment(plan, name)
    if (r.ok) {
      act(() => r.value)
      setName("")
    } else
      notify(r.error === "blank" ? "El nombre no puede quedar vacío" : `Ya está ${name.trim()}`)
  }
  return (
    <div className={LIST_COLUMN}>
      <Explain>
        Marcá los bancos, billeteras y tarjetas con que pagás. Cuentan sólo los descuentos de esos.
      </Explain>
      {choices.length > 0 && (
        <Row gap="xs">
          {choices.map((n) => {
            const on = paymentNamed(plan, n) !== undefined
            return (
              <Chip key={n} on={on} onClick={() => tick(plan, n, !on)}>
                {n}
              </Chip>
            )
          })}
        </Row>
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
          placeholder="Otro, como un banco"
          aria-label="Nuevo medio de pago"
        />
        <Button type="submit" variant="outline">
          Agregar
        </Button>
      </form>
    </div>
  )
}

/** The chains' discounts of the ways the owner pays, each with its switch. */
function ChainDiscounts({ plan }: { readonly plan: Plan }) {
  const owned = ownedChainDiscounts(plan)
  if (owned.length === 0) return null
  return (
    <div>
      {owned.map(({ id, discount, payment }) => {
        const on = !(id in plan.discountsOff)
        return (
          <div key={id} className={EDIT_ROW}>
            <Stack gap="xs">
              <Text tone={on ? "plain" : "faint"}>{chainDiscountLine(discount, payment)}</Text>
              {discount.note !== undefined && (
                <Text tone="muted" small>
                  {discount.note}
                </Text>
              )}
            </Stack>
            <Chip on={on} onClick={() => act((p) => switchDiscount(p, id, !on))}>
              {on ? "Cuenta" : "Apagado"}
            </Chip>
          </div>
        )
      })}
    </div>
  )
}

/** The discount being edited: its id, or null for a new one. */
type Editing = { readonly id: DiscountId | null; readonly discount: Discount }

export function DiscountList({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const first = Object.keys(plan.payments)[0]
  const store = storesInOrder(plan)[0]
  if (first === undefined || store === undefined)
    return <Explain>Con locales y medios de pago, acá van sus descuentos.</Explain>
  const fresh: Discount = {
    where: { store: store[0] },
    weekdays: [],
    payment: paymentId(first),
    percent: 20,
  }
  const discounts = Object.entries(plan.discounts).toSorted(([a], [b]) => a.localeCompare(b))
  return (
    <div className={LIST_COLUMN}>
      <ChainDiscounts plan={plan} />
      {discounts.length > 0 && (
        <div>
          {discounts.map(([k, d]) => (
            <div key={k} className={EDIT_ROW}>
              <Text tone={expired(d, today) ? "faint" : "plain"}>
                {expired(d, today) ? <s>{discountLine(plan, d)}</s> : discountLine(plan, d)}
              </Text>
              <LinkButton quiet onClick={() => setEditing({ id: discountId(k), discount: d })}>
                Cambiar
              </LinkButton>
              <LinkButton quiet onClick={() => act((p) => removeDiscount(p, discountId(k)))}>
                Sacar
              </LinkButton>
            </div>
          ))}
        </div>
      )}
      <div>
        <Button variant="outline" onClick={() => setEditing({ id: null, discount: fresh })}>
          Agregar un descuento
        </Button>
      </div>
      {editing !== null && (
        <DiscountModal plan={plan} editing={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}

/** The where select's value of a store, and of a chain. */
const STORE_AT = "s:"
const CHAIN_AT = "c:"

const whereValue = (w: Discount["where"]): string =>
  "store" in w ? `${STORE_AT}${w.store}` : `${CHAIN_AT}${w.chain}`

function whereOf(v: string): Discount["where"] | null {
  if (v.startsWith(STORE_AT)) return { store: storeId(v.slice(STORE_AT.length)) }
  const chain = CHAINS.find((c) => `${CHAIN_AT}${c}` === v)
  return chain === undefined ? null : { chain }
}

/** What the group select says of a discount for every food. */
const ANY_FOOD = ""
const GROUPS = Object.keys(DISCOUNT_GROUPS) as readonly DiscountGroup[]
const GROUP_OPTIONS: readonly Option[] = [
  [ANY_FOOD, "Todo"],
  ...GROUPS.map((g): Option => [g, `Sólo ${DISCOUNT_GROUP_NAME[g]}`]),
]
const CAP_OPTIONS: readonly Option[] = CAP_PERIODS.map((c): Option => [c, CAP_NAME[c]])

/** A cap of no pesos is no cap. */
const NO_CAP = 0
const CAP_PER: CapPeriod = "month"

function DiscountModal({
  plan,
  editing,
  onClose,
}: {
  readonly plan: Plan
  readonly editing: Editing
  readonly onClose: () => void
}) {
  const [d, setD] = useState(editing.discount)
  const set = (patch: Partial<Discount>): void => setD((x) => ({ ...x, ...patch }))
  const chains = CHAINS.filter((c) => Object.values(plan.stores).some((s) => s.chain === c))
  const places: readonly Option[] = [
    ...storesInOrder(plan).map(([id, s]): Option => [`${STORE_AT}${id}`, s.name]),
    ...chains.map((c): Option => [`${CHAIN_AT}${c}`, `Todo ${CHAIN_NAME[c]}`]),
  ]
  const payments = Object.entries(plan.payments).map(([k, p]): Option => [k, p.name])
  const capPesos = d.cap === undefined ? NO_CAP : d.cap.pesos
  const capPer = d.cap === undefined ? CAP_PER : d.cap.per
  const setCap = (pesos: number, per: CapPeriod): void => {
    const { cap: _gone, ...rest } = d
    setD(pesos > NO_CAP ? { ...rest, cap: { pesos, per } } : rest)
  }
  const setUntil = (v: string): void => {
    const { until: _gone, ...rest } = d
    const day = parseDay(v)
    setD(day.ok ? { ...rest, until: day.value } : rest)
  }
  const setOnly = (v: string): void => {
    const { only: _gone, ...rest } = d
    const g = GROUPS.find((x) => x === v)
    setD(g === undefined ? rest : { ...rest, only: g })
  }
  const toggleDay = (w: (typeof WEEK)[number]): void =>
    set({
      weekdays: d.weekdays.includes(w) ? d.weekdays.filter((x) => x !== w) : [...d.weekdays, w],
    })
  const save = (): void => {
    if (d.weekdays.length === 0) notify("El descuento necesita al menos un día")
    else act((p) => saveDiscount(p, editing.id, d))
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={editing.id === null ? "Nuevo descuento" : "Descuento"}
      foot={
        <ModalClose>
          <Button onClick={save}>Listo</Button>
        </ModalClose>
      }
    >
      <Form>
        <FormLine label="Dónde">
          <SelectField
            label="Dónde vale el descuento"
            value={whereValue(d.where)}
            options={places}
            onValue={(v) => {
              const w = whereOf(v)
              if (w !== null) set({ where: w })
            }}
          />
        </FormLine>
        <FormLine label="Días">
          <Row gap="xs">
            {WEEK.map((w) => (
              <Chip key={w} on={d.weekdays.includes(w)} onClick={() => toggleDay(w)}>
                {WEEKDAY_SHORT[w]}
              </Chip>
            ))}
          </Row>
        </FormLine>
        <FormLine label="Pagando con">
          <SelectField
            label="Con qué se paga"
            value={d.payment}
            options={payments}
            onValue={(v) => set({ payment: paymentId(v) })}
          />
        </FormLine>
        <FormLine label="Descuento">
          <NumberField
            label="Porcentaje de descuento"
            value={d.percent}
            min={1}
            onValue={(n) => set({ percent: Math.min(n, FULL) })}
          />
          %
          <SelectField
            label="Para qué vale"
            value={d.only === undefined ? ANY_FOOD : d.only}
            options={GROUP_OPTIONS}
            onValue={setOnly}
          />
        </FormLine>
        <FormLine label="Tope">
          $
          <NumberField
            label="Tope de reintegro, 0 sin tope"
            value={capPesos}
            min={0}
            className="w-24"
            onValue={(n) => setCap(n, capPer)}
          />
          <SelectField
            label="Cada cuánto vuelve el tope"
            value={capPer}
            options={CAP_OPTIONS}
            onValue={(v) => {
              const per = CAP_PERIODS.find((c) => c === v)
              if (per !== undefined) setCap(capPesos, per)
            }}
          />
        </FormLine>
        <FormLine label="Hasta">
          <TextField
            type="date"
            value={d.until === undefined ? NO_UNTIL : d.until}
            onValue={setUntil}
            aria-label="Último día del descuento"
            className="w-40"
          />
        </FormLine>
      </Form>
    </Modal>
  )
}

/** A discount takes at most all of the price. */
const FULL = 100

/** What the date field says of a discount with no last day. */
const NO_UNTIL = ""
