---
id: A18
from: [O4, O1, O2, O3, O9]
source: owner
status: validated 2026-12-15
kind: behaviour
implemented_by: [docs/implementacion.md]
proven_by: [unproven]
supersedes: []
---

# A18 La primera versión implementa lo que muestra el mock G, y arranca sin recetas

La primera versión real tiene todo lo que muestra `mocks/g-flujos.html`: Hoy con el modo cocina, la Semana como lista de días con sus cocciones y comidas, Completar con el recomendador, Recetas con formulario y editor de texto, compras por día, exportar e importar, y offline. La primera vez arranca sin recetas.

## Context

El owner dio el mock G por suficiente y pidió implementarlo. `docs/design.md` ponía el recomendador en la fase 2 y el orden de cocina en la fase 3. El owner eligió todo lo de G en la primera versión, y que la app arranque vacía hasta que se arme un set base de recetas reales.

## Options

- Todo lo de G: lo que el owner iteró, con el recomendador y el modo cocina. Elegida por el owner.
- Sólo la fase 1 de `docs/design.md`: llega antes, pero la Semana pierde Completar y Hoy pierde el modo cocina.

## Consequences

La primera versión tarda más que la fase 1 sola. Las vistas alternativas de la Semana (línea de tiempo, agenda y tabla) quedan en el mock. Las metas de variedad, los gustos y los días sin cocinar entran con el recomendador. El set base de recetas reales queda pendiente.
