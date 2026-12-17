---
id: A43
from: [O2]
source: session
status: decided 2026-12-17
kind: behaviour
implemented_by: [src/core/stock.ts, src/core/stock-edits.ts, src/core/uses.ts, src/core/shopping.ts, src/components/pantry/pantry-list.tsx, src/views/pantry.tsx]
proven_by: [src/core/stock.test.ts, src/core/document.test.ts]
supersedes: []
---

# A43 Stock contado

Tanda 5b de [`plan-stock.md`](../plan-stock.md), con la idea del owner del 2026-12-17: hay cosas que se cuentan exactas, como compro 10 cebollas, tres recetas usan una cada una, quedan 7.

Tildar un ítem de la lista guarda lo que compró, en la unidad del ingrediente, y destildarlo lo saca. El stock de un ingrediente es la última vez que el owner lo contó, más lo tildado después, menos lo que usan las cocciones decididas y lo que se come entre comidas, cada día. Una cocción lo usa el día del primer paso que lo usa. Cada compra es un lote que dura los días del ingrediente desde el día de la ida, y lo contado dura lo mismo desde el día en que se contó. Se usa primero el lote que vence antes, y lo que vence se descuenta. Lo que se usa sin lote alcanza para dejar el stock en cero, nunca debajo.

La lista parte del stock al final de ayer, así tildar la ida de hoy no la cambia. Si el owner contó hoy, a lo contado se le suma lo que hoy se usa y se le resta lo que hoy se tildó, porque lo contado es lo que queda al final del día. Cada uso toma primero lo que va a haber sin vencer ese día, y sólo lo que falta se compra. Lo que sobra de redondear a la unidad de compra pasa a las idas siguientes mientras no venza. Cada ítem dice cuánto ya hay.

La pantalla Despensa, en la navegación, muestra lo que queda al final de hoy de cada ingrediente contado, en lotes con hasta cuándo dura cada uno. El owner escribe cuánto hay, y eso queda como lo contado hoy. Un ingrediente que todavía no se cuenta se suma desde un selector.

## Context

La lista compraba todo lo que pedía cada cocción, aunque ya estuviera en la heladera, y lo que sobraba de redondear a un paquete se volvía a comprar en la ida siguiente. `O2` pide saber qué comprar sin armar la lista a mano.

## Options

- Una marca de "cociné" para restar lo usado: es un paso más por día, y el calendario ya dice qué se cocina.
- Restar la cantidad que calcula la lista para cada ítem tildado antes: no se guardó, y cambia con el plan.
- Guardar lo tildado y lo contado, y calcular el resto desde el calendario. Es la elegida: el owner sólo tilda y, cuando no coincide, corrige.

## Consequences

El plan guarda `purchases`, lo que compró cada ítem tildado, y `stock`, lo último contado de cada ingrediente. Un archivo de antes no trae ninguno, y lo tildado antes de esta tanda no cuenta. Cambiar la unidad propia de un ingrediente pasa su stock a la nueva, y se niega con "Despensa" cuando las dos no convierten. Sacar un ingrediente saca su stock.
