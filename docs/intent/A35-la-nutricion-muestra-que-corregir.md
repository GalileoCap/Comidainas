---
id: A35
from: [O5, O11]
source: owner
status: decided 2026-12-16
kind: behaviour
implemented_by: [src/core/recommend.ts, src/core/edits.ts, src/core/metrics.ts, src/core/nutrition.ts, src/core/nutrition-fixes.ts, src/components/week/nutrition.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A35 La nutrición de la semana muestra qué falta o sobra, para los dos, y qué receta lo corrige

La sección de la Semana muestra a las dos personas lado a lado. Cada métrica es una barra por persona: verde si se cumple y roja si falta o sobra, con la palabra "Bien", "Falta" o "Sobra".

- El orden: primero "Para corregir", las métricas que alguno no cumple. Después "Cumplido", y al final "Sin meta", que muestra sólo el valor. Los dos últimos grupos arrancan cerrados y se abren con un toque.
- Las correcciones: debajo de una métrica que no se cumple van las recetas que la corrigen.
  - Si falta, dice "Sumá" y nombra las tres recetas del recetario cuyo plato trae más de eso.
    - A quien no come carne no se le propone una receta con carne.
    - Una receta que la semana ya cocina va al final, porque se repetiría. No se saca: con un recetario chico, cocinarla otra vez es lo que corrige.
    - Sólo nombra las que tienen lugar en la semana después de hoy: un hueco para un plato, o una comida con platos y sin acompañamiento para un acompañamiento. La cuenta respeta la carne y la vianda como el reparto, sin simular la semana.
    - Si las que lo traen no tienen lugar, lo dice.
  - Si sobra, dice "Sacá" y nombra las tres recetas de la semana que más aportaron: lo de un plato por las comidas en que estuvo.
  - Si las dos personas tienen las mismas recetas, van en una línea. Si no, cada línea dice de quién es.
  - Tocar una receta de "Sumá" la propone en la semana, como lo haría Completar. Un plato va al día después de hoy donde Completar le da más puntaje. Un acompañamiento va al día en que acompaña más platos. Si la semana no tiene lugar, lo avisa.
  - Tocar una receta de "Sacá" saca de la semana una cocción suya que todavía no se cocinó, de hoy en adelante: la que sirve más platos. Sus comidas quedan con lugar para Completar. Una receta con todas sus cocciones hechas se muestra apagada y no se toca.
- Los números: el valor, la meta y la fuente con su evidencia quedan detrás de un signo de pregunta al lado del nombre. La barra los muestra también al pasar el mouse.
- Las notas: quedan sólo las que piden hacer algo o avisan un riesgo. Son la carne en una comida de quien no la come, los alimentos sin datos y los sin fila de la tabla.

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
- "Sumá" que agregue la cocción ya aceptada: se descartó. Queda como propuesta, que se acepta o se cambia como las de Completar.

## Consequences

- La barra se llena hasta la meta. Una métrica con máximo se llena en verde mientras no lo pasa, y en rojo cuando lo pasa.
- El lugar de "Sumá" es una cuenta rápida: una receta con lugar puede no llevarse puntaje de Completar en ningún día, y entonces el toque avisa que no entra.
- Lo que sobra sólo nombra las recetas de las comidas contadas de esa persona.
- Las métricas sin meta, como la proteína y la energía, siguen mostrando su número, porque no tienen otra cosa que mostrar.
