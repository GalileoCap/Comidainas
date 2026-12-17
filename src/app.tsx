// The app: the navigation, the screen the route names, the notice, and the cooking mode over all.
import { lazy, Suspense, useState } from "react"
import { Problem } from "./components/card"
import { Main, Shell } from "./components/layout"
import { Nav } from "./components/nav"
import { NoticeBar } from "./components/notice"
import type { Day } from "./core/days"
import { weekStart } from "./core/days"
import type { Plan } from "./core/model"
import type { Route } from "./core/route"
import { useToday } from "./effects/clock"
import { useKeys } from "./effects/keys"
import { useRoute } from "./effects/location"
import type { LoadProblem } from "./effects/storage"
import { redo, undo, useStore } from "./effects/store"
import { holesAhead, TodayView } from "./views/today"

// Hoy, the screen opened most, comes in the first load; the rest come when first opened (C1, liviana).
const WeekView = lazy(() => import("./views/week").then((m) => ({ default: m.WeekView })))
const RecipesView = lazy(() => import("./views/recipes").then((m) => ({ default: m.RecipesView })))
const RecipeEditor = lazy(() =>
  import("./views/recipe-editor").then((m) => ({ default: m.RecipeEditor })),
)
const SettingsView = lazy(() =>
  import("./views/settings").then((m) => ({ default: m.SettingsView })),
)
const SnacksMock = lazy(() =>
  import("./maqueta/entre-comidas").then((m) => ({ default: m.SnacksMock })),
)
const CookingView = lazy(() => import("./views/cooking").then((m) => ({ default: m.CookingView })))

// The catalogue exists only in development: a build drops it, and scripts/check proves it (A23).
const CatalogueView = import.meta.env.DEV
  ? lazy(() => import("./catalogue/catalogue").then((m) => ({ default: m.CatalogueView })))
  : null

const loadText = (p: LoadProblem): string =>
  p.kind === "unavailable"
    ? "Este navegador no deja guardar: los cambios se pierden al cerrar. Exportá para no perderlos."
    : "Lo guardado no se pudo leer: quedó aparte y arrancás con un plan vacío. Si tenés un archivo exportado, importalo en Configuración."

export function App() {
  const store = useStore()
  const route = useRoute()
  const today = useToday()
  const [cooking, setCooking] = useState<Day | null>(null)
  useKeys((k) => {
    if (!k.mod || k.key.toLowerCase() !== "z") return
    k.prevent()
    if (k.shift) redo()
    else undo()
  })
  if (route.screen === "catalogue" && CatalogueView)
    return (
      <Suspense>
        <CatalogueView slug={route.entry} />
      </Suspense>
    )
  if (store.status === "loading") return null
  const plan = store.plan
  return (
    <Shell>
      <Nav
        route={route}
        holes={holesAhead(plan, today)}
        canUndo={store.past.length > 0}
        canRedo={store.future.length > 0}
      />
      <Main>
        {store.loadProblem && <Problem>{loadText(store.loadProblem)}</Problem>}
        {store.unsaved && (
          <Problem>
            No se pudo guardar: los cambios viven sólo en esta pestaña. Exportá en Configuración
            para no perderlos.
          </Problem>
        )}
        <Suspense>
          <Screen route={route} plan={plan} today={today} onCook={setCooking} />
        </Suspense>
      </Main>
      <NoticeBar notice={store.notice} />
      {cooking !== null && (
        <Suspense>
          <CookingView plan={plan} day={cooking} today={today} onClose={() => setCooking(null)} />
        </Suspense>
      )}
    </Shell>
  )
}

function Screen({
  route,
  plan,
  today,
  onCook,
}: {
  readonly route: Route
  readonly plan: Plan
  readonly today: Day
  readonly onCook: (day: Day) => void
}) {
  switch (route.screen) {
    case "today":
      return <TodayView plan={plan} day={route.day ?? today} today={today} onCook={onCook} />
    case "week":
      return (
        <WeekView
          plan={plan}
          today={today}
          start={weekStart(route.start ?? today)}
          onCook={onCook}
        />
      )
    case "recipes":
      return <RecipesView plan={plan} recipe={route.recipe} />
    case "recipe-edit":
      return <RecipeEditor key={String(route.recipe)} plan={plan} recipe={route.recipe} />
    case "settings":
      return <SettingsView plan={plan} today={today} tab={route.tab} />
    case "mock":
      return <SnacksMock plan={plan} today={today} />
    // Only a build reaches here: in development the catalogue drew instead of the app.
    case "catalogue":
      return <TodayView plan={plan} day={today} today={today} onCook={onCook} />
  }
}
