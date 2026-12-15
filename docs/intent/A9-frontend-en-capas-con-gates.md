---
id: A9
from: [O4]
source: session
status: validated 2026-12-14
kind: check
implemented_by: [docs/research/frontend-lane2.md]
proven_by: [unproven]
supersedes: []
---

# A9 El frontend sigue CODE.md con gates desde el primer commit de código

`src/core` puro, `src/effects` con cada export marcado `@effects`, `src/components`, `src/looks` y `src/views` por pantalla. Fallas como `Result` con la lista de errores tipada, sin `throw`. Unidades como tipos con marca (`Day`, `RecipeId`, `Plates`). Ruteo por hash. Los gates (biome, `tsc` estricto, oxlint, reglas ast-grep con sus casos plantados, `session-codeintel layers` y `looks`, presupuesto de tamaño del bundle) entran con el scaffold, no después.

## Context

El owner pidió aplicar CODE.md también al frontend, y analizar lane2 para estandarizar. El análisis (`docs/research/frontend-lane2.md`) encontró que lane2 aplica CODE.md sólo en Python, y que su frontend sigue reglas propias anteriores. De lane2 se copian el tsconfig estricto, biome y oxlint, los gates con caso plantado y los controles nativos sólo en componentes.

## Consequences

El scaffold cuesta más que un `npm create vite`. `session-codeintel quality` todavía no lee TypeScript, así que el gate de cuerpos duplicados falta hasta que el kit lo tenga. Se deshace si los gates frenan iteraciones que el owner quiere rápidas.
