---
id: A33
from: [O5, O11]
source: owner
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/decode-people.ts, src/core/settings.ts, src/core/people.ts, src/core/nutrition.ts, src/core/share.ts, src/components/settings/people.tsx, src/components/week/nutrition.tsx]
proven_by: [src/core/nutrition.test.ts, src/core/people.test.ts, src/core/document.test.ts]
supersedes: []
---

# A33 Cada persona puede no comer carne ni pescado, y sus metas, el reparto y Completar lo siguen

En palabras del owner: "Quiero poder elegir si soy vegetariano o no, y ver cómo cambian las recomendaciones (si es que cambian)".

En Configuración, cada una de las dos personas (`A34`) tiene la marca "Sin carne ni pescado", que es ovolactovegetariano. Para quien la tiene cambian cuatro cosas en su semana:

- Legumbres piden al menos 6 comidas por semana, el doble.
- Frutos secos o semillas piden al menos 3 puñados.
- Pescado, carne roja y carne procesada no se muestran.
- La sección avisa que la B12 llega sólo del huevo, los lácteos o un suplemento, y que la app no la mide.

El reparto no sirve una receta con carne, pollo, pescado o fiambre en una comida que come esa persona, y Completar no la propone para esa comida. El resto de las metas no cambia. Los números y las fuentes están en `docs/research/nutricion.md`, sección 6.

## Context

La investigación de la fase 4 midió para un adulto que come de todo. La novia del owner es vegetariana.

## Options

- Una marca en el plan, para el owner: fue la primera versión, del 2026-12-15, cuando el plan medía un solo plato.
- Una marca por persona: elegida con las dos personas (`A34`).
- Vegano además de vegetariano: el owner no lo pidió, y cambia más (B12 sin fuente, calcio, proteína).

## Consequences

Un archivo exportado antes se lee igual, sin la marca para nadie. Como la marca es "sin carne ni pescado", el texto no cambia según quién sea.
