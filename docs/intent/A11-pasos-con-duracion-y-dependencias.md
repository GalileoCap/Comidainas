---
id: A11
from: [O9]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A11 Cada paso tiene minutos, atención y de qué pasos depende, y el día se ordena con un solo cocinero

Un paso es activo (ocupa las manos: picar, rebozar) o pasivo (corre solo: hervir, hornear, remojar). Depende por defecto del paso anterior, y el owner lo desmarca cuando se puede hacer en paralelo. Para cada día, los pasos de todas sus cocciones se ordenan así: los pasivos arrancan apenas están listos, y el cocinero toma el paso activo listo con el camino restante más largo.

## Context

`O9` pide saber cuánto lleva y qué se puede paralelizar. "Hervir huevo mientras pico cebolla" es un pasivo junto a un activo.

## Options

- Sólo minutos por receta: no dice nada de paralelismo.
- Pasos con dependencias y ordenamiento por lista con un cocinero: elegida. No es óptimo en todos los casos, pero es instantáneo y casi siempre da el mínimo con recetas caseras.
- Optimización exacta: el problema general es NP-difícil y no se justifica.

## Consequences

Cargar una receta pide minutos y atención por paso. Las dependencias por defecto (secuencial) hacen que una receta sin editar dé la suma de sus pasos.
