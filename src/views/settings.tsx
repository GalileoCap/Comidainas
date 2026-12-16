// Configuración: el tema, las personas de cada comida por día, los días sin compras, las metas de
// variedad, la dieta, los utensilios, los ingredientes, y el plan como archivo.
import { Chip } from "@/components/controls"
import { Page, Row, Section } from "@/components/layout"
import { EraseAll, FileActs } from "@/components/settings/data"
import { GoalList } from "@/components/settings/goals"
import { DinersTable, IngredientList, UtensilList, WEEK } from "@/components/settings/kitchen"
import type { Day } from "@/core/days"
import { plural, WEEKDAY_SHORT } from "@/core/format"
import type { Plan } from "@/core/model"
import { setVegetarian, toggleNoShop } from "@/core/settings"
import { act } from "@/effects/store"
import { setTheme, type Theme, useTheme } from "@/effects/theme"

const THEMES: readonly (readonly [Theme, string])[] = [
  ["light", "Día"],
  ["dark", "Noche"],
  ["system", "Como el sistema"],
]

export function SettingsView({ plan, today }: { readonly plan: Plan; readonly today: Day }) {
  const theme = useTheme()
  return (
    <Page header={{ title: "Configuración" }}>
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
        title="Personas por comida"
        explain="Las de cada día de la semana, salvo que cambies una comida en Hoy o en la Semana."
      >
        <DinersTable plan={plan} />
      </Section>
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
      <Section
        title="Dieta"
        explain="Para la nutrición de la semana. Siendo vegetariano, las metas piden más legumbres y frutos secos, no muestran carne ni pescado, y Completar no propone recetas con carne o pescado."
      >
        <Row gap="sm">
          <Chip on={!plan.vegetarian} onClick={() => act((p) => setVegetarian(p, false))}>
            Como de todo
          </Chip>
          <Chip on={plan.vegetarian === true} onClick={() => act((p) => setVegetarian(p, true))}>
            Vegetariano
          </Chip>
        </Row>
      </Section>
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
    </Page>
  )
}
