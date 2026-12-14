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
| 7 | Cargar una receta | Nueva receta, pegar el texto y guardar |

En el teléfono, la Semana pasa a una lista por día con los mismos menús, que se abren desde abajo. Recetas muestra la lista o la receta, y el modo cocina pone los utensilios y los ingredientes debajo de los pasos.
