---
id: A51
from: [O8]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, src/core/product-match.ts, src/effects/chain-prices.ts, server/src/prices.rs, server/src/chain_calls.rs]
proven_by: [src/core/product-match.test.ts, server/tests/chains.rs]
supersedes: []
---

# A51 Productos de las cadenas unidos solos

Tanda 6e de [`plan-precios.md`](../plan-precios.md). El owner pidió el 2026-12-17 que la app una cada alimento con su producto en cada cadena, sin que él lo busque, y que el producto elegido quede. La sesión decidió cómo se elige: por las palabras del nombre, sin lo elaborado que el alimento no dice, y entre los que nombran antes al alimento, el más barato por su unidad.

## Context

`A50` dejaba la unión a mano, una vez por alimento y cadena. Con decenas de alimentos y tres cadenas son cientos de búsquedas que el owner no va a hacer.

## Options

- Volver a elegir el más barato cada día: la marca cambiaría sola. El owner prefirió que quede.
- Unir por EAN: no sirve para la verdura ni la carne, que no tienen un código común.

## Consequences

Algunas uniones van a estar mal, y el owner las corrige desde la ficha. Un producto desunido queda marcado para no volver a unirse solo.
