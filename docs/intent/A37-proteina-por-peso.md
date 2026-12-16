---
id: A37
from: [O5, O11]
source: session
status: decided 2026-12-16
kind: behaviour
implemented_by: [src/core/model.ts, src/core/decode-people.ts, src/core/settings.ts, src/core/metrics.ts, src/core/nutrition.ts, src/components/settings/people.tsx, src/views/settings.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A37 Con el peso de cada persona, la proteína tiene meta: 0,8 g por kg por día

Es la tanda 4c de `docs/plan-nutricion.md`, que el owner pidió hacer el 2026-12-16.

- Configuración carga el peso en kg de cada una de las dos personas. Vacío o 0 es sin peso.
- Con peso, la proteína de la semana pide al menos 0,8 g por kg por día, por 7 días. Con 70 kg son 392 g. La meta se escala a las comidas contadas como las demás (`A32`, metas escaladas).
- Sin peso, la proteína sigue sin meta y sólo muestra el número.
- La fuente es EFSA 2012, que da 0,83 g/kg. Se redondea a 0,8, como la sección 5 de `docs/research/nutricion.md`.
- El peso va en el archivo exportado. Un archivo de antes se lee sin peso.

## Context

La investigación (sección 2, "Proteína, en detalle") concluye que el mínimo tiene evidencia fuerte y que no hace falta una meta por comida. En Argentina, el riesgo común es comer poca verdura y legumbre, no poca proteína.

## Options

- La meta en g/kg, con el valor dividido por el peso: el resto de las métricas muestra gramos contra una meta en gramos, y la barra es la misma. Se eligió dejar todo en gramos y decir los kg en la fuente.
- 1,2 a 1,6 g/kg, de la DGA 2025-2030: sin consenso para adultos que no entrenan. Se descartó.
- Una meta por comida: evidencia débil. Se descartó.

## Consequences

- Sólo se cuentan almuerzo y cena. Una semana que llega a la meta con esas comidas la cumple aunque el desayuno sume más.
- Completar suma puntaje a una receta que acerca la proteína a su meta, como con las demás metas mínimas.
