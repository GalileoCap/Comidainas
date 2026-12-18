import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { App } from "./app"
import { startChainPrices } from "./effects/chain-prices"
import { startStore } from "./effects/store"
import { startSync } from "./effects/sync"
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
void startStore().then(startSync).then(startChainPrices)
startWorker()
