---
id: A32
from: [O5]
source: owner
status: decided 2026-12-15
kind: behaviour
implemented_by: [src/core/nutrition.ts, src/components/week/nutrition.tsx]
proven_by: [src/core/nutrition.test.ts]
supersedes: []
---

# A32 Las metas de la semana son para las comidas que se cuentan, y se pueden ver sin escalar

En palabras del owner: "Estoy de acuerdo con que las metas se ajusten a las comidas contadas (por default). Pero igual quiero poder elegir ver el análisis sin escalar".

Las metas de las guías son para todos los almuerzos y cenas de la semana, 14. Escaladas, cada meta, mínima o máxima, se multiplica por las comidas contadas sobre 14 y se redondea a un decimal. La proporción de cereales integrales no se escala, porque ya es una proporción. La Semana empieza escalada y tiene dos opciones: "Para N comidas contadas" y "Para la semana entera". Completar usa las metas escaladas.

## Context

Una comida afuera o sin nada servido no suma, pero la meta la seguía pidiendo. Con el domingo vacío y una cena afuera, la semana del owner contaba 11 comidas contra metas de 14.

## Options

- Escalar sólo las mínimas: una máxima, como la del huevo, también vale para lo que no se sabe.
- Escalar mínimas y máximas: elegida.
- Escalar la fibra y el sodio además por la parte del día que son el almuerzo y la cena: no hay un número con evidencia para esa parte. La sección sigue avisando que sólo cuentan el almuerzo y la cena.

## Consequences

Una meta escalada puede tener decimales, como "al menos 2,4 comidas". La elección de escala no se guarda: al abrir la Semana vuelve a escalada.
