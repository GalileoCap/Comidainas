---
id: A30
from: [O5]
source: session
status: decided 2026-12-15
kind: behaviour
implemented_by: [scripts/fdc/table.py, scripts/fdc/foods.tsv, scripts/fdc/fiber.tsv, generated/fdc-foods.json, src/core/composition.ts, src/core/nutrition.ts, src/components/settings/nutrition-fields.tsx, src/components/week/nutrition.tsx]
proven_by: [src/core/composition.test.ts, src/core/nutrition.test.ts, src/core/document.test.ts]
supersedes: []
---

# A30 Fibra, proteína, energía y sodio salen de una tabla de USDA FoodData Central que cada ingrediente elige

La app trae una tabla de 458 alimentos y 552 filas de USDA FoodData Central, SR Legacy, con nombres en español y cuatro nutrientes por 100 g. Cada fila es un alimento en un estado: peso en crudo, peso cocido o peso en seco. En Configuración, cada ingrediente busca su fila. Al elegirla, el ingrediente copia sus números, su estado, su grupo y su color de verdura. La Semana suma fibra, proteína, energía y sodio del plato del owner, y nombra los ingredientes sin fila. Una legumbre o un cereal pesados en seco cuentan 2,5 veces su peso para los grupos, porque las metas y los 50 g de "comida de" son pesos cocidos.

## Context

Es la tanda 4b de `docs/plan-nutricion.md`, que sigue a `A29` (un plato del owner por comida en casa). `A10` eligió FDC porque es de dominio público.

## Options

- Foundation Foods: es más nueva, pero de sus 424 alimentos sólo 234 tienen fibra y 95 tienen kcal. SR Legacy tiene los cuatro nutrientes en casi todas, y es la elegida.
- Guardar sólo el id de la fila y leer la tabla en la Semana: la Semana tendría que cargarla en diferido. Se eligió copiar los números al ingrediente, así la Semana sigue pura y sincrónica, la tabla viaja sólo en el chunk de Configuración, y un producto envasado puede cargarlos desde la etiqueta más adelante.
- Pedir el estado aparte de la fila: se eligió que la fila lo traiga, porque cada estado tiene sus propios números.

## Consequences

El JS inicial no crece por la tabla: pesa 11 kB con gzip y va con Configuración. La fibra tiene meta de 175 g por semana y el sodio de 14 g, para el día entero, aunque sólo cuentan el almuerzo y la cena. Proteína y energía se muestran sin meta hasta 4c (proteína por peso). La pasta fresca y el tempeh, que SR Legacy trae sin fibra, la toman de Matvaretabellen, la tabla noruega, que es CC BY 4.0. Configuración muestra la fuente al lado de la fibra. ARGENFOODS no sirvió, porque su fila de tallarines frescos tampoco trae fibra. Cuando FDC pesa una pieza del alimento (una papa mediana, un atado, un filete), la fila la trae, y Configuración ofrece sus gramos como los de una unidad. El owner los acepta con un toque, porque su unidad puede ser otra pieza.
