---
id: A34
from: [O11, O1]
source: owner
status: decided 2026-12-16
kind: behaviour
implemented_by: [src/core/model.ts, src/core/people.ts, src/core/decode-people.ts, src/core/document.ts, src/core/batches.ts, src/core/edits.ts, src/core/settings.ts, src/core/share.ts, src/core/nutrition.ts, src/core/recommend.ts, src/components/eaters.tsx, src/components/meal-options.tsx, src/components/settings/people.tsx, src/components/week/nutrition.tsx, src/views/settings.tsx]
proven_by: [src/core/people.test.ts, src/core/document.test.ts]
supersedes: []
---

# A34 El plan es para dos personas, y cada comida dice quién la come y cómo

Este es el caso del owner, para el que se arma la app: el owner y su novia. Ella es vegetariana y almuerza en el trabajo, y a veces no almuerza. El diseño está en `docs/plan-nutricion.md`, tanda 4d.

- Las personas: son dos, fijas, cada una con su nombre y si come carne o pescado (`A33`).
- Cómo come cada una: en cada comida es "En casa", "Vianda", "Afuera" o "No come".
  - La comida suma invitados, que cuentan platos y nada de nutrición.
  - Lo habitual de cada día de la semana se carga en Configuración, en lugar de las personas por comida.
- Los platos: una comida necesita uno por persona en casa o con vianda, más uno por invitado.
- El reparto:
  - En una comida que come alguien sin carne no sirve una tanda con carne.
  - En una comida con vianda sólo sirve una tanda cocinada un día antes, porque la vianda se lleva a la mañana.
  - Completar sólo propone lo que el reparto puede servir, así que tampoco propone carne para esas comidas.
- La nutrición de cada persona:
  - Suma un plato por cada comida que come en casa o lleva de vianda, el mismo plato que los demás.
  - Una comida que no come cuenta vacía. Una comida afuera o pedida no se sabe, así que no cuenta.
  - La Semana elige de quién mostrarla. Completar suma las metas de los dos.

## Context

Antes cada comida guardaba cuántos comían. Con el 1 del almuerzo no se sabía quién era, y la nutrición se medía para un solo plato.

## Options

Decisiones del owner del 2026-12-16:

- La vianda: a veces sí y a veces no. Se elige en cada comida.
- Las comidas de los dos: son todas vegetarianas. Se descartó tener otro plato para ella, o la misma receta sin carne.
- No almorzar: se distingue de comer afuera.
- Los invitados: a veces hay.

## Consequences

- Archivos anteriores: un archivo exportado antes se lee con las personas por defecto, "Vos" y "Ella".
  - Una comida de 1 es la del owner solo, una de 2 es la de los dos, y cada persona más es un invitado.
  - Cero es que los dos comen afuera.
- La vianda: el reparto la respeta, pero una tanda elegida a mano no se controla.
- Las porciones: son todas iguales. Si ella come menos, sus números salen más altos.
- La comparación: las dos semanas lado a lado llegan con el rediseño de la sección.
