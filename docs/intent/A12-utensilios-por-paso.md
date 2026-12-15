---
id: A12
from: [O10]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A12 Cada paso lista sus utensilios, y el orden del día los trata como recursos

Un catálogo de utensilios con cuántos hay de cada uno (2 ollas, 1 sartén). Cada paso nombra los que usa. El día muestra la lista de utensilios a tener limpios y a lavar después. El ordenamiento de `A11` (pasos con duración y dependencias) no pone dos pasos simultáneos sobre más unidades de un utensilio de las que hay.

## Consequences

Un paso más para cargar por receta. Se deshace si el owner no usa la lista.
