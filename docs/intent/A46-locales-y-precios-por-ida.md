---
id: A46
from: [O8]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, src/core/prices.ts, src/core/decode-prices.ts, src/components/settings/stores.tsx, src/components/settings/price-fields.tsx, src/components/shopping-list.tsx, src/core/trip-stores.ts, src/views/week.tsx]
proven_by: [src/core/prices.test.ts, src/core/trip-stores.test.ts]
supersedes: []
---

# A46 Locales con precios, e idas de día y local

Tandas 6a y 6b de [`plan-precios.md`](../plan-precios.md). El owner eligió el 2026-12-17 cadenas de supermercados y locales de barrio, en CABA, y que el precio a mano se ponga al tildar la compra. La sesión decidió el resto: un precio por local y por unidad del ingrediente, el último, y una ida que es un día y un local. La lista elige día y local de cada cosa por búsqueda exhaustiva. Una ida más se acepta sólo si ahorra más que un monto de Configuración, y lo que no tiene precio va al local principal.

## Context

`A6` (compras con el mínimo de idas) elige los días con un algoritmo goloso que es óptimo para un solo local. Con varios locales y precios distintos deja de serlo.

## Options

- Un precio por ingrediente, sin locales: no deja elegir dónde comprar.
- Un historial de precios por local: más datos, y para decidir sólo sirve el último.
- Cargar el precio en la ficha del ingrediente: es un paso aparte. Al tildar, lo que se pagó está a mano.

## Consequences

El plan guarda locales y precios, que viajan con el sync. La lista se vuelve más cara de calcular. Se deshace si el ahorro frente al local principal es chico o si cargar precios cuesta más de lo que ahorra.
