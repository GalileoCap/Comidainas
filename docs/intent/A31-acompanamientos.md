---
id: A31
from: [O1, O5]
source: owner
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/document.ts, src/core/batches.ts, src/core/edits.ts, src/core/share.ts, src/core/nutrition.ts, src/core/recommend.ts, src/components/meal-options.tsx, src/components/week/day-row.tsx, src/components/today/cards.tsx, src/components/editor/fields.tsx]
proven_by: [src/core/document.test.ts]
supersedes: []
---

# A31 Una comida tiene platos que la llenan y otros que la acompañan

En palabras del owner: "No tengo forma de agregar que el Viernes también cocino ensalada y lo como junto a los platos de arroz". Y después: "puedo querer comer sólo ensalada".

Una comida en casa tiene dos listas. Los platos que la llenan reparten un plato por persona entre ellos, como antes. Los que acompañan suman una porción por persona y no llenan nada. El rol lo da la comida, no la receta: la misma ensalada puede ser la comida entera un día y acompañar al arroz otro. En el menú de la comida, cada tanda de la heladera está dos veces, para comer y "Para acompañar".

Una receta de comida puede llevar la marca "Suele acompañar". El reparto automático la sirve al lado de los platos de cada comida que todavía no tiene acompañamiento, empezando por la más cercana, y no la usa para llenar comidas. Completar no la propone.

## Context

Antes, cada plato de una comida tomaba sus platos del total de personas. Elegir la ensalada para la cena del viernes le sacaba los platos al arroz.

## Options

- Un cuarto tipo de receta, "acompañamiento", que nunca llena una comida. Es lo primero que se propuso y el owner lo descartó, porque entonces la ensalada no puede ser la comida entera.
- Elegir el rol en cada comida, sin marca en la receta: el reparto automático no sabría qué recetas acompañan.
- Elegir el rol en cada comida, con una marca en la receta para el reparto automático. Es la elegida, y el owner la confirmó el 2026-12-15.

## Consequences

Los acompañamientos se guardan aparte de los platos (`sides`). Por eso faltantes, reparto y mover platos no cambian para los platos que llenan. Un archivo exportado antes se lee igual, sin `sides` ni la marca. Para la nutrición, tu plato es el promedio de lo que llena la comida más una porción de cada acompañamiento. Que Completar proponga una ensalada cuando falta verdura queda para después (`docs/plan-nutricion.md`).
