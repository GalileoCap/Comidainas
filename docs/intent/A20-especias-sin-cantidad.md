---
id: A20
from: [O2]
source: owner
status: validated 2026-12-15
kind: behaviour
implemented_by: [src/core/model.ts, src/core/shopping.ts]
proven_by: [src/core/shopping.test.ts]
supersedes: []
---

# A20 Las especias no tienen cantidad ni vencimiento, y no entran en las compras

Un ingrediente es algo que se compra, con su unidad y los días que dura desde que se compra, o una especia, que se usa a gusto. Una receta lista sus especias con "a gusto", el modo cocina también, y la lista de compras no las trae.

## Context

El owner cargó provenzal y pimentón con una unidad y 31 días, porque el formulario lo pedía, y pidió poder tener especias sin unidad ni vencimiento.

## Options

- Una especia como ingrediente con unidad vacía: deja estados sin sentido, como una especia que vence.
- Dos clases de ingrediente: elegida. El tipo no deja cargar una cantidad ni un vencimiento a una especia.

## Consequences

Las especias que se acaban no aparecen en ninguna compra: reponerlas queda a cargo del owner hasta que haya un inventario de alacena. Un archivo exportado antes no dice la clase, y todos sus ingredientes se leen como cosas que se compran. En Configuración se cambia la clase de cada ingrediente.
