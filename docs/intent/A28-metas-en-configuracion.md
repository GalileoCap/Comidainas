---
id: A28
from: [O6]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/components/settings/goals.tsx, src/core/goals.ts, src/views/settings.tsx]
proven_by: [src/core/goals.test.ts]
supersedes: []
---

# A28 Las metas de variedad se cargan en Configuración, y cuentan lo que se cocina y lo que se pide

Configuración tiene una sección Metas de variedad: una fila por meta, sobre una categoría o una receta, con "al menos", "como mucho" o "entre" y las veces por semana. Se agrega una eligiendo de una lista con las categorías del recetario y las recetas, arranca en al menos una vez, y se saca con la cruz. Una meta cuenta cada cocción de la semana y cada comida que pide un plato de esa categoría o receta.

## Context

El recomendador ya usaba las metas, pero no había dónde cargarlas. El owner las dio como ejemplo de `O6`: "al menos una tarta, y al menos una vez rapiditas".

## Options

- Cargarlas desde la Semana, tocando la fila de metas: queda lejos de donde se ve todo lo que se configura una vez.
- Una sección en Configuración: elegida, junto a las personas por comida y los días sin compras.

## Consequences

Una meta sobre una categoría que ya no tiene recetas sigue en la lista y en la Semana. La píldora de una meta por receta muestra el nombre de la receta, que antes mostraba su id. Un pedido suma a las metas (`A25`), pero Completar no propone pedidos: pedir es una decisión del owner, y proponerlo iría contra `G4` y `G2`.
