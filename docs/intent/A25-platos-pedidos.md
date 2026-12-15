---
id: A25
from: [O1]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/edits.ts, src/core/document.ts, src/core/recipes.ts, src/components/meal-options.tsx, src/components/editor/fields.tsx]
proven_by: [src/core/document.test.ts]
supersedes: []
---

# A25 Un plato que se pide es una receta de tipo Pedido, y una comida lo pide

El recetario tiene un tercer tipo de receta, Pedido, con nombre, categoría y cuánto gusta, sin ingredientes, pasos, rendimiento ni duración. El menú de una comida lista los pedidos debajo de lo que hay en la heladera, y elegir uno deja la comida en casa, con sus personas, pidiendo ese plato. No necesita platos de ninguna cocción, no entra en las compras ni en la cocina, y "No pedimos" la devuelve a comer en casa.

## Context

El owner pidió el 2026-12-15 poder marcar "el jueves a la noche pedimos tequeños" eligiendo de platos guardados, como una receta.

## Options

- Comer afuera con una nota: ya existe, pero no se elige de una lista, no se distingue de salir a comer y no guarda cuánto gusta.
- Una cocción de un pedido: el reparto lo mandaría a cualquier comida del día, y habría que esconderlo de compras y de la cocina. Se descartó.
- Un tipo de receta y una comida que lo pide: elegida. La comida dice qué se come y cuántos, y el recetario guarda los pedidos con los demás.

## Consequences

Las metas por categoría cuentan cocciones, así que un pedido todavía no suma a la variedad (`O6`). El recomendador no propone pedidos. Pasar una receta con cocciones a Pedido deja esas cocciones como estaban.
