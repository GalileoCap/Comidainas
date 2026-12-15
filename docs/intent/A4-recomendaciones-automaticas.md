---
id: A4
from: [O1, O5, O6, O8]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A4 Un recomendador propone la semana y el owner la corrige

En palabras del owner: "Todo esto debería influenciar un sistema de recomendaciones automáticas". La nutrición, las preferencias, la variedad y luego los precios puntúan las cocciones candidatas, y el recomendador llena los huecos de la semana.

## Context

Decidir cada comida a mano es lo que `G1` (menos tiempo y decisiones) quiere sacar.

## Consequences

Las reglas y puntajes tienen que ser explicables: cada propuesta dice por qué la eligió. Se deshace si el owner corrige más de lo que acepta.
