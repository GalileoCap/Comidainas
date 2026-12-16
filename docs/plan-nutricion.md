# Plan de la fase 4: nutrición

Del 2026-12-15. Implementa `A10` (nutrición por grupos de alimentos) para `O5` (la semana cumple recomendaciones con evidencia). Las metas, sus valores y sus fuentes salen de [`research/nutricion.md`](research/nutricion.md), sección 5. La fase va en tres tandas, y cada una termina en commits con los gates en verde.

## 4a: grupos, el panel de la semana y Completar

1. Cada ingrediente lleva sus datos de nutrición. Son cuatro campos opcionales: el grupo, el subgrupo si es verdura, los gramos por unidad y si es ultraprocesado. El grupo es una de las listas de la investigación. Un plan guardado antes sigue sirviendo, sin migrar.
2. Configuración los carga. Cada fila del catálogo de ingredientes suma el grupo, el subgrupo de verdura, los gramos por unidad cuando la unidad no es de peso, y la marca de ultraprocesado.
3. El núcleo calcula la semana del owner. Cuenta un plato por comida en casa: el plato promedio de lo que se sirve en esa comida. Cada ingrediente se pasa a gramos (g y kg directo, ml y l como gramos, y las demás unidades con sus gramos por unidad).
4. La Semana muestra la nutrición de la semana. Va en una sección debajo de los días. Cada métrica dice cuánto va, su meta, si cumple, y su fuente con el nivel de evidencia.
5. Completar suma las metas nutricionales a su puntaje. Una candidata que acerca una meta mínima sin cumplir suma, y una que pasa una máxima resta. Las razones lo dicen ("suma legumbres").

Las métricas de 4a son verdura, verdura verde oscura, verdura roja o naranja, vegetales distintos, legumbres, pescado, carne roja, carne procesada, cereales integrales, comidas con ultraprocesados, huevo, frutos secos y azúcar agregada. Fruta se muestra sin meta y lácteos no se muestran, porque el desayuno y la merienda no están en el calendario. La tanda quedó hecha el 2026-12-15 (`A29`).

## 4b: la tabla de composición

Un subconjunto de USDA FoodData Central, de 300 a 500 alimentos, con nombres en español. Completa fibra, proteína, kcal y sodio por 100 g, y suma el estado (crudo, cocido o seco) para elegir la fila. Bajar los archivos de FDC necesita el permiso del owner.

## 4c: proteína por peso

El peso del owner en Configuración, y la proteína en g/kg con mínimo 0,8. Necesita 4b.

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
