---
id: A27
from: [O1]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/recommend.ts]
proven_by: [src/core/recommend.test.ts]
supersedes: []
---

# A27 Completar llena toda comida que una receta pueda cubrir, y tirar un plato pesa como dejar de comer cinco

Completar sigue proponiendo mientras quede una comida corta y alguna receta le dé un plato. El puntaje ordena las candidatas, pero ya no frena: la mejor llena el hueco aunque puntúe bajo, y sus razones dicen lo que cuesta ("se tirarían 2", "pasa Carnes ≤ 2"). Cada plato que se tiraría resta lo que suman cinco platos comidos, así que una tanda chica que no tira nada le gana a una más grande que cubre más.

## Context

El owner vio que Completar dejaba la cena del domingo con un plato de menos y que proponía tandas que tiraban platos. Las dos cosas venían del puntaje. La última comida corta sólo la cubría una receta repetida o de una categoría ya usada, puntuaba debajo de cero y Completar paraba ahí. Y un plato tirado restaba apenas más de lo que sumaba uno comido, así que doblar una receta convenía aunque tirara.

## Options

- Bajar las penalidades de repetir y de categoría: el hueco vuelve en cuanto el recetario es chico.
- Que el puntaje no frene y que tirar pese más: elegida. El owner ve la propuesta con sus razones y la cambia con "Otra" o la quita.
- Optimizar la semana entera en vez de ir de a una cocción: más justo, pero ya no es instantáneo ni se explica por propuesta.

## Consequences

Completar puede proponer una receta repetida o una que pasa una meta máxima cuando no hay otra que cubra la comida, y lo dice en sus razones. Una tanda que cae al final de la semana puede llenar comidas de la semana siguiente, que no cuentan como tiradas.
