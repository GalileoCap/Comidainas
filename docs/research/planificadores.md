# Cómo arman la semana otros planificadores de comidas

Investigación del 2026-12-14. El owner rechazó la grilla de siete días por Cocinar, Almuerzo y Cena de `mocks/g-flujos.html`: no por cómo se ven las celdas, sino por la idea de la tabla. Esto releva cómo muestran el plan otras apps, en especial las que manejan tandas y sobras. Lo marcado "inferido" no se pudo confirmar en una fuente.

## Veredicto

Ninguna app conocida modela que una cocción alimente varias comidas en varios días. Casi todas son un calendario o una lista de días con recetas sueltas en cada comida. Las pocas que manejan sobras lo hacen de tres formas, y ninguna es una tabla de celdas:

1. La sobra es una copia de la receta, ligada a la original, que se arrastra a otro día (Plan to Eat, PlateJar, EatLove).
2. La sobra es una regla que el generador aplica: "lo del domingo cubre los próximos tres días" (Eat This Much, PlateJoy).
3. Cocinar y comer son momentos distintos: un día se cocina y los otros se consume o se arma (MealPrepPro, Prep Dish, Meal Prep for Batch Cooking UK).

Samsung Food reemplazó su vista de calendario por una lista, con el calendario a un toque. La nota de versión se vio en un extracto del buscador, y el listado actual ya no la muestra.

## Qué hace cada app

| App | Vista principal | Tandas y sobras | Fuente |
| --- | --- | --- | --- |
| Mealime | Un conjunto de recetas de la semana, sin calendario. Un medidor dice cuánto se reaprovechan los ingredientes entre recetas. | No hay. Se suben las porciones para que sobre. | [foro](https://community.mealime.com/t/what-would-make-mealime-better-for-you-rocket/28/90), guía (sólo extracto) |
| Paprika | Calendario de mes, semana y día. Recetas arrastradas desde una barra lateral. Menús con "Día 1" a "Día 7" que se aplican desde una fecha. | No hay. Cada comida tiene su escala. | [comidas](https://www.paprikaapp.com/help/v4/mac/meals/), [menús](https://www.paprikaapp.com/help/v4/mac/menus/) |
| Plan to Eat | Semana o mes, con franjas por comida y una barra lateral con recetas, una cola ("Queue") y menús. | "Plan as Leftover" crea una copia bajo la original, con encabezado gris, que se arrastra a otro día. Un "Freezer" guarda lo que sobró. | [sobras](https://learn.plantoeat.com/doc/adding-leftovers-to-the-meal-planner), [planner](https://learn.plantoeat.com/doc/getting-started-using-the-meal-planner) |
| Eat This Much | Día con comidas apiladas, y semana en la app nueva. Genera el plan por metas de calorías. | Lo más completo: un patrón por comida dice para cuántos días se prepara, con una vista previa de cómo se consume. La propia ayuda admite que el conteo de días no es intuitivo, y los patrones no cruzan semanas. | [patrones](https://help.eatthismuch.com/help/how-do-i-automate-leftovers) |
| MealPrepPro | Calendario de día y semana. Se eligen los días en que se cocina. | El calendario muestra cuándo se prepara y cuándo se comen sobras. Cambiar una comida la cambia en todos los días donde aparece. | [App Store](https://apps.apple.com/us/app/-/id1249805978) |
| Samsung Food | Lista de días, con el calendario a un toque, y una cola de recetas. | No hay. | [App Store](https://apps.apple.com/us/app/-/id1133637674) |
| AnyList | Calendario de mes y semana, cola, recetas fijadas y plantillas de rotación. | Desde diciembre de 2025 se pueden agregar sobras. Cómo se ven no está documentado. | [notas de versión](https://help.anylist.com/articles/release-notes-anylist-dec-2025/) |
| Prepear | Calendario semanal con arrastre. | No hay. | [App Store](https://apps.apple.com/app/id1248495163) |
| PlateJoy | Menú semanal con cambios por plato. | Se configura cuántas recetas cocinar y cuán seguido se aceptan sobras. Fuentes de 2019 y 2020. | [reseña](https://www.garagegymreviews.com/platejoy-review) |
| Pestle | Los próximos catorce días en lista, con secciones por comida. | No hay. Se copian recetas a otros días. | [MacStories](https://www.macstories.net/reviews/pestle-1-2-the-macstories-review/) |
| Mela | El plan vive en el calendario del sistema, y un widget muestra la próxima comida. | No hay. | [Cult of Mac](https://www.cultofmac.com/reviews/mela-best-recipe-app-awesome-apps) |
| Notion y Todoist | Una base de recetas y otra del plan, vistas como tabla, tablero o calendario. Muchos usan un tablero con una columna por día. | No hay. | [Thomas Frank](https://thomasjfrank.com/docs/ultimate-brain/databases/meal-planner/), [Todoist](https://todoist.com/templates/meal-planning) |
| PlateJar | Siete cenas, con almuerzo opcional. | Una noche puede apuntar a una comida cocinada antes en la semana. | [App Store](https://apps.apple.com/app/id6788130096) |
| PrepWeek | Arranca por qué noches necesitan cena, no por recetas. | Tandas y sobras a propósito. | [App Store](https://apps.apple.com/app/id6770977472) |
| Prep Dish | Un día de prep que lava, corta y hace salsas, y días en que se termina cada plato. | La tanda es de bases, no de platos. | [prep day](https://prepdish.com/meal-planning/prep-day-tips/) (extracto) |
| Meal Prep for Batch Cooking UK | Una sesión de dos horas cocina bases, y en la semana se arman cinco comidas con ellas. | Guía de cocción con varios relojes, y de guardado y recalentado. | [App Store](https://apps.apple.com/us/app/-/id6751473821) |
| EatLove | Cada comida dice cuántas sobras deja, con un menú para cocinar en tanda. | Sobra como etiqueta. | [ayuda](https://intercom.help/eatlove/en/articles/2187020-how-can-i-manage-leftovers) |

Cooklist, Ollie y Sidekick no suman patrones nuevos: Cooklist parte de la despensa, Ollie arma el plan con IA, y Sidekick muestra el día.

## Patrones

| Patrón | Apps | A favor, para tandas y sobras | En contra |
| --- | --- | --- | --- |
| Grilla de calendario | Paprika, Plan to Eat, AnyList, Prepear | Toda la semana a la vista, y arrastrar entre celdas. | La cocción y lo que alimenta quedan en celdas sin vínculo visible. No entra en un teléfono. |
| Lista de días | Pestle, Samsung Food | Se lee bien en el teléfono, con hoy arriba. | Igual de ciega al vínculo entre cocción y platos. |
| Plan por receta, sin días | Mealime, las colas de Plan to Eat y AnyList | Contesta "qué cocino esta semana" y arma la compra. | No dice cuándo se come cada cosa. |
| Sobra como copia ligada | Plan to Eat, PlateJar, EatLove | El consumo es un objeto marcado y movible. | No se ve cuántos platos quedan, y se arma a mano. |
| Sobra como regla | Eat This Much, PlateJoy | El usuario dice la intención y el sistema reparte. | Rígido y difícil de entender. |
| Comida que ocupa varios días | MealPrepPro | Una cocción es un objeto con un tramo de días, lo más cercano a "6 platos en 3 días". | Poco documentado. |
| Cocinar separado de comer | Prep Dish, Batch Cooking UK, PrepWeek | Separa cuándo cocino de cuándo como. | Pensado para una sola sesión por semana. |
| La próxima comida | Mela, Sidekick | Lo del día a día, sin decisiones. | No sirve para planificar. |

## Fuentes que no se pudieron leer

Los casos de estudio de uxdesign.cc, UX Planet y Medium, la ayuda de That Clean Life, la guía y el listado de Mealime, y el blog de Plan to Eat sobre sobras devolvieron 403, 402 o 404. Lo que viene de ellos se tomó del extracto del buscador. No se encontró un artículo de Nielsen Norman Group sobre calendario contra lista. Un estudio de UCL encontró que la grilla es más rápida para ubicar un día, pero la diferencia desaparece si la lista resalta los días ([pdf](https://discovery.ucl.ac.uk/id/eprint/1408077/1/Revised%20Aug%202013.pdf), sólo el extracto).

## Qué sale para Comidainas

La grilla pone en el centro la comida, una celda por almuerzo y por cena. En Comidainas el objeto central es la cocción: produce platos, dura unos días y alimenta varias comidas. Las celdas cortan ese vínculo, y por eso ninguna forma de dibujarlas convenció.

Además, el reparto de platos ya es automático (`A15`, repartir sin desperdicio). El owner casi nunca ubica un plato a mano: decide qué cocina y cuándo, y marca excepciones (como afuera, somos tres). Una vista de la semana no necesita una celda editable por comida. Necesita mostrar las cocciones, a dónde va cada una, lo que falta y las excepciones.

Tres direcciones, de la más apoyada en lo que hacen otras apps a la más nueva:

| Dirección | Cómo se ve | De dónde viene | Riesgo |
| --- | --- | --- | --- |
| Cocciones con sus comidas | Arriba, "esta semana cocinás": una card por cocción con el día, los platos que rinde y a qué comidas va cada uno. Abajo, una agenda corta de días que sólo nombra de qué cocción sale cada comida, y marca lo que falta. | Cola de Plan to Eat y AnyList, copia ligada, cocinar separado de comer | La agenda de abajo puede volver a ser la tabla en otra forma. |
| Línea de tiempo de tandas | Una fila por cocción, con una barra desde el día que se cocina hasta el último día que se come, y una marca por cada comida que alimenta. Lo que se tira se ve al final de la barra. Debajo, una fila de huecos sin plato. | MealPrepPro y la vista previa de Eat This Much | Ninguna app lo hace. En el teléfono la barra de siete días queda chica. |
| Agenda de días con el origen | Una lista vertical de días, como Hoy repetido. Cada comida dice de dónde viene ("tarta del lunes, 2 de 6"), y el día de cocción dice qué produce. | Pestle, Samsung Food, la app de Plan to Eat | Es la más conocida, pero muestra poco de la semana a la vez en la compu. |

La sesión recomienda mockear las dos primeras como pantallas de Semana alternativas, y usar la tercera como la Semana del teléfono de cualquiera de las dos.
