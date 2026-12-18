---
id: A50
from: [O8]
source: session
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, server/src/chains.rs, server/src/chain_calls.rs, server/src/prices.rs, src/core/chain-prices.ts, src/effects/chain-prices.ts, src/components/settings/product-search.tsx]
proven_by: [server/tests/chains.rs, src/core/chain-prices.test.ts]
supersedes: []
---

# A50 Precios de las cadenas por el servidor del sync, producto por producto

Tanda 6d de [`plan-precios.md`](../plan-precios.md). El servidor del sync (`A45`) busca productos en la tienda online de cada cadena y baja cada día el precio de los productos que algún plan unió a un ingrediente. Las llamadas piden el token del plan. El owner une cada ingrediente con su producto una vez por cadena, desde la ficha.

## Context

`A7` deja que el scraper tenga servidor. La fuente oficial, SEPA, pesa 330 MB por día, y las tiendas VTEX y Coto responden sin credenciales ([`research/precios.md`](../research/precios.md)).

## Options

- SEPA en un job de GitHub Actions que publique un JSON: precio por sucursal, pero sin una búsqueda en línea para unir productos, que la app no puede hacer directo por CORS.
- Unir por EAN: sirve para los secos de marca, no para la verdura ni la carne.

## Consequences

El servidor hace llamadas a terceros. Los términos de uso de las cadenas no se encontraron, y una cadena puede bloquear el VPS. En ese caso se pasa a SEPA.
