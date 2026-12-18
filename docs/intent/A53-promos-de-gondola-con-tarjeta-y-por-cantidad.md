---
id: A53
from: [O8]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, server/src/deals.rs, server/src/chains.rs, src/core/shelf.ts, src/core/trip-stores.ts, src/components/shopping-list.tsx]
proven_by: [server/tests/chains.rs, src/core/chain-promos.test.ts]
supersedes: []
---

# A53 Promos de góndola con tarjeta de la cadena y por cantidad

Tanda 6g de [`plan-precios.md`](../plan-precios.md). El owner dijo el 2026-12-17 que tiene las tarjetas de Carrefour, Día y Coto, que casi siempre toma las promos como "2do al 70%", y que la lista proponga llevar de más para tomarlas cuando lo de más no se echa a perder. La sesión decidió leer cada promo en unidades y descuento del conjunto, y contar las que piden una tarjeta sólo si el owner la tildó.

## Context

`A50` mostraba las promos con condiciones como texto y no las aplicaba. En Carrefour el precio de la tienda ya trae el descuento de Mi Carrefour, que pide la tarjeta.

## Options

- Aplicar una promo por cantidad sólo cuando la lista ya pide la cantidad: pierde las que el owner dice que casi siempre toma.
- Llevar de más siempre: compraría lo que se echa a perder.

## Consequences

La lista puede pedir más de lo que el plan usa esa semana, y lo de más va al stock.
