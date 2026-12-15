# Acciones principales y sus flujos

Borrador del 2026-12-14. El owner pidió que el diseño parta de las acciones principales, con el flujo de cada una lo más simple posible. De los mocks se conservan tres piezas que van en esa línea: Hoy (de B y C), el tablero de la semana (de A y C) y el modo cocina.

## Las acciones, por frecuencia

| # | Acción | Cuándo | Meta de pasos | Hoy en el mock C |
| --- | --- | --- | --- | --- |
| 1 | Saber qué como, qué cocino y qué compro hoy | Todos los días, varias veces | 0: abrir la app | 0 |
| 2 | Cocinar lo del día | Los días con cocción | 1 para empezar, 1 por paso | 2 para empezar (empezar, después la pantalla de utensilios) |
| 3 | Comprar | Los días de ida | 0 para ver la lista, 1 por ítem | 0 |
| 4 | Ajustar un imprevisto: como afuera, somos 3, hoy no cocino | Algunas veces por semana | 1 o 2 desde Hoy | 1 desde Hoy (afuera, personas), 2 desde la Semana |
| 5 | Planificar la semana | Una vez por semana | 2 si las propuestas sirven: completar y aceptar todo | 2, más 1 por propuesta que se cambia |
| 6 | Cambiar una propuesta o mover una cocción | Al planificar | 1 | 1 (otra) o arrastrar |
| 7 | Cargar una receta | Algunas veces por mes | Pegar o escribir el texto y guardar | Formulario largo, o el texto en el editor de B |
| 8 | Ajustes: metas, días sin compras, utensilios | Rara vez | Sin meta | Repartidos |

## Qué sale de esto

- Hoy es la pantalla principal y tiene que bastar para las acciones 1 a 4. Lo que se hace todos los días no puede pedir ir a otra pantalla.
- La Semana es para la acción 5 y la 6, una vez por semana, en la compu. Puede ser más densa.
- El modo cocina se abre con un toque desde Hoy. La lista de utensilios se muestra en la misma pantalla del primer paso, no en una antes.
- Las acciones 7 y 8 no necesitan estar a la vista. Van en Recetas y en Ajustes.
- Cada pantalla tiene una acción principal visible. Las demás aparecen sobre el elemento que tocan (la comida, el día, la propuesta), no como botones sueltos.

## Para validar con el owner

- Si las frecuencias y las metas de pasos son las reales.
- Si falta una acción que haga seguido.

## El mock que sale de esto

`mocks/g-flujos.html`. Cuántos clics lleva cada acción, contados en el navegador:

| # | Acción | Clics |
| --- | --- | --- |
| 1 | Ver el día | 0 |
| 2 | Cocinar | 1 para empezar ("Empezar"), 1 por paso (o la barra espaciadora) |
| 3 | Comprar | 0 para ver, 1 por ítem |
| 4 | Como afuera, somos 3 | 2: la comida y la opción |
| 4 | Hoy no cocino | 1. Las cocciones pasan al día siguiente, con deshacer |
| 5 | Planificar la semana | 2: completar y aceptar |
| 6 | Cambiar una propuesta | 1 (otra, al pasar el mouse). Mover una cocción: arrastrarla |
| 6 | Mover platos de una comida a otra | Arrastrar el plato, en la compu. En el teléfono, el menú de la comida |
| - | Deshacer o rehacer | 1, en la barra lateral, o Cmd o Ctrl+Z |
| 7 | Cargar una receta | Nueva receta, pegar el texto y guardar |

En el teléfono, la Semana pasa a una lista por día con los mismos menús, que se abren desde abajo. Recetas muestra la lista o la receta, y el modo cocina pone los utensilios y los ingredientes debajo de los pasos.

## Segunda vuelta de G, con el feedback del owner

| Pedido | Cómo quedó |
| --- | --- |
| Cantidades con ícono en vez de texto | Personas, platos, minutos y días llevan un ícono SVG propio, sin emojis. |
| Diferenciar Cocinar de las comidas | La fila Cocinar tiene fondo propio y las cocciones son chips del color de la receta. Almuerzo y cena son texto. |
| Advertencias con color e ícono | Una comida que no alcanza se pinta de rojo con un ícono y cuántos faltan. Lo que se tira es un tacho gris en la cocción, sin alarma. |
| El hover no mueve la pantalla | Las acciones de una propuesta flotan sobre el chip. La razón va en el menú de la cocción. |
| Sin timeline de heladera, mejor uso del espacio | Debajo de la grilla quedan las compras de la semana y las metas. |
| "Completar" con la semana completa | Aparece sólo si el recomendador tiene algo para proponer. |
| Cajón de recetas sin cierre | Tiene una cruz, y Escape lo cierra. |
| Elegir un plato a mano marcaba mal qué comida quedaba sin plato | La comida elegida se queda con el plato y se lo saca a la comida automática más tardía de esa tanda. |
| Buscador y filtros | En Recetas, en el cajón y al elegir qué cocinar un día. |
| Ver la receta | Encabezado con el color de la receta, datos con íconos, ingredientes y utensilios a un lado, pasos numerados al otro. |
| Editor | Un formulario por defecto. "Pegar texto" convierte una receta pegada en el formulario, sin teclas raras: acepta `|` o coma. |
| Cocinar | El primer paso es preparar ingredientes y utensilios con una lista para tildar. Hay un reloj con lo que falta, alarmas al poner un paso que corre solo, y recordatorios propios. |

El reloj del modo cocina tiene un ×60 para probar las alarmas en el mock.

## Tercera vuelta de G: pedidos del owner y cómo se resuelven

Pedidos del 2026-12-14, con la decisión de la sesión para cada uno. El modelo tiene los ingredientes por paso (`ings` en `mocks/lib/modelo.js`), y un paso adelantado adelanta la compra de sus ingredientes. Todo lo demás está en `mocks/g-flujos.html`, probado en el navegador en compu y en teléfono.

| Pantalla | Pedido | Decisión |
| --- | --- | --- |
| Hoy | Comer, Cocinar y Heladera gastan espacio como filas | Cards en grilla: almuerzo y cena lado a lado, Cocinar en una card ancha, Comprar y Heladera lado a lado. En el teléfono, una columna. |
| Hoy | Empezar y "Hoy no cocino" a la derecha, y "Hoy no cocino" no es principal | Empezar a la derecha como botón principal. "No cocino hoy" como link chico y gris a su lado. |
| Cocina | Las alarmas no se pueden silenciar ni cancelar, y volver y avanzar las duplica | Una alarma por paso, identificada por el paso. Volver antes del paso la borra. Cada alarma tiene +1 min y cancelar, y la que suena tiene Silenciar. Suena cada pocos segundos hasta silenciarla. |
| Semana | No le gustan las celdas | Cada día es una card en columna: encabezado, zona de cocinar con fondo propio, y almuerzo y cena con los platos como chips. |
| Semana | Metas como cards | Una card chica por meta, con su estado. |
| Semana | El reparto al elegir a mano es raro: saca platos de comidas que no se tocaron | Sin "robo" de platos. El menú de una comida sólo ofrece tandas con platos libres. Para mover platos se arrastra el chip de una comida a otra. |
| Semana | Arrastrar platos respetando cuántos comen | El destino recibe hasta su cantidad de personas. Lo que tenía el destino pasa al origen si entra y se puede comer ese día. Lo que sobra queda sin asignar y la cocción lo muestra. Las dos comidas quedan a mano. |
| Semana | Deshacer y rehacer | Historial de estados. Botones en la barra lateral y Ctrl o Cmd+Z, con Shift para rehacer. El "Deshacer" del aviso usa el mismo historial. |
| Recetas | Buscar y filtrar por ingredientes y otras cosas | La búsqueda incluye ingredientes. Selectores de tipo, tiempo máximo, platos mínimos e ingrediente. |
| Editor | Tipo y gusto como selectores | Selects. |
| Editor | "Después del paso", "Usa" e ingredientes como multiselector | Un desplegable con casillas, que queda abierto mientras se tilda. |
| Editor | Reordenar pasos arrastrando | Agarradera en cada paso. Las dependencias se renumeran, y una que quede apuntando a un paso posterior se quita. |
| Editor | Ingredientes nuevos o únicos | El selector de ingrediente tiene "Nuevo ingrediente", que lo crea en el catálogo con nombre, unidad y días que dura. Al pegar texto, los que no están se ofrecen para crear. Quedan marcados como incompletos hasta cargar su nutrición (fase 4) y precio (fase 6). |
| Editor | Cada paso lista qué ingredientes usa | Multiselector de los ingredientes de la receta en cada paso. Se muestra en la receta y en el modo cocina, y mueve la compra si el paso se adelanta. |

Lo que el mock deja fuera: en el teléfono no se arrastra, así que los platos se mueven desde el menú de cada comida. El sonido de las alarmas no se probó, sólo la pantalla.

## Cuarta vuelta de G: pedidos del owner y cómo se resuelven

Pedidos del 2026-12-14 sobre la Semana de la tercera vuelta, con la decisión de la sesión para cada uno. El stack lo fija `A17` (React, Tailwind 4, shadcn y Lucide).

| Pantalla | Pedido | Decisión |
| --- | --- | --- |
| Todas | Íconos de un proveedor, no SVG hechos a mano | Los íconos de Lucide, copiados de su paquete de npm (`lucide-static`) a `mocks/lib/iconos.js` con su licencia, porque los mocks no tienen build. La app usa `lucide-react`. |
| Semana | Mucho espacio vertical perdido | El encabezado del día va en una línea con el nombre y el carrito. Las metas pasan a la línea del título. Menos relleno en las zonas, sin alturas mínimas fijas, y las compras en columnas más bajas. |
| Semana | Los días no están alineados en su tamaño | La grilla usa subgrid: encabezado, Cocinar, Almuerzo y Cena son filas compartidas por los siete días, así que cada zona tiene la misma altura en toda la semana. En el teléfono vuelve a una columna. |
| Semana | Cocinar se ve muy distinto de Almuerzo y Cena | Cocinar es una zona más, con el mismo rótulo chico ("Cocinar" y los minutos a la derecha), las cocciones como filas con punto de color como los platos, y el mismo fondo blanco. Una propuesta se distingue por el texto en azul, y un día sin cocinar dice "no cocino" en el rótulo. |

Hecha en `mocks/g-flujos.html` y probada en el navegador en compu y en teléfono: con propuestas, un día con dos platos en la cena y una cocción arrastrada a otro día, las cuatro zonas miden lo mismo en los siete días. El plato es `circle-dot` de Lucide, que no tiene un plato visto desde arriba. Las metas quedan como pastillas chicas al lado de las flechas de la semana. Las listas de compras van en dos columnas.

## Quinta vuelta de G: menos compacto

El owner aclaró el pedido del 2026-12-14: el problema no era el espacio sobrante en los días sino el espacio muerto debajo de la Semana, y todo se veía demasiado apretado, en toda la app. La cuarta vuelta lo había leído al revés.

| Pantalla | Pedido | Decisión |
| --- | --- | --- |
| Todas | Menos compacto | Letra base de 15 px e íconos de 16 px. Más relleno en la barra lateral, las cards, los botones, los menús, las listas y el editor, y filas más altas. |
| Semana | Espacio muerto debajo de los días | La grilla ocupa el alto de la ventana: el encabezado del día mide lo justo y Cocinar, Almuerzo y Cena se reparten el resto en partes iguales, alineadas en los siete días. Las compras quedan debajo, al scrollear. |
| Semana | Los nombres se cortaban en las columnas más angostas | Un plato que no entra pasa a dos líneas, sin puntos suspensivos. |

Probada en el navegador a 1400 px y en teléfono: Hoy, Semana con propuestas, Recetas y el modo cocina.

## Alternativas para las celdas de la Semana

El owner pidió probar otras formas de ver las celdas de Cocinar, Almuerzo y Cena. La Semana de `mocks/g-flujos.html` tiene un selector, sólo en el mock, con cuatro:

| Variante | Cómo se ve |
| --- | --- |
| Lista | La actual: cada celda con su rótulo arriba y los platos como filas con un punto de color. |
| Rótulos al costado | Una columna a la izquierda nombra Cocinar, Almuerzo y Cena una sola vez. Las celdas sólo muestran los platos, y arriba a la derecha los minutos o las personas. |
| Pastillas | Rótulos al costado, y cada plato es una pastilla con el color de su receta, sin líneas entre celdas. Una propuesta es una pastilla blanca con borde punteado. |
| Bloques de color | Rótulos al costado, y los platos llenan la celda como eventos de un calendario, con un borde del color de la receta. Una propuesta va rayada. |

En el teléfono la columna de rótulos desaparece y cada celda vuelve a tener su rótulo arriba.

### Segunda vuelta de las celdas

El owner descartó Rótulos al costado y Bloques de color, que estiran celdas vacías y malgastan el espacio. Pastillas es la mejor hasta ahora. Aclaró que aprovechar el espacio vertical y ser menos compacto no es agrandar todo. La sesión lo toma así: el espacio se gana con información que sirve para planificar, y las filas miden lo que su contenido.

La variante nueva, Pastillas con datos, queda por defecto en el selector, al lado de Pastillas y Lista:

| Celda | Qué agrega |
| --- | --- |
| Cocinar | Debajo del nombre, cuántos platos rinde y hasta qué día se come, o las porciones si es un snack. |
| Almuerzo y Cena | De cuándo es el plato ("recién hecha", "de ayer", "del lun 14") y si es el último día de la tanda. Una comida a la que le faltan platos ofrece, debajo, hasta tres tandas con platos libres, que se eligen con un clic. |
| Queda, una fila nueva | Lo que hay en la heladera al terminar el día, con los platos que quedan. Lo que vence ese día con platos sin comer lleva el tacho en rojo. |

Las filas ya no se estiran al alto de la ventana: miden lo que muestran, y las compras quedan inmediatamente debajo. Probada en el navegador a 1400 px y en teléfono, con propuestas y con una comida a la que se le sacó el plato.

## Alternativas a la tabla de la Semana

El owner concluyó que el problema no son las celdas sino la idea de la tabla, y pidió ver cómo lo hacen otras apps. La investigación está en `research/planificadores.md`. El owner pidió mockear las tres direcciones que salen de ahí, y la Semana de `mocks/g-flujos.html` tiene un selector, sólo en el mock, para compararlas con la tabla de antes:

| Vista | Cómo se ve | En el teléfono |
| --- | --- | --- |
| Cocciones | Arriba, "Esta semana cocinás": una card por cocción con el día, los minutos, lo que rinde, a qué comidas va cada plato, y lo que queda libre o se tira. Una propuesta trae sus razones y Aceptar, Otra y Quitar a la vista. Debajo, los días para agregar una cocción, que también reciben recetas arrastradas. Al final, "Qué comés cada día": una línea por día con el almuerzo y la cena. | Las cards se apilan y cada día pasa a dos renglones. |
| Línea de tiempo | Una fila por cocción, con una barra del día que se cocina al último que se come. Cada día de la barra marca las comidas que alimenta ("alm", "cena 2"), y el final dice lo que queda libre o se tira. La barra se arrastra a otro día por el encabezado. La última fila junta lo que no sale de una tanda: comidas afuera, sin planificar o con platos faltantes. | Se muestra la Agenda, porque la barra de siete días no entra. |
| Agenda | Un día debajo del otro, como Hoy. El día de cocción dice qué se cocina y lo que rinde, y cada comida dice de dónde viene ("del lun 14, 2 de 6"). | Igual, en una columna. |

Probadas en el navegador a 1400 px y en teléfono, con propuestas, Aceptar desde una card y una cocción arrastrada en la línea de tiempo.

### Segunda vuelta de Cocciones

El owner eligió seguir con Cocciones, pero la información separada en dos bloques (las cocciones arriba y los días abajo) queda rara, y no se lee qué día se hace cada cosa. Ahora es una sola lista de días con tres columnas:

| Columna | Qué muestra |
| --- | --- |
| El día | El nombre, si es hoy, y el tiempo total en la cocina o "no cocinás". |
| Qué hacés | La ida a comprar si toca ese día, la card de cada cocción con lo que rinde y a qué comidas va cada plato, y el botón para cocinar ese día, que también recibe recetas arrastradas. Un día que preferís no cocinar lo dice en el botón. |
| Qué comés | El almuerzo y la cena, cada plato con la cocción de donde sale ("del lun 14, 2 de 6"), o afuera, sin planificar o lo que falta. |

En el teléfono las columnas se apilan dentro de cada día. Probada a 1400 px y en teléfono, con Completar y Aceptar desde una card.

### Tercera vuelta de Cocciones

- Sin el encabezado de columnas: el contenido ya dice qué es.
- El almuerzo y la cena son dos cards por día, con las personas, cada plato con su origen en un renglón aparte, y el fondo marca afuera, sin planificar o lo que falta. En el teléfono quedan lado a lado.
- El popover de Cocinar enfoca el buscador al abrirse, deja fijos el título y los filtros, agrupa las recetas por categoría en una lista que scrollea, y muestra minutos y platos de cada una. Enter elige la primera. Si abajo no entra, se abre hacia arriba.
- Hoy: el bloque Cocinar se rompía porque la clase `.coc` de la línea de tiempo también lo alcanzaba. Ahora la de la línea de tiempo es `.tlcoc`.

### Cuarta vuelta de Cocciones

- La ida a comprar pasó a la columna del día, como una pastilla con el carrito y cuántas cosas son, así la card de la cocción arranca alineada con las comidas. Al clickearla se abre la lista para tildar, la misma de Hoy, con "Ver en Hoy".
- Una comida en casa a la que le faltan platos ya no se ve como un error: el borde es azul y dice "+ Elegir 1 plato".
- La card de la comida no repite "×2": las personas ya lo dicen, y el origen dice cuántos platos de la cocción usa.
- El nombre del día lleva a Hoy en ese día. "Prefiero no cocinar este día" está al pie del popover de Cocinar, y el día lo muestra debajo del nombre.

### Sin "Sin planificar"

El owner decidió sacar el estado "Sin planificar": cada comida arranca en casa con las personas de siempre, y la única alternativa es afuera. Lo que dicen las vueltas anteriores sobre "sin planificar" ya no vale para G. Los mocks A a F y v1 lo conservan, porque quedan para archivar. El martes al mediodía de los datos de ejemplo pasó a estar en casa, y el reparto lo cubre con la tarta del lunes.

### Sin la sección Compras

El owner sacó la lista de compras de abajo de la Semana: repetía lo que ya abren las pastillas del carrito en cada día. Con esto el owner dio el mock por suficiente para implementar.
