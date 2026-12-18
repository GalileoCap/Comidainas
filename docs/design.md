# Diseño funcional de Comidainas

Borrador del 2026-12-14, tercera vuelta. Los goals son `G1` (menos tiempo y decisiones), `G2` (comer sano), `G3` (disfrutar lo que como) y `G4` (gastar menos). Las decisiones de forma son `A1` (dos carriles), `A2` (SPA estática) y `A3` (datos locales). Los mocks están en [`mocks/index.html`](../mocks/index.html).

## Conceptos

| Concepto | Qué es | Ejemplo |
| --- | --- | --- |
| Receta | Tipo (comida, snack o pedido), categoría, ingredientes con cantidad, pasos, platos que rinde, días que dura en la heladera, cuánto me gusta. | Tarta de zapallo: comida, Tartas, 6 platos, dura 3 días, me gusta mucho. |
| Tipo de receta | Comida (va a almuerzos y cenas) o snack (desayuno, merienda, postre: se cocina pero no va a las comidas). `A13` (comida o snack). Un pedido se compra hecho: no se cocina, y una comida lo pide (`A25`, platos pedidos). | Torta de naranja: snack. Tequeños: pedido. |
| Categoría | Clase de equivalencia de recetas (`A5`, recetas con categorías). | Tartas: de espinaca, de choclo, de zapallo. |
| Paso | Texto, minutos, activo o pasivo, de qué pasos depende, utensilios, hasta cuántos días antes se puede hacer y si puede ser el mismo día (`A11`, pasos con duración, `A12`, utensilios, y `A19`, ventana para adelantar). La receta muestra el tiempo total y el activo, la suma de los pasos que no corren solos. | Hervir huevos: 10 min, pasivo, olla chica, hasta 7 días antes. |
| Ingrediente | Algo que se compra, con unidad y días que dura fresco desde la compra, o una especia, sin cantidad ni vencimiento y fuera de las compras (`A20`, especias). Luego, datos nutricionales y precios. | Acelga: atado, dura 4 días. Pimentón: especia. |
| Utensilio | Algo de la cocina que se usa y se lava. Hay uno de cada uno (`A24`). | Olla grande, tabla. |
| Cocción | Hacer una receta un día, con un multiplicador. Produce una tanda. | Lunes, tarta ×1. |
| Tanda | Los platos que dejó una cocción, con su vencimiento. | 6 platos de tarta, comibles lunes a miércoles. |
| Comida | Un almuerzo o una cena: en casa con N personas, en casa pidiendo un plato (`A25`), o afuera (`A8`, comidas afuera). Arranca en casa con las personas de siempre. | Lunes cena, en casa, 2 personas. |
| Asignación | Cuántos platos de qué tanda se comen en una comida. | Lunes cena: 2 de tarta. |
| Día sin cocinar | Un día en que el owner prefiere no cocinar (`A14`). | Jueves: tengo actividades. |
| Meta semanal | Un mínimo o un máximo por semana sobre una categoría, una receta o una métrica nutricional, con su fuente. | Tartas ≥ 1 (owner). Legumbres ≥ 3 comidas (guía). |
| Ida a comprar | Un día en que el owner va a comprar, calculado (`A6`, mínimo de idas). | Lunes 14 y sábado 19. |

```mermaid
erDiagram
    CATEGORIA ||--o{ RECETA : agrupa
    RECETA ||--o{ INGREDIENTE_DE_RECETA : lleva
    INGREDIENTE ||--o{ INGREDIENTE_DE_RECETA : es
    RECETA ||--o{ PASO : tiene
    PASO }o--o{ PASO : "depende de"
    PASO }o--o{ UTENSILIO : usa
    RECETA ||--o{ COCCION : "se cocina en"
    COCCION ||--|| TANDA : produce
    TANDA ||--o{ ASIGNACION : "se reparte en"
    COMIDA ||--o{ ASIGNACION : recibe
    META_SEMANAL }o--o| CATEGORIA : cuenta
    META_SEMANAL }o--o| RECETA : cuenta
```

El ejemplo del pedido: el lunes hay una cocción de tarta que produce 6 platos, comibles de lunes a miércoles (el día de la cocción es el día 1). El almuerzo del lunes (1 persona) recibe 1 plato y la cena (2 personas) 2. Quedan 3. Martes y miércoles se come otra cosa. El jueves la tanda está vencida y sus 3 platos se marcan como perdidos.

## Cálculos

Todos son funciones puras del documento de datos y la fecha de hoy (`A2`, núcleo puro).

| Cálculo | Regla |
| --- | --- |
| Platos de una tanda en un día | Los producidos menos los asignados hasta ese día. Comible desde el día de la cocción hasta `cocción + días que dura − 1`. |
| Avisos del calendario | Una comida en casa con menos platos que personas, un plato de una tanda vencida, una tanda que vence con platos sin asignar, una meta sin cumplir, una cocción en un día sin cocinar. |
| Repartir platos | Recorre las comidas en orden y sirve la tanda que vence primero, y entre dos que vencen el mismo día, la más chica (`A15`, repartir sin desperdicio). Así se come la mayor cantidad de platos posible. Los snacks no se reparten. Una comida elegida a mano conserva lo que tiene, y si queda vacía vuelve al reparto. Los platos que el owner saca de una comida quedan sin asignar y no van a otra, hasta que pide el reparto automático de esa cocción (`A26`). |
| Idas a comprar | Ver abajo. Incluye los snacks. |
| Prep | Un paso adelantable va al último día de su ventana, antes de la cocción, en que ya se cocina otra cosa. Sin ninguno, va lo más tarde que deja la ventana (`A19`). |
| Orden de cocina | Ver abajo. |
| Metas | Cuenta las cocciones y los pedidos de la semana por categoría y receta, y compara con cada meta (`A28`). |
| Recomendador | Ver abajo. |

### Idas a comprar (`A6`, mínimo de idas)

Un ingrediente que dura `s` días, para una cocción del día `c`, se puede comprar entre `c − s + 1` y `c` (el día de compra cubre la cocción de ese mismo día). Cada ingrediente de cada cocción es una ventana. Elegir las idas es cubrir todas las ventanas con la menor cantidad de días:

1. Ordenar las ventanas por su último día.
2. Tomar la primera ventana sin cubrir y elegir el último día dentro de ella en que el owner puede ir.
3. Ese día cubre todas las ventanas que lo contienen. Repetir.

Es el algoritmo goloso de cobertura de intervalos, óptimo para un local. Cada ingrediente se compra en la última ida que lo cubre, para que esté lo más fresco posible. El owner marca los días que no puede ir, y una ventana sin día posible se avisa.

### Orden de cocina (`A11`, pasos con duración, y `A12`, utensilios)

Cada día junta los pasos de todas sus cocciones, y de las de días siguientes que se adelantan a ese día. Un paso activo ocupa al cocinero. Un paso pasivo (hervir, hornear, remojar) corre solo. Por defecto cada paso depende del anterior de su receta, y el owner desmarca la dependencia cuando se puede hacer en paralelo.

El orden se arma minuto a minuto con un solo cocinero:

1. Un paso está listo cuando terminaron los pasos de los que depende y hay unidades libres de sus utensilios.
2. Los pasos pasivos listos arrancan enseguida.
3. Si el cocinero está libre, toma el paso activo listo con el camino restante más largo hasta el final de su receta.

El día muestra una línea de tiempo, la duración total, la suma de los pasos (para ver cuánto se ahorra) y la lista de utensilios a tener limpios y a lavar. "Hervir huevo mientras pico cebolla" sale solo: hervir es pasivo y picar es activo.

### Recomendador (`A4`, recomendaciones automáticas)

Llena los huecos de la semana (comidas en casa sin platos) con cocciones de recetas de tipo comida, de a una, eligiendo cada vez la de mayor puntaje entre todas las recetas y días posibles. Sigue mientras alguna receta cubra un plato: el puntaje ordena y no frena (`A27`). Para puntuar una candidata simula el reparto completo con ella agregada. El puntaje suma:

- Platos que se comen, y resta los que se perderían (`A15`): cada plato tirado pesa como cinco comidos.
- Metas semanales que ayuda a cumplir.
- Cuánto le gusta la receta al owner.
- Resta si cae en un día sin cocinar (`A14`), si la misma receta se cocinó hace pocos días o si la categoría ya está en la semana.
- Luego: brechas nutricionales (`O5`), idas a comprar extra y costo (`O8`), minutos de cocina del día (`O9`).

Cada propuesta muestra sus razones ("cubre 3 platos, cumple Tartas ≥ 1, te gusta mucho"). El owner acepta, cambia o descarta cada una. El goloso no es óptimo, pero con un recetario personal es instantáneo y explicable.

### Nutrición (`A10`, nutrición por grupos)

Se basa en [`research/nutricion.md`](research/nutricion.md), donde están las fuentes. Sobre las hipótesis del owner:

| Hipótesis | Qué dice la evidencia | Qué hace la app |
| --- | --- | --- |
| Verduras de todos los colores | Comer verdura: fuerte. Color como regla: débil. Variedad de plantas: moderada. "30 plantas por semana": débil. | Cuenta porciones de verdura y fruta, las reparte en verde oscura, roja o naranja y otras, y muestra cuántas plantas distintas hubo, sin meta. |
| Crudo no es lo mismo que cocido | Cambian los nutrientes (se pierde vitamina C y folato, se absorben mejor licopeno y carotenos), pero no hay diferencia probada en la salud de la dieta entera. | Sin meta. El estado del ingrediente elige la fila de la tabla y convierte el peso. |
| Cierta cantidad de proteína | Mínimo 0,83 g/kg por día (EFSA). La meta por comida tiene evidencia débil. En Argentina lo que suele faltar es verdura y legumbre, no proteína. | Proteína en g/kg sólo si hay un peso cargado. |

Las metas nutricionales son metas semanales con fuente "guía": verdura y fruta ≥ 5 porciones por día, legumbres ≥ 3 comidas, pescado ≥ 2, carne roja ≤ 3, fibra ≥ 25 g por día, entre otras. El recomendador las suma a su puntaje como a las de variedad.

Se mide para el owner (`A29`), y el plan de la fase está en [`plan-nutricion.md`](plan-nutricion.md). Cada plato es una porción de la receta (la receta dividida por los platos que rinde), y los totales de la semana suman los platos de las comidas en casa. Desayuno, merienda y postre quedan fuera del calendario, así que las metas de fruta, lácteos y frutos secos se muestran con esa salvedad. Los snacks no cuentan hasta que se descuenten.

Cada ingrediente del catálogo lleva grupo, subgrupo (sólo verduras), estado, gramos por unidad, ultraprocesado y un id de USDA FoodData Central que completa proteína, fibra, kcal y sodio por 100 g (`A30`). La app incluye 455 alimentos de FDC SR Legacy (dominio público), con nombres en español. Los productos envasados se cargarán desde la etiqueta.

## Fases

| Fase | Qué entra | Para |
| --- | --- | --- |
| 1, MVP | Semana, recetas (comida o snack, categoría), comidas afuera, repartir platos, idas a comprar mínimas, prep, exportar e importar, offline. | `O1`, `O2`, `O3`, `O4`, `O7` |
| 2 | Cuánto me gusta (poco, normal, mucho), metas de variedad, días sin cocinar, recomendador. | `O6` |
| 3 | Minutos, atención y dependencias por paso, utensilios, orden de cocina por día. | `O9`, `O10` |
| 4 | Grupo, estado y fuente FDC por ingrediente, metas nutricionales y su puntaje en el recomendador. | `O5` |
| 5 | Stock (con el descuento de snacks), sync, unidades, freezer. | `O2`, `A3` |
| 6 | Precios, locales, descuentos y el scraper (`A7`, con servidor como el sync). El plan está en [`plan-precios.md`](plan-precios.md). | `O8` |

La primera versión real junta las fases 1, 2 y 3, porque implementa todo lo que muestra el mock G (`A18`, la primera versión es G). El plan está en [`implementacion.md`](implementacion.md).

El orden es del owner. El modelo de datos de la fase 1 ya tiene los campos de las fases 2 y 3 como opcionales, para no migrar.

## Pantallas

| Pantalla | Qué hace |
| --- | --- |
| Semana | Grilla de 7 días por filas Cocino, Almuerzo, Cena. Agregar cocción, marcar un día sin cocinar, asignar platos, cambiar cuántos comen o marcar afuera, repartir platos, proponer semana. Panel de heladera (snacks incluidos) y panel de metas. |
| Recetas | Lista agrupada por tipo y categoría, y editor: nombre, tipo, categoría, cuánto me gusta, platos, días en heladera, ingredientes, y pasos con minutos, activo o pasivo, si sigue al anterior, utensilios y días que se pueden adelantar. |
| Compras | Las idas calculadas, cada una con su lista tildable y para qué es cada ítem. Días en que no puedo ir. |
| Cocina | Por día: la prep adelantada, la línea de tiempo de los pasos, la duración total y los utensilios. |
| Metas | Las metas semanales con su fuente. |
| Configuración | Tema, personas por comida para cada día de la semana, días sin compras, utensilios, catálogo de ingredientes, y exportar e importar el JSON completo (`A3`, `A21`). |

### Alternativas de UI

Los mocks de esta sección, v1 y de A a F, se borraron el 2026-12-17 y siguen en el historial: `git show cabccd3:mocks/<archivo>`. La tabla de arriba describe el primer mock, `v1-grilla.html`. Hubo dos alternativas con otro layout y otra forma de uso, con los mismos datos y cálculos:

| | A, tablero (`a-tablero.html`) | B, hoy y planificar (`b-hoy.html`) |
| --- | --- | --- |
| Pregunta que contesta al abrir | ¿Cómo está la semana? | ¿Qué hago hoy? |
| Layout | Una pantalla de compu en tres columnas: recetario, tablero de la semana, inspector. | Una columna con navegación lateral, que en el teléfono pasa abajo. |
| Planificar | Arrastrar una receta a un día, una cocción a otro día o un plato a otra comida. "Completar semana" deja propuestas para aceptar en el tablero. | Un paso guiado de tres pantallas: cómo viene la semana, qué cocinar (con "Otra" por propuesta) y un resumen para confirmar. |
| Heladera | Barras por tanda debajo del tablero, con los platos que quedan cada día y lo que se tira. | Una tarjeta en Hoy con lo que queda y cuándo vence. |
| Reparto de platos | Automático siempre. Una comida que se toca a mano queda marcada y sale del reparto. | Automático siempre. "Cambiar" en una comida elige otra tanda. |
| Cocina | El inspector del día muestra la línea de tiempo y los utensilios. | Modo cocina: utensilios primero, después un paso por vez con lo que corre solo al costado. |
| Editar recetas | Formulario en un panel grande: pasos como tarjetas, dependencias y utensilios como chips, y el tiempo total en vivo. | Texto con un formato de cuaderno, que se interpreta en vivo y avisa lo que no entiende. |
| Compras | Un ícono de carrito en el día de cada ida, y la lista en el inspector. | Tarjeta en Hoy el día que toca, y una pantalla con todas las idas. |

El owner pidió mezclarlas, y la mezcla es `c-mezcla.html`:

| Pieza | Viene de | Cómo queda |
| --- | --- | --- |
| Navegación | B | Barra lateral con Hoy, Semana, Recetas y Compras. Abre en Hoy. |
| Hoy y modo cocina | B | Igual que en B. El modo cocina también arranca desde el día en el tablero. |
| Semana | A | El tablero con recetario e inspector. Cada propuesta tiene Aceptar, Otra y descartar. |
| Planificar | A | "Completar la semana" en Hoy o en el tablero deja propuestas en el tablero. El paso guiado de B se descartó, porque repetía lo que el tablero ya hace a la vista. |
| Recetas | B y A | Tarjetas y página de lectura de B. Se editan con el formulario de A, o como texto con el editor de B, que sirve para cargar una receta nueva rápido. |
| Compras | B | La pantalla de idas, y el carrito en el tablero. |

El tablero de la semana necesita pantalla de compu. En el teléfono quedan Hoy, Recetas y Compras.

El owner vio C y dijo que "se lee muy obviamente AI", por la estética y por la UX: muchos botones y texto verborrágico. Tres alternativas más cambian las dos cosas a la vez. Cubren Hoy, Semana y el modo cocina, sin recetas:

| | D, cuaderno (`d-cuaderno.html`) | E, planilla (`e-planilla.html`) | F, ahora (`f-ahora.html`) |
| --- | --- | --- | --- |
| Aspecto | Libro de recetas impreso: serif, filetes, casi sin color. | Herramienta densa: monoespaciada, grilla fina, un color de acento. | Tipografía suiza: letra grande, blanco y negro, un color para lo que pide acción. |
| Acciones | Las palabras mismas. Clic en un plato lo cambia, y los verbos aparecen al pasar el mouse. | Teclado: flechas, escribir para poner una receta, una tecla por acción. La línea de abajo muestra las teclas. | Una acción por contexto, en una palabra. El resto queda en "más". |
| Semana | Un menú que se lee de arriba abajo. | Una grilla con cursor y un panel del día. | Una franja de días debajo de lo que toca ahora. |
| Propuestas | En gris itálica dentro del texto. Clic acepta, y "otra" y "no" están al lado. | Atenuadas. Enter acepta, `o` cambia, ⌫ descarta. | Se muestran de a una, en grande, con "sí", "otra" y "no". |

## Fases 5 y 6

| Pieza | Qué es |
| --- | --- |
| Stock | Cosas contadas, exactas, y cosas que duran un tiempo, estimadas, con correcciones del owner. Descuenta las cocciones y los snacks. El plan está en [`plan-stock.md`](plan-stock.md). |
| Sync | El plan sincronizado por registros contra un servidor propio en Rust, con un token por plan (`A45`). El plan está en [`plan-sync.md`](plan-sync.md). |
| Unidades | Conversiones por ingrediente (1 atado de acelga ≈ 500 g) para sumar bien y redondear a lo que se vende. En [`plan-stock.md`](plan-stock.md). |
| Freezer | Una tanda que se congela deja de vencer y vuelve a la heladera con días nuevos. |
| Precios y locales | Cada ingrediente con precio por local y descuentos por día. Las idas pasan a ser (día, local), y el objetivo combina idas y costo. Con varios locales deja de haber un goloso óptimo, pero el tamaño es chico para buscar exhaustivo (`A46`, `A49`). El plan está en [`plan-precios.md`](plan-precios.md). |
| Scraper | El servidor del sync baja cada día los precios de los productos unidos a un ingrediente, de la tienda online de cada cadena (`A50`). |

## Posibles mejoras

- Nutrición por persona, para quien comparte comidas con el owner.
- Tiempo máximo de cocina por día, como restricción del recomendador.

## Decisiones del owner

1. El momento de la cocción no importa: una cocción es de un día.
2. El día de la cocción es el día 1 de lo que dura.
3. Un día de compra cubre la cocción de ese mismo día.
4. Las comidas afuera se planifican y registran (`A8`).
5. Repartir y proponer no tiran comida (`A15`).
6. Se puede cocinar todos los días y sin tiempo máximo, pero hay días que prefiero no cocinar (`A14`).
7. Tres niveles de gusto alcanzan.
8. Desayuno, merienda y postre quedan fuera del calendario, como recetas de tipo snack que sí se planifican para cocinar (`A13`). En el MVP sus porciones no se descuentan.
9. Los utensilios son los de cocina, no la vajilla de la mesa (`O10`).
10. La cocina organizada (fase 3) va antes que la nutrición (fase 4).

## Preguntas abiertas

Ninguna por ahora.
