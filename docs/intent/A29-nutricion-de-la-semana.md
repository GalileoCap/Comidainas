---
id: A29
from: [O5]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/metrics.ts, src/core/nutrition.ts, src/core/recommend.ts, src/components/week/nutrition.tsx, src/components/settings/nutrition-fields.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A29 La Semana mide la nutrición de un plato tuyo por comida en casa, y Completar la usa

Cada ingrediente que se compra lleva, cargado en Configuración, su grupo de alimentos, su color si es verdura, los gramos de una unidad y si es ultraprocesado. La Semana muestra debajo de los días las métricas de `docs/research/nutricion.md`, sección 5. Cada una dice su valor, su meta y su fuente con el nivel de evidencia. Se mide un plato tuyo por cada comida en casa, el promedio de lo que se sirve en ella. Completar suma un poco por cada meta mínima sin cumplir que la candidata sube, y resta por cada máxima que pasa.

## Context

`A10` eligió medir por grupos de alimentos. Es la primera tanda de la fase 4 (`docs/plan-nutricion.md`). Todavía no tiene la tabla de composición ni el estado crudo o cocido.

## Options

- Medir para todos los que comen: el plan no sabe quién come qué plato, y las metas son para un adulto.
- Un plato del owner por comida: elegida.
- Un cajón al costado de la Semana, como el de recetas: no entra en el teléfono. Va en una sección debajo de los días.

## Consequences

Las comidas afuera y los pedidos no suman, y la sección dice cuántas hubo. Un ingrediente sin grupo, o sin gramos para su unidad, no suma, y la sección lo nombra. Una comida cuenta como de legumbre, pescado o carne cuando el plato trae 50 g o más del grupo. Con la legumbre pesada seca ese umbral es exigente, hasta que la tanda 4b sume el estado. Fruta y lácteos quedan subcontados sin desayuno ni merienda: fruta se muestra sin meta y lácteos no se muestran. Una meta nutricional pesa la mitad que una de variedad, porque las de variedad las pone el owner.
