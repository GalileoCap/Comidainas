---
id: A41
from: [O5, O1]
source: session
status: decided 2026-12-17
kind: behaviour
implemented_by: [src/core/recommend.ts, src/components/editor/fields.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A41 Completar propone un acompañamiento cuando falta verdura

Pedido por el owner el 2026-12-17, desde lo que `A31` dejó para después.

Después de llenar las comidas, mientras a la semana de alguno de los dos le falta verdura, Completar suma una cocción de una receta marcada "Suele acompañar". Elige la receta y el día que más verdura suman, y entre dos que suman lo mismo, la que la semana todavía no cocina. El reparto la sirve al lado de los platos, como cualquier acompañamiento. Propone una por vuelta, siete como mucho, y para cuando la meta se cumple o ninguna suma. Un acompañamiento sin verdura no se propone.

## Context

`A31` decía que Completar no propone las recetas que suelen acompañar, porque no llenan comidas. Entonces la ensalada había que agregarla a mano, aunque el panel avisara que faltaba verdura.

## Options

- Proponerla dentro del puntaje de los platos: un acompañamiento no cubre platos, así que ese puntaje nunca lo elige.
- Una vuelta aparte, después de los platos, medida sólo por la verdura que suma. Es la elegida: no cambia cómo se llenan las comidas.

## Consequences

Completar se ofrece también cuando no hay huecos pero falta verdura y existe alguna receta que acompaña. La frase de `A31` "Completar no la propone" vale ahora sólo para llenar comidas.
