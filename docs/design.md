# Diseño funcional de Comidainas

Borrador del 2026-12-14. Sirve a `G1` (menos tiempo y decisiones) por `O1` (qué como), `O2` (qué compro y cuándo), `O3` (qué preparo) y `O4` (usable cuanto antes). Las decisiones de forma son `A1` (dos carriles), `A2` (SPA estática) y `A3` (datos locales). Los mocks están en [`mocks/index.html`](../mocks/index.html).

## Conceptos

| Concepto | Qué es | Ejemplo |
| --- | --- | --- |
| Receta | Ingredientes con cantidad, pasos, platos que rinde y días que dura en la heladera. | Tarta de verdura: 6 platos, dura 3 días. |
| Ingrediente | Nombre, unidad y días que dura fresco desde la compra. | Acelga: atado, dura 4 días. |
| Cocción | Hacer una receta un día y momento, con un multiplicador. Produce una tanda. | Lunes al mediodía, tarta ×1. |
| Tanda | Los platos que dejó una cocción, con su vencimiento. | 6 platos de tarta, vence el jueves. |
| Comida | Un almuerzo o una cena de un día, con cuántos comen. | Lunes cena, 2 personas. |
| Asignación | Cuántos platos de qué tanda se comen en una comida. | Lunes cena: 2 de tarta. |
| Día de compra | Día de la semana en que el owner va al súper. | Domingo y miércoles. |

```mermaid
erDiagram
    RECETA ||--o{ INGREDIENTE_DE_RECETA : lleva
    INGREDIENTE ||--o{ INGREDIENTE_DE_RECETA : es
    RECETA ||--o{ PASO : tiene
    RECETA ||--o{ COCCION : "se cocina en"
    COCCION ||--|| TANDA : produce
    TANDA ||--o{ ASIGNACION : "se reparte en"
    COMIDA ||--o{ ASIGNACION : recibe
```

El ejemplo del pedido, en estos términos: el lunes al mediodía hay una cocción de tarta que produce una tanda de 6 platos que vence el jueves. El almuerzo del lunes (1 persona) recibe 1 plato y la cena (2 personas) 2. Quedan 3 platos. Martes y miércoles se come otra cosa. El jueves la tanda está vencida y sus 3 platos se marcan como perdidos.

## Cálculos

Todos son funciones puras del documento de datos y la fecha de hoy (`A2`, núcleo puro).

| Cálculo | Regla |
| --- | --- |
| Platos de una tanda en un día | Los producidos menos los asignados hasta ese día. Vencida desde `fecha de cocción + días que dura`. |
| Avisos del calendario | Una comida con menos platos asignados que personas, un plato asignado de una tanda vencida, una tanda que vence con platos sin asignar. |
| Autocompletar | Llena las comidas sin asignar con la tanda que vence primero entre las que tienen platos ese día. Es una sugerencia que el owner ve y corrige, no una regla. |
| Compras | Cada ingrediente de cada cocción va al último día de compra anterior o igual a la cocción, y se suma por ingrediente. Si entre la compra y la cocción pasan más días que los que dura el ingrediente, se avisa ("comprar más cerca"). |
| Prep | Cada paso tiene "se puede adelantar N días" y va al día `cocción − N`. La lista del día junta los pasos de todas las cocciones. |

## Carril MVP

Lo mínimo para planificar una semana real (`O4`). Cada pantalla está en los mocks.

| Pantalla | Qué hace |
| --- | --- |
| Semana | Grilla de 7 días por filas Cocino, Almuerzo, Cena. Agregar cocción, asignar platos, cambiar cuántos comen, autocompletar. Panel de heladera con los platos de cada tanda por día y su vencimiento. |
| Recetas | Lista y editor: nombre, platos, días en heladera, ingredientes con cantidad, pasos con los días que se pueden adelantar. |
| Compras | Días de compra configurables. Una lista tildable por día de compra, con para qué es cada ítem. |
| Prep | Lista por día de los pasos a hacer, adelantados incluidos. |
| Datos | Exportar e importar el JSON completo (`A3`). Offline e instalable. |

Fuera del MVP: stock, sync, conversión de unidades, freezer, costos, nutrición.

Personas por defecto: almuerzo 1, cena 2, editable por comida, y 0 para una comida que no se planifica. Cada ingrediente tiene una sola unidad en el catálogo, así que las cantidades siempre se suman.

## Carril final

Cada punto necesita su análisis con el owner antes de construirse.

| Pieza | Qué es |
| --- | --- |
| Stock | El owner tiene una idea propia. Lo que el modelo ya permite: la lista de compras resta lo que hay, y una compra tildada suma al stock. |
| Sync | El mismo documento JSON sincronizado sin servidor propio. Candidatos a comparar: un archivo en una carpeta sincronizada (iCloud, Dropbox) vía File System Access API, un Gist privado con token, Google Drive. Cada uno con su costo en cuentas y en offline. |
| Unidades | Conversiones por ingrediente (1 atado de acelga ≈ 500 g) para sumar bien y redondear a lo que se vende. |
| Freezer | Una tanda que se congela deja de vencer y vuelve a la heladera con días nuevos. |
| Sugerencias | Qué cocinar para cubrir las comidas vacías de la semana, a partir del recetario. |

## Preguntas abiertas

1. ¿El momento de una cocción importa (mediodía, noche) o alcanza con el día? Si cocino el lunes a la noche, ¿la tanda sirve para el almuerzo del lunes? El MVP asume que sí sirve desde la mañana de ese día.
2. ¿Los días que dura una receta cuentan desde la cocción, o el día de la cocción es el día 1? El MVP: tarta de 3 días cocinada el lunes vence el jueves (comible lunes a miércoles).
3. ¿Un día de compra cubre la cocción de ese mismo día? El MVP asume que sí.
4. ¿Hace falta registrar comidas fuera de casa (como "no comemos la tarta" del martes) o alcanza con "no planifico" (0 personas)?
5. Con el ejemplo del mock, autocompletar reparte el guiso y deja que se pierdan 3 milanesas, porque las dos tandas vencen el domingo. ¿Prefiero que desempate por la tanda más chica, que alterne, o que avise y me deje elegir?
