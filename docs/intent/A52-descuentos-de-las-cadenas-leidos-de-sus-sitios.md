---
id: A52
from: [O8]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, server/src/discounts.rs, server/src/chain_calls.rs, src/core/discounts.ts, src/core/trip-stores.ts, src/components/settings/discounts.tsx]
proven_by: [server/tests/discounts.rs, src/core/chain-discounts.test.ts]
supersedes: []
---

# A52 Descuentos de las cadenas leídos de sus sitios, con los que no se acumulan

Tanda 6f de [`plan-precios.md`](../plan-precios.md). El owner dijo el 2026-12-17 que va a Día, Carrefour y Coto, que las tres publican los descuentos de bancos y tarjetas con sus condiciones, y que cada descuento dice si se acumula con las promos de góndola. La sesión decidió que el servidor los baje una vez por día y que el owner tilde sus medios de pago de la lista de los que nombran.

## Context

`A49` cargaba los descuentos a mano porque no se había encontrado una fuente legible. Los tres sitios los arman desde datos: Carrefour con una consulta GraphQL, Día con el contenido de su página y Coto con un servicio JSON ([`research/precios.md`](../research/precios.md)). El porcentaje y los días vienen como datos. El tope, la compra mínima, si se acumula y las exclusiones vienen como texto.

## Options

- Seguir a mano: cambian cada mes y el owner no los va a cargar.
- Aplicar todos los descuentos sumados a la promo de góndola: la app prometería ahorros que no existen.

## Consequences

Leer el texto legal puede fallar. Un descuento mal leído se puede apagar desde Configuración. Los descuentos a mano siguen para los locales de barrio.
