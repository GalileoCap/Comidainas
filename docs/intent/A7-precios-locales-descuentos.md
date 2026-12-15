---
id: A7
from: [O8]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A7 Precios, locales y descuentos, con un scraper que puede tener servidor

En palabras del owner: "registrar el precio de las cosas, los locales donde puedo comprar cada cosa, y los descuentos que haya (idealmente scrappeados de forma automática, esto sí puede tener un servidor)".

## Consequences

Es la única pieza que sale de `C1` (sin servidor, offline, liviana), y sólo para el scraper. La app sigue funcionando offline con los últimos precios que bajó. Diseño final, no MVP.
