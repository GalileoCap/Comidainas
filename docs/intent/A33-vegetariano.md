---
id: A33
from: [O5]
source: owner
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/document.ts, src/core/settings.ts, src/core/nutrition.ts, src/core/recommend.ts, src/views/settings.tsx, src/components/week/nutrition.tsx]
proven_by: [src/core/nutrition.test.ts, src/core/document.test.ts]
supersedes: []
---

# A33 El owner elige si es vegetariano, y las metas y Completar lo siguen

En palabras del owner: "Quiero poder elegir si soy vegetariano o no, y ver cómo cambian las recomendaciones (si es que cambian)".

Configuración tiene una sección Dieta: "Como de todo" o "Vegetariano", que es ovolactovegetariano. Siendo vegetariano cambian cuatro cosas:

- Legumbres piden al menos 6 comidas por semana, el doble.
- Frutos secos o semillas piden al menos 3 puñados.
- Pescado, carne roja y carne procesada no se muestran.
- La sección avisa que la B12 llega sólo del huevo, los lácteos o un suplemento, y que la app no la mide.

Completar no propone recetas con un ingrediente de carne, pollo, pescado o fiambre. El resto de las metas no cambia. Los números y las fuentes están en `docs/research/nutricion.md`, sección 6.

## Context

La investigación de la fase 4 midió para un adulto que come de todo. La novia del owner es vegetariana, y cómo medir a dos personas queda para después (`docs/plan-nutricion.md`).

## Options

- Una dieta por persona: espera el modelo de dos personas.
- Una marca en el plan, para el owner: elegida, porque hoy el plan mide un solo plato.
- Vegano además de vegetariano: el owner no lo pidió, y cambia más (B12 sin fuente, calcio, proteína).

## Consequences

Un archivo exportado antes se lee igual, como "Como de todo". Cuando haya dos personas, la marca pasa a ser de cada una.
