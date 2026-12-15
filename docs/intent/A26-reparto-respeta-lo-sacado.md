---
id: A26
from: [O1]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/share.ts, src/core/edits.ts, src/components/week/menus.tsx]
proven_by: [src/core/share.test.ts]
supersedes: []
---

# A26 El reparto no reubica lo que el owner sacó de una comida, y llena las comidas vacías

Sacar un plato de una comida a mano deja sus platos sin asignar: el reparto automático ya no los manda a otra comida, hasta que el owner pide "Reparto automático" en el menú de esa cocción. Una comida elegida a mano conserva lo que tiene, pero si queda vacía vuelve al reparto y recibe la próxima cocción como cualquier otra.

## Context

El owner vio dos cosas el 2026-12-15. Sacó el almuerzo del miércoles y el mismo plato apareció en la cena, que estaba vacía. Y una cocción nueva del miércoles fue a las comidas del jueves con las del miércoles vacías: esas comidas habían quedado marcadas a mano y sin nada, y el reparto las salteaba.

## Options

- Marcar a mano sólo la comida, como antes: los platos sacados vuelven a repartirse, y una comida vacía queda fuera del reparto sin que se vea.
- Que la comida recuerde qué cocciones no quiere: los platos sacados igual irían a la cena.
- Marcar la cocción: elegida. Lo que el owner sacó queda donde lo dejó, y la comida vacía no queda trabada.

## Consequences

Una cocción marcada tampoco reparte platos nuevos si se le sube la cantidad, hasta pedir el reparto automático. Un plan guardado con comidas vacías marcadas a mano se arregla solo en el próximo cambio.
