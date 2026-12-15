import { useStore } from "./effects/store"

export function App() {
  const store = useStore()
  if (store.status === "loading") return null
  return <h1>Comidainas</h1>
}
