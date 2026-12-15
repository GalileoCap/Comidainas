---
id: A24
from: [O10]
source: owner
status: validated 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/kitchen.ts, src/core/document.ts, src/components/settings/kitchen.tsx]
proven_by: [unproven]
supersedes: [A12]
---

# A24 Cada paso lista sus utensilios, y hay uno de cada uno

El catálogo de utensilios es una lista de nombres, sin cantidad. Cada paso nombra los que usa, el día muestra los que hay que tener limpios y lavar después, y el orden del día (`A11`, pasos con duración y dependencias) no pone a la vez dos pasos que usan el mismo utensilio.

## Context

Revisando el catálogo, el owner pidió sacar la cantidad: sólo le importa si un utensilio hace falta o no. Reemplaza a `A12`, que contaba unidades de cada utensilio. También cambia la parte de utensilios de `A21` (Configuración): ya no dice cuántos hay.

## Options

- Seguir contando unidades: dos sartenes dejan dos pasos a la vez. El owner no quiere cargar cuántos tiene.
- Uno de cada uno: elegida. Dos pasos con el mismo utensilio van uno detrás del otro, aunque haya dos.
- Que los utensilios no ordenen los pasos: se pierde que el día no ponga dos cosas en la misma olla.

## Consequences

Un archivo exportado con cantidades se lee igual y se queda con los nombres. Quien tenga dos de algo ve un día un poco más largo de lo que tarda.
