// Configuración, in tabs: the two people, who has each meal and what each eats between them; the days with no shopping and the
// variety goals; the utensils and the ingredients; the theme and the plan as a file.
import { Chip } from "@/components/controls"
import { Page, Row, Section } from "@/components/layout"
import { EraseAll, FileActs } from "@/components/settings/data"
import { GoalList } from "@/components/settings/goals"
import { IngredientList, UtensilList, WEEK } from "@/components/settings/kitchen"
import { PeopleList, UsualEaters, UsualSnacks } from "@/components/settings/people"
import type { Day } from "@/core/days"
import { plural, WEEKDAY_SHORT } from "@/core/format"
import type { Plan } from "@/core/model"
import { SETTINGS_TABS, type SettingsTab } from "@/core/route"
import { toggleNoShop } from "@/core/settings"
import { go } from "@/effects/location"
import { act } from "@/effects/store"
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

/** The tab opened when the hash names none: the one changed most. */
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
      {open === "plan" && <PlanTab plan={plan} />}
      {open === "kitchen" && <KitchenTab plan={plan} />}
      {open === "app" && <AppTab plan={plan} today={today} />}
    </Page>
  )
}

function PeopleTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  return (
    <>
      <Section
        title="Personas"
        explain="Los dos para los que es el plan. Para quien no come carne ni pescado, las metas de la semana piden más legumbres y frutos secos, y el reparto y Completar no le dan recetas con carne o pescado. Con el peso, la semana le pide 0,8 g de proteína por kg por día."
      >
        <PeopleList plan={plan} />
      </Section>
      <Section
        title="Quién come cada comida"
        explain="Lo de cada día de la semana, de hoy en adelante, salvo que cambies una comida en Hoy o en la Semana. La vianda es un plato de casa que se come en el trabajo, así que sale de algo cocinado un día antes. Los invitados cuentan platos y nada de nutrición."
      >
        <UsualEaters plan={plan} today={today} />
      </Section>
      <Section
        title="Entre comidas"
        explain="Lo que cada uno suele comer fuera del almuerzo y la cena, de hoy en adelante: fruta, frutos secos, un yogur o una receta de snack. Cuenta en la nutrición todos los días y entra en las compras. Hoy lo cambia para un día."
      >
        <UsualSnacks plan={plan} today={today} />
      </Section>
    </>
  )
}

function PlanTab({ plan }: { readonly plan: Plan }) {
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
      <Section
        title="Metas de variedad"
        explain="Cuántas veces por semana querés comer una categoría o una receta, contando lo que se cocina y lo que se pide. Completar las busca cumplir, y la Semana muestra cómo vas."
      >
        <GoalList plan={plan} />
      </Section>
    </>
  )
}

function KitchenTab({ plan }: { readonly plan: Plan }) {
  return (
    <>
      <Section
        title="Utensilios"
        explain="Los que hay en la cocina, uno de cada uno. Ordenan los pasos: dos pasos con la misma olla no van a la vez."
      >
        <UtensilList plan={plan} />
      </Section>
      <Section
        title="Ingredientes"
        explain="Una especia no tiene cantidad ni vencimiento, y no entra en las compras. Lo que se compra dura los días que dice desde que se compra."
      >
        <IngredientList plan={plan} />
      </Section>
    </>
  )
}

function AppTab({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const theme = useTheme()
  return (
    <>
      <Section title="Tema">
        <Row gap="sm">
          {THEMES.map(([t, text]) => (
            <Chip key={t} on={theme === t} onClick={() => setTheme(t)}>
              {text}
            </Chip>
          ))}
        </Row>
      </Section>
      <Section
        title="Archivo"
        explain={`Todo se guarda en este navegador: hay ${plural(plan.recipes.length, "receta", "recetas")}, ${plural(Object.keys(plan.ingredients).length, "ingrediente", "ingredientes")} y ${plural(plan.cookings.length, "cocción", "cocciones")}. Exportá un archivo para tener una copia o pasarlo a otro dispositivo, e importalo ahí: reemplaza lo que haya, y se puede deshacer.`}
      >
        <FileActs plan={plan} today={today} />
      </Section>
      <Section
        title="Empezar de cero"
        explain="Borra las recetas, los ingredientes, las cocciones y las compras. El tema queda."
      >
        <EraseAll />
      </Section>
    </>
  )
}
