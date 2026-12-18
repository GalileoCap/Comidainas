// Configuración, in four tabs. Personas: the two people, who has each meal and what each eats
// between them. Plan: the days with no shopping, the stores and the variety goals. Cocina: the
// utensils and the ingredients. General: sync, the theme and the plan as a file.
import { Chip } from "@/components/controls"
import { Page, Row, Section } from "@/components/layout"
import { EraseAll, FileActs } from "@/components/settings/data"
import { DiscountList, PaymentList } from "@/components/settings/discounts"
import { GoalList } from "@/components/settings/goals"
import { IngredientList, UtensilList } from "@/components/settings/kitchen"
import { PeopleList, UsualEaters, UsualSnacks } from "@/components/settings/people"
import { StoreList } from "@/components/settings/stores"
import { JoinAnother, PlanActs, rotateAndTell, SyncState } from "@/components/settings/sync"
import { type Day, WEEK } from "@/core/days"
import { WEEKDAY_SHORT } from "@/core/format"
import type { Plan } from "@/core/model"
import { SETTINGS_TABS, type SettingsTab } from "@/core/route"
import { toggleNoShop } from "@/core/settings"
import { go } from "@/effects/location"
import { act } from "@/effects/store"
import { leavePlan, syncNow, useSyncStatus } from "@/effects/sync"
import { setTheme, type Theme, useTheme } from "@/effects/theme"

const THEMES: readonly (readonly [Theme, string])[] = [
  ["light", "Día"],
  ["dark", "Noche"],
  ["system", "Como el sistema"],
]

const TAB_NAME: Readonly<Record<SettingsTab, string>> = {
  people: "Personas",
  plan: "Plan",
  kitchen: "Cocina",
  app: "General",
}

/** The tab opened when the hash names none. Personas changes most often. */
const FIRST_TAB: SettingsTab = "people"

export function SettingsView({
  plan,
  today,
  tab,
}: {
  readonly plan: Plan
  readonly today: Day
  readonly tab: SettingsTab | null
}) {
  const open = tab === null ? FIRST_TAB : tab
  return (
    <Page header={{ title: "Configuración" }}>
      <Row gap="sm">
        {SETTINGS_TABS.map((t) => (
          <Chip key={t} on={t === open} onClick={() => go({ screen: "settings", tab: t })}>
            {TAB_NAME[t]}
          </Chip>
        ))}
      </Row>
      {open === "people" && <PeopleTab plan={plan} today={today} />}
      {open === "plan" && <PlanTab plan={plan} today={today} />}
      {open === "kitchen" && <KitchenTab plan={plan} today={today} />}
      {open === "app" && <AppTab plan={plan} today={today} />}
    </Page>
  )
}

function PeopleTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <>
      <Section title="Personas">
        <PeopleList plan={plan} />
      </Section>
      <Section title="Quién come cada comida">
        <UsualEaters plan={plan} today={today} />
      </Section>
      <Section title="Entre comidas">
        <UsualSnacks plan={plan} today={today} />
      </Section>
    </>
  )
}

function PlanTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <>
      <Section title="Días que no voy a comprar">
        <Row gap="sm">
          {WEEK.map((w) => (
            <Chip
              key={w}
              on={plan.noShopWeekdays.includes(w)}
              onClick={() => act((p) => toggleNoShop(p, w))}
            >
              {WEEKDAY_SHORT[w]}
            </Chip>
          ))}
        </Row>
      </Section>
      <Section title="Locales">
        <StoreList plan={plan} />
      </Section>
      <Section title="Medios de pago">
        <PaymentList plan={plan} />
      </Section>
      <Section title="Descuentos">
        <DiscountList plan={plan} today={today} />
      </Section>
      <Section title="Metas de variedad">
        <GoalList plan={plan} />
      </Section>
    </>
  )
}

function KitchenTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <>
      <Section title="Utensilios">
        <UtensilList plan={plan} />
      </Section>
      <Section title="Ingredientes">
        <IngredientList plan={plan} today={today} />
      </Section>
    </>
  )
}

function AppTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const theme = useTheme()
  const sync = useSyncStatus()
  return (
    <>
      <Section title="Sincronización">
        <SyncState status={sync} onSync={() => void syncNow()} />
      </Section>
      {sync.token !== null && (
        <Section title="Sumar otro dispositivo">
          <JoinAnother token={sync.token} />
        </Section>
      )}
      <Section title="Token y plan">
        <PlanActs onRotate={() => void rotateAndTell()} onLeave={() => void leavePlan()} />
      </Section>
      <Section title="Tema">
        <Row gap="sm">
          {THEMES.map(([t, text]) => (
            <Chip key={t} on={theme === t} onClick={() => setTheme(t)}>
              {text}
            </Chip>
          ))}
        </Row>
      </Section>
      <Section title="Archivo">
        <FileActs plan={plan} today={today} />
      </Section>
      <Section
        title="Empezar de cero"
        explain="Borra todo menos el tema, en todos los dispositivos del plan."
      >
        <EraseAll plan={plan} />
      </Section>
    </>
  )
}
