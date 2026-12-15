---
id: A6
from: [O7]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A6 Los días de compra salen de cubrir ventanas de frescura con el mínimo de idas

Cada ingrediente de cada cocción tiene una ventana de compra: desde `cocción − días que dura + 1` hasta el día de la cocción. Elegir los días de compra es cubrir todas las ventanas con la menor cantidad de días. El algoritmo goloso que ordena las ventanas por su fin y elige el último día posible es óptimo, y respeta los días en que el owner no puede ir.

## Context

`O7` pide el mínimo de idas, no días fijos.

## Options

- Días fijos configurables (el primer mock): simple, no minimiza nada.
- Cobertura golosa de intervalos: óptima para un local, lineal en la cantidad de ítems. Elegida.
- Optimización con precios y varios locales: es el problema de `A7` (precios, locales y descuentos), más difícil, y llega después.

## Consequences

Cuando entren los precios (`A7`), el mínimo de idas deja de ser el único criterio. Se deshace si el owner prefiere días fijos en la práctica.
