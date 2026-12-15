---
id: A16
from: [O4, O1, O2, O3]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/flujos.md, mocks/g-flujos.html]
proven_by: [unproven]
supersedes: []
---

# A16 La UI se diseña desde las acciones principales, con el mock G como base

El owner pidió que el diseño parta de las acciones principales, con el flujo de cada una lo más simple posible. `docs/flujos.md` las lista con su frecuencia y su meta de pasos. El mock G (`mocks/g-flujos.html`) sale de ahí, y el owner lo eligió como base para iterar: "Me va gustando más, sirve como base para iterar".

## Context

Antes hubo seis mocks. A, B y C se leían como hechos por una IA (paleta crema, emojis, píldoras, texto verborrágico, muchos botones). D, E y F escapaban de eso con estéticas extremas, y el owner los encontró feos y difíciles de usar.

## Consequences

Hoy alcanza para lo de todos los días, la Semana es para planificar, y cada pantalla tiene una sola acción principal visible. Un cambio de UI se mide contra la meta de pasos de `docs/flujos.md`.
