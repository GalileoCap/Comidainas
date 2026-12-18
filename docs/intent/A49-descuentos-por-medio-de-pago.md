---
id: A49
from: [O8]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-precios.md, src/core/discounts.ts, src/core/decode-discounts.ts, src/core/trip-stores.ts, src/core/trips.ts, src/components/settings/discounts.tsx, src/components/shopping-list.tsx]
proven_by: [src/core/trips.test.ts, src/core/discounts.test.ts]
supersedes: []
---

# A49 Descuentos por medio de pago, cargados a mano

Tanda 6c de [`plan-precios.md`](../plan-precios.md). El owner eligió el 2026-12-17 que cuenten sólo los descuentos de los medios de pago que marca en Configuración, por nombre. La sesión decidió que se carguen a mano: local o cadena, días de la semana, medio de pago, porcentaje, tope, vigencia y, si hace falta, un grupo de alimentos.

## Context

Los descuentos de los supermercados dependen casi siempre del banco o la billetera y del día. Sus páginas son imágenes o se arman en el navegador, y no hay un agregado que se pueda leer solo ([`research/precios.md`](../research/precios.md)).

## Options

- Todos los descuentos, sin medio de pago: la app elegiría días con descuentos que el owner no puede usar.
- Sólo las promos de góndola: deja afuera el ahorro más grande, el de los días.
- Leerlos de las páginas de las cadenas: no hay texto que leer.

## Consequences

El owner carga cada mes los descuentos que cambian. Uno vencido se muestra hasta que se borra.
