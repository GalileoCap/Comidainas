---
id: A44
from: [O2]
source: session
status: decided 2026-12-17
kind: behaviour
implemented_by: [src/core/lasting.ts, src/core/shopping.ts, src/core/decode-stock.ts, src/components/pantry/lasting-list.tsx, src/components/shopping-list.tsx, src/components/settings/kitchen.tsx]
proven_by: [src/core/lasting.test.ts]
supersedes: []
---

# A44 Stock que dura

Tanda 5c de [`plan-stock.md`](../plan-stock.md), con la idea del owner del 2026-12-17: hay cosas que se estiman, como el aceite o el provenzal, que suelen durar 3 meses. A las 12 semanas aparecen en la lista y el owner se fija si hace falta comprarlas, y en cualquier momento puede marcar que se quedó sin.

Un ingrediente, especia incluida, puede durar un tiempo en lugar de contarse: en Configuración, "En la despensa" dice "Dura un tiempo" con los días que dura una compra, 90 de entrada. Lo que dura no se compra por cocción ni entra en el stock contado (`A43`).

Se termina a los días que dura desde la última vez que se tildó. Desde una semana antes, la lista lo pide como "fijate" en la última ida antes de que se termine. "Todavía hay" lo saca hasta una semana después, y vuelve a pedirlo. "Me quedé sin", en la Despensa, lo pone como "falta" en la primera ida de la semana. Lo que el owner dijo vale hasta que se tilda una compra ese día o después. Como en el stock contado, la lista lee los tildes de antes de hoy, así tildar la ida de hoy no la cambia. La Despensa lee también los de hoy.

La lista mira lo que dura tan adelante como lo que se come entre comidas, dos semanas.

## Context

La lista sólo compraba lo que piden las cocciones. Lo que dura meses se terminaba sin aviso, o se compraba con cada receta que lo usaba.

## Options

- Contarlo como lo demás: el aceite se usa en cantidades que nadie anota, y el stock contado se equivocaría siempre.
- Una fecha de vencimiento que el owner carga a mano en cada compra: un paso más por compra.
- Durar desde el último tilde, con lo que el owner dice cuando la lista pregunta. Es la elegida: es la idea del owner, y tildar ya es parte de comprar.

## Consequences

El plan guarda `lasting`, lo último que el owner dijo de cada ingrediente que dura. Un archivo de antes no trae nada. Para que los dos "dura" no se confundan, los días que un alimento se conserva fresco se llaman "Se conserva" en Configuración y en el editor.
