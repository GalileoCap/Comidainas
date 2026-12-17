---
id: A42
from: [O2]
source: session
status: decided 2026-12-17
kind: behaviour
implemented_by: [src/core/units.ts, src/core/unit-edits.ts, src/components/settings/unit-fields.tsx, src/components/editor/ingredients.tsx]
proven_by: [src/core/units.test.ts, src/core/document.test.ts]
supersedes: []
---

# A42 Unidades por ingrediente

Tanda 5a de [`plan-stock.md`](../plan-stock.md), pedida por el owner el 2026-12-17 al arrancar la fase 5 por unidades y stock.

Cada ingrediente cuenta en su unidad, y la lista y el stock usan esa. Puede tener otras unidades, cada una con lo que pesa: un atado de acelga son 500 g. Toda conversión pasa por los gramos. Entre g, kg, ml y l convierte sola, y la unidad propia que no es un peso tiene sus gramos, que antes estaban en la nutrición. Una receta escribe la cantidad en cualquier unidad que convierta, y se muestra como se escribió. Un ingrediente puede decir en qué unidad se vende, y la lista compra unidades enteras de esa.

Una unidad sin gramos no entra en una receta: el texto pegado lo avisa, el editor pide los gramos en la fila, y guardar se niega hasta tenerlos. Cambiar la unidad propia pasa a la nueva lo que las recetas y los snacks escribían en la vieja, y se niega cuando las dos no convierten y algo la usa. Sacar los gramos de una unidad en uso se niega con las recetas que la usan.

## Context

El editor de texto ignoraba la unidad escrita: con la acelga por atado, "200 g acelga" se guardaba como 200 atados, sin aviso. La lista no podía redondear a lo que se vende, y la fase 5 necesita contar el stock en una sola unidad.

## Options

- Una unidad por ingrediente, con las recetas convertidas al leerlas: la receta deja de decir lo que el owner escribió.
- Conversiones por par de unidades: con tres unidades hay tres factores que pueden no coincidir.
- Cada unidad con lo que pesa, y la receta con su unidad. Es la elegida: un factor por unidad, y los gramos de la unidad propia ya los cargaba la nutrición.

## Consequences

Los gramos de una unidad pasan de la nutrición al ingrediente. Un archivo viejo los trae en la nutrición y se leen igual. La conversión a la unidad propia la hace `ownAmount`, y la lista, la nutrición y los snacks leen las recetas a través de ella.
