# Diseño funcional de Comidainas

Borrador del 2026-12-14, segunda vuelta. Los goals son `G1` (menos tiempo y decisiones), `G2` (comer sano), `G3` (disfrutar lo que como) y `G4` (gastar menos). Las decisiones de forma son `A1` (dos carriles), `A2` (SPA estática) y `A3` (datos locales). Los mocks están en [`mocks/index.html`](../mocks/index.html).

## Conceptos

| Concepto | Qué es | Ejemplo |
| --- | --- | --- |
| Receta | Categoría, ingredientes con cantidad, pasos, platos que rinde, días que dura en la heladera, cuánto me gusta. | Tarta de zapallo: Tartas, 6 platos, dura 3 días, me gusta mucho. |
| Categoría | Clase de equivalencia de recetas (`A5`, recetas con categorías). | Tartas: de espinaca, de choclo, de zapallo. |
| Ingrediente | Nombre, unidad y días que dura fresco desde la compra. Luego, datos nutricionales y precios. | Acelga: atado, dura 4 días. |
| Cocción | Hacer una receta un día, con un multiplicador. Produce una tanda. | Lunes, tarta ×1. |
| Tanda | Los platos que dejó una cocción, con su vencimiento. | 6 platos de tarta, comibles lunes a miércoles. |
| Comida | Un almuerzo o una cena de un día: en casa con N personas, afuera (`A8`, comidas afuera) o sin planificar. | Lunes cena, en casa, 2 personas. |
| Asignación | Cuántos platos de qué tanda se comen en una comida. | Lunes cena: 2 de tarta. |
| Meta semanal | Un mínimo o un máximo por semana sobre una categoría, una receta o una métrica nutricional, con su fuente. | Tartas ≥ 1 (owner). Legumbres ≥ 3 comidas (guía). |
| Ida a comprar | Un día en que el owner va a comprar, calculado (`A6`, mínimo de idas). | Domingo 13 y miércoles 16. |

```mermaid
erDiagram
    CATEGORIA ||--o{ RECETA : agrupa
    RECETA ||--o{ INGREDIENTE_DE_RECETA : lleva
    INGREDIENTE ||--o{ INGREDIENTE_DE_RECETA : es
    RECETA ||--o{ PASO : tiene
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
| Avisos del calendario | Una comida en casa con menos platos que personas, un plato de una tanda vencida, una tanda que vence con platos sin asignar, una meta semanal sin cumplir. |
| Repartir platos | Llena las comidas en casa sin cubrir con la tanda que vence primero entre las que tienen platos ese día. |
| Idas a comprar | Ver abajo. |
| Prep | Cada paso tiene "se puede adelantar N días" y va al día `cocción − N`. La lista del día junta los pasos de todas las cocciones. |
| Metas | Cuenta las cocciones de la semana por categoría y receta, y compara con cada meta. |
| Recomendador | Ver abajo. |

### Idas a comprar (`A6`, mínimo de idas)

Un ingrediente que dura `s` días, para una cocción del día `c`, se puede comprar entre `c − s + 1` y `c` (el día de compra cubre la cocción de ese mismo día). Cada ingrediente de cada cocción es una ventana. Elegir las idas es cubrir todas las ventanas con la menor cantidad de días:

1. Ordenar las ventanas por su último día.
2. Tomar la primera ventana sin cubrir y elegir el último día dentro de ella en que el owner puede ir.
3. Ese día cubre todas las ventanas que lo contienen. Repetir.

Es el algoritmo goloso de cobertura de intervalos, óptimo para un local. Cada ingrediente se compra en la última ida que lo cubre, para que esté lo más fresco posible. El owner marca los días que no puede ir, y una ventana sin día posible se avisa.

### Recomendador (`A4`, recomendaciones automáticas)

Llena los huecos de la semana (comidas en casa sin platos) con cocciones propuestas, de a una, eligiendo cada vez la de mayor puntaje entre todas las recetas y días posibles. El puntaje suma:

- Platos que cubren huecos dentro de su vencimiento, y resta los que se perderían.
- Metas semanales que ayuda a cumplir.
- Cuánto le gusta la receta al owner.
- Resta si la misma receta se cocinó hace pocos días.
- Luego: brechas nutricionales (`O5`), idas a comprar extra y costo (`O8`).

Cada propuesta muestra sus razones ("cubre 3 huecos, cumple Tartas ≥ 1, te gusta mucho"). El owner acepta, cambia o descarta cada una. El goloso no es óptimo, pero con un recetario personal (decenas de recetas, 7 días) es instantáneo y explicable.

### Nutrición (`A10`, nutrición por grupos)

Se basa en [`research/nutricion.md`](research/nutricion.md), donde están las fuentes. Sobre las hipótesis del owner:

| Hipótesis | Qué dice la evidencia | Qué hace la app |
| --- | --- | --- |
| Verduras de todos los colores | Comer verdura: fuerte. Color como regla: débil. Variedad de plantas: moderada. "30 plantas por semana": débil. | Cuenta porciones de verdura y fruta, las reparte en verde oscura, roja o naranja y otras, y muestra cuántas plantas distintas hubo, sin meta. |
| Crudo no es lo mismo que cocido | Cambian los nutrientes (se pierde vitamina C y folato, se absorben mejor licopeno y carotenos), pero no hay diferencia probada en la salud de la dieta entera. | Sin meta. El estado del ingrediente elige la fila de la tabla y convierte el peso. |
| Cierta cantidad de proteína | Mínimo 0,83 g/kg por día (EFSA). La meta por comida tiene evidencia débil. En Argentina lo que suele faltar es verdura y legumbre, no proteína. | Proteína en g/kg sólo si hay un peso cargado. |

Las metas nutricionales son metas semanales con fuente "guía": verdura y fruta ≥ 5 porciones por día, legumbres ≥ 3 comidas, pescado ≥ 2, carne roja ≤ 3, fibra ≥ 25 g por día, entre otras. El recomendador las suma a su puntaje como a las de variedad.

Cada plato es una porción de la receta (la receta dividida por los platos que rinde). Los totales de la semana son de una persona: la suma de los platos que come el owner. Por defecto come en todas las comidas en casa.

Cada ingrediente del catálogo lleva grupo, subgrupo (sólo verduras), estado, gramos por unidad, ultraprocesado y un id de USDA FoodData Central que completa proteína, fibra, kcal y sodio por 100 g. La app incluye un subconjunto de unos 300 a 500 alimentos de FDC (dominio público), con nombres en español. Los productos envasados se cargan desde la etiqueta.

## Fases

| Fase | Qué entra | Para |
| --- | --- | --- |
| 1, MVP | Semana, recetas con categoría, comidas afuera, repartir platos, idas a comprar mínimas, prep, exportar e importar, offline. | `O1`, `O2`, `O3`, `O4`, `O7` |
| 2 | Cuánto me gusta cada receta, metas semanales de variedad, recomendador. | `O6` |
| 3 | Grupo, estado y fuente FDC por ingrediente, metas nutricionales y su puntaje en el recomendador. | `O5` |
| 4 | Stock, sync, unidades, freezer. | `O2`, `A3` |
| 5 | Precios, locales, descuentos y el scraper (`A7`, la única pieza con servidor). | `O8` |

El modelo de datos de la fase 1 ya tiene los campos de la 2 (categoría, cuánto me gusta), para no migrar.

## Pantallas de la fase 1 y 2

| Pantalla | Qué hace |
| --- | --- |
| Semana | Grilla de 7 días por filas Cocino, Almuerzo, Cena. Agregar cocción, asignar platos, cambiar cuántos comen o marcar afuera, repartir platos, proponer semana. Panel de heladera y panel de metas. |
| Recetas | Lista agrupada por categoría y editor: nombre, categoría, cuánto me gusta, platos, días en heladera, ingredientes, pasos con los días que se pueden adelantar. |
| Compras | Las idas calculadas, cada una con su lista tildable y para qué es cada ítem. Días en que no puedo ir. |
| Prep | Lista por día de los pasos a hacer, adelantados incluidos. |
| Metas | Las metas semanales con su fuente. |
| Datos | Exportar e importar el JSON completo (`A3`). |

## Fases 4 y 5

| Pieza | Qué es |
| --- | --- |
| Stock | El owner tiene una idea propia. Lo que el modelo ya permite: la lista resta lo que hay, y una compra tildada suma al stock. |
| Sync | El mismo documento JSON sincronizado sin servidor propio. Candidatos: un archivo en una carpeta sincronizada vía File System Access API, un Gist privado con token, Google Drive. |
| Unidades | Conversiones por ingrediente (1 atado de acelga ≈ 500 g) para sumar bien y redondear a lo que se vende. |
| Freezer | Una tanda que se congela deja de vencer y vuelve a la heladera con días nuevos. |
| Precios y locales | Cada ingrediente con precio por local y descuentos por día. Las idas pasan a ser (día, local), y el objetivo combina idas y costo. Con varios locales deja de haber un goloso óptimo, pero el tamaño es chico para buscar exhaustivo. |
| Scraper | Un proceso aparte que baja precios y descuentos y publica un JSON que la app descarga cuando hay red. Dónde corre (GitHub Actions programado, por ejemplo) se decide en su fase. |

## Decisiones del owner sobre las preguntas anteriores

1. El momento de la cocción no importa: una cocción es de un día.
2. El día de la cocción es el día 1 de lo que dura.
3. Un día de compra cubre la cocción de ese mismo día.
4. Las comidas afuera se planifican y registran (`A8`).

## Preguntas abiertas

1. Repartir platos: las milanesas y el guiso del mock vencen el mismo día y se pierden 3 milanesas. ¿Desempata por la tanda más chica, o el recomendador evita proponer eso?
2. Orden de las fases 3, 4 y 5.
3. ¿Hay días en que no puedo cocinar, o un tiempo máximo por día? Daría al recomendador una restricción útil y a la receta un campo de tiempo.
4. Cuánto me gusta: ¿tres niveles (poco, normal, mucho) alcanzan?
5. El calendario sólo tiene almuerzo y cena, y la fruta, los lácteos y los frutos secos se comen sobre todo en el desayuno y la merienda. ¿Sumo desayuno y merienda como comidas simples (sin cocción, sólo ingredientes), o esas metas quedan fuera?
6. ¿La nutrición se mide sólo para el owner, o también para quien comparte comidas?
