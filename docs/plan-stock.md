# Plan de la fase 5: unidades y stock

Del 2026-12-17. La fase 5 de [`design.md`](design.md) trae stock, sync, unidades y freezer. El owner eligió arrancar por unidades y stock, y dejó el sync para más adelante. Las dos piezas sirven a `O2` (sé qué comprar y cuándo, sin armar la lista a mano): la lista no pide lo que ya hay, y al cocinar no falta nada. La fase va en tandas, y cada una termina en commits con los gates en verde.

## La idea del owner

El owner la dio el 2026-12-17. Hay dos clases de cosas:

| Clase | Cómo se sabe cuánto hay | Ejemplo |
| --- | --- | --- |
| Contadas | Exacto: lo comprado menos lo que usaron las cocciones y lo que se comió entre comidas. | Compro 10 cebollas, tres recetas usan una cada una, quedan 7. |
| Que duran | Estimado: dura un tiempo desde que se compra. Un poco antes de que se termine aparece en la lista, y el owner se fija si hace falta. | El aceite o el provenzal duran 3 meses: a las 12 semanas aparecen en la lista. |

En cualquier momento el owner puede corregir cuánto hay de una cosa contada, o marcar que se quedó sin una que dura.

## 5a: unidades

Hoy cada ingrediente tiene una sola unidad, y una receta escribe la cantidad en esa unidad. El editor de texto no la mira: si la acelga va por atado, "200 g acelga" se lee como 200 atados, sin aviso.

1. Cada ingrediente tiene su unidad, en la que se cuentan el stock y la lista. Además puede tener otras, cada una con cuántas de la suya es: un atado de acelga son 500 g. Entre g y kg, y entre ml y l, convierte solo. Entre un peso y una unidad que no lo es usa los gramos por unidad que ya carga la nutrición.
2. Una cantidad de una receta puede ir en cualquiera de esas unidades. La receta la muestra como se escribió, y las compras, la nutrición y el stock la pasan a la del ingrediente.
3. Un ingrediente puede decir en qué unidad se compra: el arroz en paquetes de 1 kg, la acelga por atado. La lista redondea para arriba a unidades enteras de esa, y muestra cuánto es.
4. El editor de texto usa la unidad que se escribió. Una que el ingrediente no conoce se avisa en la lectura, y la receta no se guarda hasta cargar cuántas de la suya es.

La tanda quedó hecha el 2026-12-17 (`A42`). Toda unidad convierte por lo que pesa, y los gramos de la unidad propia pasaron de la nutrición al ingrediente. Lo que falta se pide en la fila de la receta.

## 5b: stock contado

1. Al tildar un ítem de la lista se guarda la cantidad comprada, en la unidad del ingrediente. Lo que se tildó antes de esta tanda no cuenta para el stock.
2. El stock de un ingrediente contado es su última corrección, más lo comprado después, menos lo que usaron las cocciones y lo que se comió entre comidas desde ese día. Lo usado se resta el día de la cocción o del snack. Lo que se compró vence a los días que dura el ingrediente: se gasta primero lo más viejo, y lo que vence se descuenta.
3. La lista resta el stock. Cada cocción y cada día entre comidas toma primero lo que va a haber ese día sin vencer, y sólo lo que falta va a la lista. Lo que sobra de redondear a la unidad de compra queda para las idas siguientes, mientras no venza.
4. Una pantalla Despensa lista lo que hay, cuánto y hasta cuándo dura, y deja corregir la cantidad. La lista de compras dice, en cada ítem, si ya hay algo.

La tanda quedó hecha el 2026-12-17 (`A43`). Una cocción usa cada ingrediente el día del primer paso que lo usa, como ya lo compraba la lista.

## 5c: stock que dura

1. Un ingrediente, especias incluidas, puede durar un tiempo en lugar de contarse: días, semanas o meses.
2. Un ingrediente que dura no se compra por cocción. Aparece en la lista una semana antes de terminarse, desde la última vez que se tildó, como "fijate". Si el owner marca que se quedó sin, pasa a la lista de la próxima ida como algo que hace falta.
3. En la lista, "Todavía hay" lo saca por una semana. Tildarlo lo da por comprado ese día.
4. Despensa muestra cuándo se termina cada uno, con "Me quedé sin".

La tanda quedó hecha el 2026-12-17 (`A44`). "Me quedé sin" lo pone en la primera ida de la semana, y "Todavía hay" lo vuelve a pedir una semana después.

## Fuera de esta fase por ahora

- Sync: el owner lo dejó para más adelante. Las opciones están en [`implementacion.md`](implementacion.md), sección Después.
- Freezer.
- Que la app aprenda cuánto dura algo de lo que tardó en comprarse otra vez.

## Decisiones de la sesión

Cada una puede cambiar cuando el owner las mire.

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Cuándo se resta lo usado | El día de la cocción o del snack, sin marca de "cociné". La corrección de un día es lo que queda al final de ese día. | El calendario ya dice qué se cocinó. Una marca más es un paso más por día (`flujos.md`). |
| Lo tildado antes de la tanda | No suma al stock. | No se guardó cuánto se compró, y la cantidad calculada cambia con el plan. |
| El vencimiento de una corrección | Lo corregido vence a los días que dura el ingrediente desde la corrección. | No se sabe cuándo se compró. Si sobreestima, el owner corrige de vuelta. |
| Cuándo aparece algo que dura | Una semana antes de terminarse. | Es el ejemplo del owner: 3 meses, a las 12 semanas. Con idas semanales cae en la última antes de que se termine. |
| "Todavía hay" | Lo saca por una semana. | La próxima ida suele estar a una semana. |
| Dónde se ve el stock | Una pantalla Despensa en la navegación. | Se mira en la cocina, a menudo, y Configuración es para lo que cambia rara vez. |
