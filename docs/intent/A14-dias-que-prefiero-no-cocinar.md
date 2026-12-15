---
id: A14
from: [O1]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A14 El owner marca días en que prefiere no cocinar, y el recomendador los evita

En palabras del owner: "Por ahora todos los días puedo cocinar y no hay un tiempo máximo. Pero sí hay días que prefiero no cocinar (ej: porque tengo actividades)". Es una preferencia: el recomendador resta puntaje a cocinar ese día, y el owner puede igual agregar una cocción a mano.

## Consequences

Un tiempo máximo por día queda fuera hasta que el owner lo pida.
