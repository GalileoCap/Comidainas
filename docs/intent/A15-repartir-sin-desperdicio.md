---
id: A15
from: [O1, O6]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A15 Repartir platos y proponer cocciones minimizan lo que se tira

El owner eligió "que no se tire nada" para el desempate entre tandas. Repartir recorre las comidas en orden y sirve la tanda que vence primero: con un plato por persona y tandas que vencen en días, eso come la mayor cantidad de platos posible. El desperdicio que queda viene de cocinar de más, así que el recomendador simula el reparto completo con cada candidata y resta los platos que se perderían.

## Context

La pregunta original tenía un ejemplo mal armado por la sesión (9 platos para 6 comidas). La respuesta del owner igual define el criterio.

## Consequences

Entre dos tandas que vencen el mismo día el orden no cambia cuánto se come. Se desempata por la más chica, para que una tanda pequeña no quede a medias.
