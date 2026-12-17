# Plan de la fase 4: nutrición

Del 2026-12-15. Implementa `A10` (nutrición por grupos de alimentos) para `O5` (la semana cumple recomendaciones con evidencia). Las metas, sus valores y sus fuentes salen de [`research/nutricion.md`](research/nutricion.md), sección 5. La fase va en tandas, y cada una termina en commits con los gates en verde.

## 4a: grupos, el panel de la semana y Completar

1. Cada ingrediente lleva sus datos de nutrición. Son cuatro campos opcionales: el grupo, el subgrupo si es verdura, los gramos por unidad y si es ultraprocesado. El grupo es una de las listas de la investigación. Un plan guardado antes sigue sirviendo, sin migrar.
2. Configuración los carga. Cada fila del catálogo de ingredientes suma el grupo, el subgrupo de verdura, los gramos por unidad cuando la unidad no es de peso, y la marca de ultraprocesado.
3. El núcleo calcula la semana del owner. Cuenta un plato por comida en casa: el plato promedio de lo que se sirve en esa comida. Cada ingrediente se pasa a gramos (g y kg directo, ml y l como gramos, y las demás unidades con sus gramos por unidad).
4. La Semana muestra la nutrición de la semana. Va en una sección debajo de los días. Cada métrica dice cuánto va, su meta, si cumple, y su fuente con el nivel de evidencia.
5. Completar suma las metas nutricionales a su puntaje. Una candidata que acerca una meta mínima sin cumplir suma, y una que pasa una máxima resta. Las razones lo dicen ("suma legumbres").

Las métricas de 4a son verdura, verdura verde oscura, verdura roja o naranja, vegetales distintos, legumbres, pescado, carne roja, carne procesada, cereales integrales, comidas con ultraprocesados, huevo, frutos secos y azúcar agregada. Fruta se muestra sin meta y lácteos no se muestran, porque el desayuno y la merienda no están en el calendario. La tanda quedó hecha el 2026-12-15 (`A29`).

## 4b: la tabla de composición

Un subconjunto de USDA FoodData Central, de 300 a 500 alimentos, con nombres en español. Completa fibra, proteína, kcal y sodio por 100 g, y suma el estado (crudo, cocido o seco) para elegir la fila. El owner dio permiso para bajar los archivos de FDC el 2026-12-15.

La tanda quedó hecha el 2026-12-15 (`A30`). La lista curada está en `scripts/fdc/foods.tsv`, y `scripts/fdc/table.py` escribe `generated/fdc-foods.json` desde los CSV de SR Legacy:

```bash
python3 -I scripts/fdc/table.py <directorio de los CSV de SR Legacy>
```

Configuración ofrece los gramos de una pieza cuando FDC la pesa (`food_portion.csv`), en 214 filas. La pasta fresca y el tempeh, que FDC trae sin fibra, la toman de Matvaretabellen desde el 2026-12-17. `scripts/fdc/fiber.tsv` anota el valor y la fuente de cada fila.

## 4c: proteína por peso

El peso del owner en Configuración, y la proteína en g/kg con mínimo 0,8. Necesita 4b.

La tanda quedó hecha el 2026-12-16 (`A37`). El peso es de cada una de las dos personas, y la meta se muestra en gramos por semana.

## 4d: dos personas

El owner y su novia. Ella es vegetariana y almuerza en el trabajo, y a veces no almuerza. El owner quiere modelarlo y ver la nutrición de cada uno, y se arma para este caso: dos personas fijas, más invitados. Responde a `O11` (sé si la semana de cada uno de los dos cumple las recomendaciones), aprobado el 2026-12-16.

Decisiones del owner del 2026-12-16:

| Tema | Decisión |
| --- | --- |
| Cuando ella almuerza en el trabajo | A veces lleva vianda de lo que se cocina en casa, a veces come allá. Se elige en cada almuerzo. |
| Una comida que comen los dos | Es toda vegetariana: en las comidas de ella no se cocina carne. |
| No almorzar | Se distingue de comer afuera. No comer cuenta como una comida vacía, y comer afuera no se cuenta. |
| Invitados | A veces hay. Cuentan platos, sin nutrición. |

Cómo queda, propuesto por la sesión:

1. Dos personas en Configuración, cada una con su nombre y su dieta. La marca de vegetariano (`A33`) pasa a ser de cada una, y el peso de 4c también.
2. Cada comida dice qué hace cada persona: come en casa, lleva vianda, come afuera o no come. Suma además los invitados. Lo habitual de cada día va en Configuración, en lugar de las personas por comida: el almuerzo de ella empieza "afuera" y la cena "en casa".
3. Los platos que se reparten son los de quienes comen en casa o llevan vianda, más los invitados. Una vianda sale de una cocción de un día anterior, porque se lleva a la mañana.
4. En una comida en casa los dos comen lo mismo: el promedio de los platos de la comida. La vianda de ella es un plato de lo que se cocinó.
5. Completar sólo propone recetas sin carne para las comidas de ella, también la vianda. El reparto no sirve una tanda con carne en una comida de ella, y si una tiene carne, la Semana lo avisa.
6. La Semana muestra la nutrición de cada uno, con sus metas y su escala. Va junto con el rediseño de la sección que el owner va a pedir.

La tanda quedó hecha el 2026-12-16 (`A34`). La vista lado a lado del paso 6 llegó con el rediseño de la sección (`A35`). La marca de vegetariano se llama "Sin carne ni pescado" y es de cada persona (`A33`).

Para después de 4d: el hierro, el nutriente de más riesgo para una mujer vegetariana (`docs/research/nutricion.md`, sección 3, "Para después"). FDC lo trae, así que sumarlo a la tabla cuesta poco.

## 4e: fruta y snacks

Pedida por el owner el 2026-12-16. La fruta, y quizás los frutos secos o semillas y otras cosas que se comen como snack, van en un plan aparte de almuerzo y cena. Hoy la meta de fruta (`A36`) sólo ve la fruta de las recetas, así que falta siempre. Con este plan, la semana de cada persona también cuenta lo que come entre comidas.

El owner aprobó la maqueta el 2026-12-17, y se borró al construir la tanda. Quedó hecha el 2026-12-17 (`A38`):

1. Lo habitual de cada persona por día de la semana, en Configuración.
2. Un ingrediente en su unidad o porciones de una receta de snack. La marca "Fruta licuada" de una receta hace que su fruta cuente una porción por día como mucho.
3. La nutrición lo suma todos los días. Fruta, frutos secos y lácteos no se escalan, y lácteos es una métrica nueva.
4. Las compras lo suman desde hoy, y redondean a unidades enteras lo que no se pesa.
5. "Sumá" de fruta, frutos secos y lácteos ofrece una porción por día de un ingrediente que la trae, y un toque la suma a lo habitual.

6. Una receta de snack saca sus porciones de una cocción. Completar propone la que falta, el licuado cada día, y entra en Cocinar. Las compras de la receta salen de la cocción.
7. Lo de un día se ve y se cambia en la Semana, y Hoy sólo lo muestra (`A39`). Lo habitual va por cosa con sus días (`A40`).

## Después

- Hecho el 2026-12-17: Completar propone un acompañamiento cuando falta verdura (`A41`).

## Decisiones de la sesión

Cada una puede cambiar cuando el owner las mire.

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Para quién se mide | Para el owner: un plato por cada comida en casa, el promedio de lo que se sirve en ella. | La investigación mide para un adulto. Hoy el plan no sabe quién come qué plato. |
| Comidas afuera y pedidos | No suman nada, y el panel dice cuántas hubo. | No se sabe qué tenían. |
| Una comida "tiene" legumbres, pescado o carne | Cuando el plato del owner trae 50 g o más de ese grupo. | Es el umbral que propone la investigación. Una legumbre seca pesa la mitad que cocida, así que el umbral es exigente con las legumbres hasta que 4b sume el estado. |
| Porción de verdura y fruta | 80 g. | OMS: 400 g son unas 5 porciones. |
| Huevo | Una unidad son 50 g. | Conversión práctica. |
| Ingrediente sin grupo o sin gramos por unidad | No suma, y el panel dice cuántos faltan cargar. | Contar mal es peor que avisar. |
| Dónde va el panel | Una sección debajo de los días de la Semana. | Se ve en la compu y en el teléfono. Un cajón al costado no entra en el teléfono. |
| De qué tabla de FDC | SR Legacy, no Foundation Foods. | A Foundation le falta la fibra o las kcal en muchas filas. |
| Dónde viven los números | Copiados en el ingrediente al elegir la fila, con el id y el estado. | La Semana no carga la tabla, que va sólo con Configuración, y una etiqueta puede cargarlos igual más adelante. |
| Una legumbre o un cereal en seco | Cuentan 2,5 veces su peso para los grupos, y su peso tal cual para los nutrientes. | Las metas por grupo son de peso cocido, y la fila en seco da los nutrientes del peso en seco. |
| Metas de fibra y sodio | Las del día entero por siete: 175 g de fibra como mínimo y 14 g de sodio como máximo. | Son las de la investigación. La sección avisa que sólo cuentan el almuerzo y la cena. |
| Proteína y energía | Sin meta. | La proteína espera el peso de 4c, y la energía no tiene meta en la investigación. |
