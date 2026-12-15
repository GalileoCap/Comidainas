---
id: A19
from: [O3, O7]
source: session
status: validated 2026-12-15
kind: behaviour
implemented_by: [src/core/kitchen.ts, src/core/shopping.ts]
proven_by: [src/core/shopping.test.ts]
supersedes: []
---

# A19 Un paso adelantable se hace en la cocción anterior dentro de su ventana

Un paso dice desde cuántos días antes de su cocción se puede hacer, en días, semanas o meses, y si tiene que estar hecho antes de ese día ("No el mismo día", como un remojo). El paso va al último día de esa ventana, anterior a la cocción, en que ya se cocina otra cosa, así su prep se suma a esa sesión. Si no hay ninguno, va lo más tarde que deja la ventana: el día de la cocción, o el día antes si no puede ser el mismo día. Nunca va antes que un paso del que depende. La compra de sus ingredientes se adelanta a ese día.

## Context

El paso decía cuántos días antes "se puede hacer", y la app lo ponía siempre esa cantidad de días antes. El owner cargó huevo duro a 10 días y verduras picadas a 31, pensando en hasta cuándo se puede, y pidió que algo que se congela pueda esperar meses. Con la regla vieja el huevo se compraba y se hervía diez días antes.

## Options

- Un número exacto de días antes: lo que había. Sirve para un remojo, no para lo que se puede hacer cuando convenga.
- Una ventana que la app ubica en la cocción anterior: elegida. Junta la prep con otra sesión de cocina, que es para lo que se adelanta, y con meses cubre lo que se congela.
- Un stock de preparaciones en el freezer, que se hacen una vez y sirven a varias cocciones: es el Freezer del carril final de `docs/design.md`, más grande que este pedido.

## Consequences

Un archivo exportado antes tiene `aheadDays: N`, y se lee como una ventana de 0 a N días. El mismo paso puede cambiar de día cuando se agrega o se saca otra cocción de la semana. Un remojo de "1 día antes" se escribe con "No el mismo día".
