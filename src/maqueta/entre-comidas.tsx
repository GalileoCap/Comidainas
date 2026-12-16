// A clickable mock of tanda 4e, what each person eats between meals, for the owner to decide on
// before it is built. It reads the people of the plan and keeps everything else in local state: no
// edit reaches the plan. It is deleted once the owner decides.

import { AppleIcon, CircleHelpIcon, MinusIcon, PlusIcon } from "lucide-react"
import { Fragment, useState } from "react"
import { Card, CardLabel } from "@/components/card"
import { Chip, IconButton, LinkButton, type Option, SelectField } from "@/components/controls"
import { Grid, Page, Row, Section, Stack, Text } from "@/components/layout"
import { WEEK } from "@/components/settings/kitchen"
import { type Day, type Weekday, weekday } from "@/core/days"
import { amount, WEEKDAY_LONG, WEEKDAY_SHORT } from "@/core/format"
import { PEOPLE, type Person, type Plan } from "@/core/model"

type ItemId = "fruta" | "banana" | "mandarina" | "nueces" | "yogur" | "licuado" | "ensalada"

/** What an item brings, per unit, to the goals the mock shows. */
type Item = {
  readonly name: string
  readonly unit: string
  readonly recipe?: string
  readonly fruit?: number
  /** Blended fruit counts one portion a day at most (NHS, 5 A Day). */
  readonly blended?: true
  readonly nuts?: number
  readonly dairy?: number
  /** Portions a batch makes, for a recipe cooked ahead: the list buys whole batches. */
  readonly batch?: number
  /** What the shopping list buys for one unit, or for one batch. */
  readonly buys: readonly (readonly [string, number, string])[]
}

const ITEMS: Readonly<Record<ItemId, Item>> = {
  fruta: { name: "Fruta de estación", unit: "u", fruit: 1, buys: [["Fruta de estación", 1, "u"]] },
  banana: { name: "Banana", unit: "u", fruit: 1, buys: [["Banana", 1, "u"]] },
  mandarina: { name: "Mandarina", unit: "u", fruit: 1, buys: [["Mandarina", 1, "u"]] },
  nueces: { name: "Nueces", unit: "puñado", nuts: 1, buys: [["Nueces", 30, "g"]] },
  yogur: { name: "Yogur", unit: "u", dairy: 1, buys: [["Yogur", 1, "u"]] },
  licuado: {
    name: "Licuado de banana",
    unit: "vaso",
    recipe: "Receta snack que se hace en el momento: entra en Cocinar del día y en compras.",
    fruit: 1,
    blended: true,
    dairy: 1,
    buys: [
      ["Banana", 1, "u"],
      ["Leche", 250, "ml"],
    ],
  },
  ensalada: {
    name: "Ensalada de fruta",
    unit: "porción",
    recipe:
      "Receta snack que se hace en tanda (rinde 4, dura 2 días): cada porción sale de la tanda, como un plato de la heladera.",
    fruit: 2,
    batch: 4,
    buys: [
      ["Manzana", 2, "u"],
      ["Banana", 2, "u"],
      ["Naranja", 2, "u"],
      ["Frutilla", 200, "g"],
    ],
  },
}

const ITEM_IDS = Object.keys(ITEMS) as readonly ItemId[] // the keys of a literal record
const isItem = (v: string): v is ItemId => ITEM_IDS.some((i) => i === v)

/** How many of each item, for one person on one day. */
type Amounts = Partial<Readonly<Record<ItemId, number>>>
type Usual = Readonly<Record<Person, Readonly<Record<Weekday, Amounts>>>>

const NONE = 0
const ADD = ""
/** What a day with no items says. */
const NOTHING = "nada"

const days = (f: (d: Weekday) => Amounts): Readonly<Record<Weekday, Amounts>> => ({
  0: f(0),
  1: f(1),
  2: f(2),
  3: f(3),
  4: f(4),
  5: f(5),
  6: f(6),
})

const WORKDAY = (d: Weekday): boolean => d >= 1 && d <= 5

const START: Usual = {
  owner: days((d) => (WORKDAY(d) ? { fruta: 1, nueces: 1 } : d === 6 ? { licuado: 1 } : {})),
  partner: days((d) => (d === 2 ? { yogur: 1, ensalada: 1 } : { yogur: 1, fruta: 1 })),
}

const amountOf = (a: Amounts, id: ItemId): number => a[id] ?? NONE

const withAmount = (a: Amounts, id: ItemId, n: number): Amounts => {
  const { [id]: _, ...rest } = a
  return n > NONE ? { ...rest, [id]: n } : rest
}

const listed = (a: Amounts): readonly ItemId[] => ITEM_IDS.filter((i) => amountOf(a, i) > NONE)

const summary = (a: Amounts): string =>
  listed(a)
    .map((i) => `${amountOf(a, i)} ${ITEMS[i].name.toLowerCase()}`)
    .join(", ") || NOTHING

/** What a day brings to a goal: blended fruit counts one portion at most. */
function dayValue(a: Amounts, goal: GoalKey): number {
  if (goal !== "fruit")
    return listed(a).reduce((s, i) => s + amountOf(a, i) * (ITEMS[i][goal] ?? NONE), NONE)
  let whole = NONE
  let blended = NONE
  for (const i of listed(a)) {
    const f = amountOf(a, i) * (ITEMS[i].fruit ?? NONE)
    if (ITEMS[i].blended) blended += f
    else whole += f
  }
  return whole + Math.min(1, blended)
}

type GoalKey = "fruit" | "nuts" | "dairy"

const GOALS: readonly (readonly [GoalKey, string, (vegetarian: boolean) => number])[] = [
  ["fruit", "Fruta", () => 14],
  ["nuts", "Frutos secos o semillas", (v) => (v ? 3 : 1)],
  ["dairy", "Lácteos (nueva)", () => 14],
]

/** The items of one person's day, each with its count, and a list to add another. */
function Amounts({
  amounts,
  label,
  onAmounts,
}: {
  readonly amounts: Amounts
  readonly label: string
  readonly onAmounts: (a: Amounts) => void
}) {
  const options: readonly Option[] = [
    [ADD, "Agregar…"],
    ...ITEM_IDS.filter((i) => amountOf(amounts, i) === NONE).map(
      (i): Option => [i, `${ITEMS[i].name}${ITEMS[i].recipe ? " (receta)" : ""}`],
    ),
  ]
  return (
    <Stack gap="xs">
      {listed(amounts).map((i) => (
        <Row key={i} gap="sm">
          <IconButton
            label={`Uno menos de ${ITEMS[i].name}`}
            icon={MinusIcon}
            onClick={() => onAmounts(withAmount(amounts, i, amountOf(amounts, i) - 1))}
          />
          <Text strong>{amountOf(amounts, i)}</Text>
          <IconButton
            label={`Uno más de ${ITEMS[i].name}`}
            icon={PlusIcon}
            onClick={() => onAmounts(withAmount(amounts, i, amountOf(amounts, i) + 1))}
          />
          <Text>
            {ITEMS[i].name} <Text tone="faint">{ITEMS[i].unit}</Text>
          </Text>
          {ITEMS[i].recipe && (
            <span title={ITEMS[i].recipe}>
              <CircleHelpIcon className="size-3.5 text-muted-foreground" />
            </span>
          )}
        </Row>
      ))}
      <SelectField
        label={`Agregar entre comidas de ${label}`}
        value={ADD}
        options={options}
        onValue={(v) => {
          if (isItem(v)) onAmounts(withAmount(amounts, v, 1))
        }}
        className="w-48"
      />
    </Stack>
  )
}

function Bar({ value, goal }: { readonly value: number; readonly goal: number }) {
  const met = value >= goal
  return (
    <Row gap="sm">
      <span className="h-2 w-28 overflow-hidden rounded-full bg-muted">
        <span
          className={met ? "block h-2 w-(--fill) bg-good" : "block h-2 w-(--fill) bg-bad"}
          style={{ "--fill": `${Math.round(Math.min(1, value / goal) * 100)}%` }}
        />
      </span>
      <Text small tone={met ? "good" : "bad"}>
        {met ? "Bien" : "Falta"} · {amount(value)} de {goal}
      </Text>
    </Row>
  )
}

export function SnacksMock({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const [usual, setUsual] = useState<Usual>(START)
  const [todays, setTodays] = useState<Partial<Record<Person, Amounts>>>({})
  const [who, setWho] = useState<Person>("owner")
  const todayWd = weekday(today)
  const name = (p: Person): string => plan.people[p].name
  const on = (p: Person, d: Weekday): Amounts =>
    d === todayWd ? (todays[p] ?? usual[p][d]) : usual[p][d]
  const setDay = (p: Person, d: Weekday, a: Amounts): void =>
    setUsual((u) => ({ ...u, [p]: { ...u[p], [d]: a } }))
  const everyDay = (p: Person, a: Amounts): void => setUsual((u) => ({ ...u, [p]: days(() => a) }))
  const addFruitDaily = (p: Person): void =>
    setUsual((u) => ({
      ...u,
      [p]: days((d) => withAmount(u[p][d], "fruta", amountOf(u[p][d], "fruta") + 1)),
    }))
  const eaten = new Map<ItemId, number>()
  for (const p of PEOPLE)
    for (const d of WEEK)
      for (const i of listed(on(p, d))) eaten.set(i, (eaten.get(i) ?? NONE) + amountOf(on(p, d), i))
  const bought = new Map<string, readonly [number, string]>()
  for (const [i, n] of eaten) {
    const { batch, buys } = ITEMS[i]
    const times = batch === undefined ? n : Math.ceil(n / batch)
    for (const [what, per, unit] of buys)
      bought.set(what, [(bought.get(what)?.[0] ?? NONE) + per * times, unit])
  }
  return (
    <Page
      header={{
        title: "Maqueta: entre comidas",
        subtitle: "La tanda 4e para decidir cómo sigue. Nada de esto se guarda en el plan.",
      }}
    >
      <Section
        title="En Hoy"
        explain="Una tarjeta más, con lo habitual del día ya cargado. Lo que cambies acá vale sólo para hoy."
      >
        <Grid>
          <Card big wide>
            <Stack gap="md">
              <CardLabel icon={AppleIcon}>
                Entre comidas · {WEEKDAY_LONG[todayWd].toLowerCase()}
              </CardLabel>
              <Grid>
                {PEOPLE.map((p) => (
                  <Stack key={p} gap="sm">
                    <Row gap="sm">
                      <Text strong>{name(p)}</Text>
                      {todays[p] && (
                        <LinkButton
                          onClick={() =>
                            setTodays((t) => {
                              const { [p]: _, ...rest } = t
                              return rest
                            })
                          }
                        >
                          Volver a lo habitual
                        </LinkButton>
                      )}
                    </Row>
                    <Amounts
                      amounts={on(p, todayWd)}
                      label={name(p)}
                      onAmounts={(a) => setTodays((t) => ({ ...t, [p]: a }))}
                    />
                  </Stack>
                ))}
              </Grid>
              {PEOPLE.some((p) => amountOf(on(p, todayWd), "licuado") > NONE) && (
                <Text small tone="muted">
                  Cocinar de hoy suma «Licuado de banana», que se hace en el momento.
                </Text>
              )}
              {PEOPLE.some((p) => amountOf(on(p, todayWd), "ensalada") > NONE) && (
                <Text small tone="muted">
                  La ensalada de fruta sale de una tanda: si no hay una en la heladera, la Semana
                  propone cocinarla el día antes, como un plato.
                </Text>
              )}
            </Stack>
          </Card>
        </Grid>
      </Section>

      <Section
        title="En Configuración: lo habitual"
        explain="Lo de cada día de la semana, para cada uno, como «Quién come cada comida». Se carga una vez."
      >
        <Row gap="sm">
          {PEOPLE.map((p) => (
            <Chip key={p} on={who === p} onClick={() => setWho(p)}>
              {name(p)}
            </Chip>
          ))}
        </Row>
        <div className="grid max-w-2xl items-start gap-x-4 gap-y-2 md:grid-cols-[6rem_1fr_auto] md:gap-y-4">
          {WEEK.map((d) => (
            <Fragment key={d}>
              <Text>{WEEKDAY_LONG[d]}</Text>
              <Amounts
                amounts={usual[who][d]}
                label={`${name(who)}, ${WEEKDAY_LONG[d]}`}
                onAmounts={(a) => setDay(who, d, a)}
              />
              <LinkButton onClick={() => everyDay(who, usual[who][d])}>
                Copiar a todos los días
              </LinkButton>
            </Fragment>
          ))}
        </div>
      </Section>

      <Section
        title="En la Semana: nutrición"
        explain="Lo de entre comidas cuenta todos los días, aunque se almuerce afuera, así que estas metas no se achican. Acá se ve sólo lo de entre comidas; en la app se suma a lo de las comidas."
      >
        <div className="grid max-w-2xl grid-cols-[minmax(9rem,1fr)_1fr_1fr] gap-x-4 gap-y-3">
          <span />
          {PEOPLE.map((p) => (
            <Text key={p} strong>
              {name(p)}
            </Text>
          ))}
          {GOALS.map(([key, label, goal]) => (
            <Fragment key={key}>
              <Text>{label}</Text>
              {PEOPLE.map((p) => {
                const value = WEEK.reduce<number>((s, d) => s + dayValue(on(p, d), key), NONE)
                const g = goal(plan.people[p].vegetarian === true)
                return (
                  <Stack key={p} gap="xs">
                    <Bar value={value} goal={g} />
                    {key === "fruit" && value < g && (
                      <LinkButton onClick={() => addFruitDaily(p)}>
                        Sumá 1 fruta por día a lo habitual
                      </LinkButton>
                    )}
                  </Stack>
                )
              })}
            </Fragment>
          ))}
        </div>
        <Text small tone="faint">
          El licuado cuenta como 1 porción de fruta por día como mucho, aunque lleve más: la fruta
          licuada no reemplaza a la entera (NHS, 5 A Day). La ensalada de fruta cuenta entera.
        </Text>
        <Text small tone="faint">
          Lo tuyo esta semana:{" "}
          {WEEK.map((d) => `${WEEKDAY_SHORT[d]} ${summary(on("owner", d))}`).join(" · ")}
        </Text>
      </Section>

      <Section
        title="En Compras"
        explain="Lo de entre comidas de los dos se suma a la lista, en la compra que cubre cada día. Las recetas de snack compran sus ingredientes."
      >
        <Card>
          <Stack gap="xs">
            {[...bought].map(([what, [n, unit]]) => (
              <Row key={what} gap="sm">
                <Text strong>{amount(n)}</Text>
                <Text tone="muted">{unit}</Text>
                <Text>{what}</Text>
              </Row>
            ))}
          </Stack>
        </Card>
      </Section>
    </Page>
  )
}
