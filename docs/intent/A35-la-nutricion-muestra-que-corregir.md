---
id: A35
from: [O5, O11]
source: owner
status: decided 2026-12-16
kind: behaviour
implemented_by: [src/core/metrics.ts, src/core/nutrition.ts, src/core/nutrition-fixes.ts, src/components/week/nutrition.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A35 La nutrición de la semana muestra qué falta o sobra, para los dos, y qué receta lo corrige

La sección de la Semana muestra a las dos personas lado a lado. Cada métrica es una barra por persona: verde si se cumple y roja si falta o sobra, con la palabra "Bien", "Falta" o "Sobra".

- El orden: primero "Para corregir", las métricas que alguno no cumple. Después "Cumplido", y al final "Sin meta", que muestra sólo el valor.
- Las correcciones: debajo de una métrica que no se cumple van las recetas que la corrigen.
  - Si falta, dice "Sumá" y nombra las tres recetas del recetario cuyo plato trae más de eso. A quien no come carne no se le propone una receta con carne.
  - Si sobra, dice "Sacá" y nombra las tres recetas de la semana que más aportaron: lo de un plato por las comidas en que estuvo.
  - Si las dos personas tienen las mismas recetas, van en una línea. Si no, cada línea dice de quién es.
- Los números: el valor, la meta y la fuente con su evidencia quedan detrás de un signo de pregunta al lado del nombre. La barra los muestra también al pasar el mouse.
- Las notas: quedan sólo las que piden hacer algo o avisan un riesgo. Son la carne en una comida de quien no la come, la B12, los alimentos sin datos y los sin fila de la tabla.

## Context

El owner, el 2026-12-16, sobre la lista anterior (`A29`, nutrición de la semana):

- Los textos que explicaban las metas y qué se cuenta no servían.
- La fuente tenía menos prioridad que el resto.
- Lo que falta o sobra tenía que ir primero y apuntar a las recetas que lo corrigen.
- La sección tenía que ser más visual: le importa "cumplido vs falta/excede" y cómo solucionarlo, no "497 g, al menos 255".

## Options

- Una tarjeta por persona, una abajo de la otra: obliga a bajar para comparar. Se descartó.
- Elegir la persona con un botón, como estaba: no deja ver la diferencia entre los dos, que `O11` pide.
- Una fila por métrica con una barra por persona: elegida.
- Proponer agregar la receta con un botón: queda para después, porque el reparto decide dónde va cada plato y Completar ya propone.

## Consequences

- La barra se llena hasta la meta. Una métrica con máximo se llena en verde mientras no lo pasa, y en rojo cuando lo pasa.
- Las recetas que se proponen no miran si la semana tiene lugar para ellas, ni si se repiten.
- Lo que sobra sólo nombra las recetas de las comidas contadas de esa persona.
- Las métricas sin meta, como la proteína y la energía, siguen mostrando su número, porque no tienen otra cosa que mostrar.
