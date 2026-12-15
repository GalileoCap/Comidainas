import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { App } from "./app"
import { startStore } from "./effects/store"
import { startTheme } from "./effects/theme"
import { startWorker } from "./effects/worker"

const root = document.getElementById("root")
if (!root) throw new Error("index.html has no #root")
startTheme()
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
void startStore()
startWorker()
