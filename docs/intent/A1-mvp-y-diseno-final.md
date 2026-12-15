---
id: A1
from: [O4, O1, O2, O3]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A1 Dos carriles: MVP primero, diseño final como destino

El diseño funcional tiene un carril MVP (calendario, recetario, compras y prep con lo mínimo) y un carril final (stock, sync, unidades, sugerencias). El modelo de datos del MVP es el del final con campos de menos, para que nada del MVP se tire.

## Context

El owner pidió las dos cosas (O4).

## Consequences

Cada pieza del final se diseña antes de construirse, aunque el MVP ya funcione. Se deshace si el uso real del MVP muestra que el modelo no sirve.
