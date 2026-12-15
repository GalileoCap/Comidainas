---
id: A10
from: [O5]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md, docs/research/nutricion.md]
proven_by: [unproven]
supersedes: []
---

# A10 La nutrición se mide por grupos de alimentos y frecuencias, con un subconjunto de USDA FoodData Central

Cada ingrediente del catálogo lleva grupo, subgrupo de verdura, estado (crudo, cocido, seco), gramos por unidad, si es ultraprocesado, y un id de tabla que completa proteína, fibra, kcal y sodio. Las metas semanales salen de la tabla de `docs/research/nutricion.md`, cada una con su fuente y su nivel de evidencia. La app empaqueta un subconjunto curado de FDC, con nombres en español.

## Context

El owner pidió basar la nutrición en evidencia (`O5`). La investigación encontró que las métricas por grupo y frecuencia tienen evidencia fuerte o moderada y son baratas de cargar. El color como regla tiene evidencia débil, y crudo o cocido no tiene meta propia, aunque el estado hace falta para elegir la fila de la tabla.

## Options

- Micronutrientes completos: precisos, pero cargar y mantener cuesta mucho, y para un adulto sano no cambian las decisiones de la semana.
- Grupos y frecuencias con cuatro nutrientes de tabla: elegida.
- ARGENFOODS como fuente principal: es la única tabla argentina, pero está en PDF y sin licencia publicada.

## Consequences

Los números son por plato comido, no por cocción. Sin desayuno ni merienda en el calendario, fruta y lácteos quedan subcontados. Se deshace si el owner quiere micronutrientes o si la UNLu permite usar ARGENFOODS.
