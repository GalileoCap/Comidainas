// The app: the first visit until this device has a plan, then the navigation, the screen the route
// names, the notice, and the cooking mode over all.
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
import { useSyncStatus } from "./effects/sync"
import { holesAhead, TodayView } from "./views/today"

// Hoy, the screen opened most, comes in the first load. The rest come when first opened (C1, liviana).
const WeekView = lazy(() => import("./views/week").then((m) => ({ default: m.WeekView })))
const RecipesView = lazy(() => import("./views/recipes").then((m) => ({ default: m.RecipesView })))
const RecipeEditor = lazy(() =>
  import("./views/recipe-editor").then((m) => ({ default: m.RecipeEditor })),
)
const SettingsView = lazy(() =>
  import("./views/settings").then((m) => ({ default: m.SettingsView })),
)
const PantryView = lazy(() => import("./views/pantry").then((m) => ({ default: m.PantryView })))
const CookingView = lazy(() => import("./views/cooking").then((m) => ({ default: m.CookingView })))
// Only the first visit draws it.
const WelcomeView = lazy(() => import("./views/welcome").then((m) => ({ default: m.WelcomeView })))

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
  const sync = useSyncStatus()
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
  if (store.status === "loading" || !sync.ready) return null
  // No plan lives on a device without one on the server (A45).
  if (sync.token === null || sync.joining)
    return (
      <>
        <Suspense>
          <WelcomeView />
        </Suspense>
        <NoticeBar notice={store.notice} />
      </>
    )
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
    case "pantry":
      return <PantryView plan={plan} today={today} />
    case "settings":
      return <SettingsView plan={plan} today={today} tab={route.tab} />
    // Only a build reaches here: in development the catalogue drew instead of the app.
    case "catalogue":
      return <TodayView plan={plan} day={today} today={today} onCook={onCook} />
  }
}
