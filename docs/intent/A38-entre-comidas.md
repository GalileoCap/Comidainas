---
id: A38
from: [O5, O11, O2]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [src/core/snack-cookings.ts, src/core/recommend.ts, src/components/week/day-row.tsx, src/core/model.ts, src/core/nutrition-fixes.ts, src/components/week/nutrition.tsx, src/core/snacks.ts, src/core/decode-snacks.ts, src/core/document.ts, src/core/settings.ts, src/core/metrics.ts, src/core/nutrition.ts, src/core/shopping.ts, src/core/recipes.ts, src/components/snacks.tsx, src/components/settings/people.tsx, src/components/today/snacks-card.tsx, src/components/editor/fields.tsx, src/components/shopping-list.tsx, src/views/settings.tsx, src/views/today.tsx]
proven_by: [src/core/nutrition.test.ts, src/core/shopping.test.ts, src/core/recommend.test.ts]
supersedes: []
---

# A38 Cada persona tiene lo que come entre comidas, que cuenta en su nutrición y entra en las compras

Es la primera parte de la tanda 4e de `docs/plan-nutricion.md`. El owner la pidió el 2026-12-16 y aprobó la maqueta el 2026-12-17.

- Lo habitual: en Configuración, pestaña Personas, cada persona tiene una línea por cosa con los días de la semana en que la come (`A40`, Configuración sin explicaciones).
  - Un cambio rige de hoy en adelante: un día pasado que seguía lo habitual guarda el de antes, como las comidas.
- Lo de un día: cada día de la Semana tiene la línea de entre comidas de los dos, y su menú lo cambia sólo para ese día. "Volver a lo habitual" lo deshace. Hoy lo muestra sin editarlo (`A39`, Hoy muestra y la Semana planifica).
- Qué se come:
  - Un ingrediente del catálogo, en su unidad, como 1 u de banana o 30 g de nueces.
  - O porciones de una receta de snack, como un licuado o una ensalada de fruta.
- La fruta licuada: una receta de snack con la marca "Fruta licuada" suma como mucho una porción de fruta por día. La fruta licuada no reemplaza a la entera, que es la regla del "5 A Day" del NHS. La ensalada de fruta cuenta entera.
- La nutrición: lo de entre comidas suma todos los días, aunque esa persona coma afuera.
  - Por eso fruta, frutos secos y lácteos no se escalan a las comidas contadas.
  - Lácteos se muestra, con meta de 14 porciones de 200 g por semana (GAPA, 2 o 3 por día).
- "Sumá" de fruta, frutos secos y lácteos: además de las recetas, ofrece una porción por día de un ingrediente que la trae. Elige el que esa persona ya come entre comidas, o el primero del catálogo con ese grupo y su peso. Un toque lo suma todos los días a lo habitual de quien le falta.
- Las recetas de snack salen de una cocción:
  - Cada día toma sus porciones de una cocción de esa receta que todavía sirve, primero la que vence antes.
  - Completar propone la cocción que falta, el primer día sin cubrir, por las porciones que se comen mientras dura. Un licuado dura un día, así que se propone cada día y entra en Cocinar. Una propuesta de snack no tiene "Otra".
  - La línea del día en la Semana avisa las porciones sin cocción, y "Cocinarla ese día" agrega la cocción. Hoy las avisa sin botón.
- Las compras:
  - Suman los ingredientes de entre comidas de los dos, desde hoy y por 14 días. Cada cosa va en la compra que la deja fresca para el día en que se come.
  - Una receta de snack compra por su cocción, como una comida. Sin cocción no compra nada, y Hoy lo avisa.
  - Lo que no se pesa se redondea a unidades enteras.

## Context

Hasta acá sólo contaban almuerzo y cena, así que la fruta (`A36`, metas de carne procesada y fruta) faltaba siempre. El owner preguntó cómo entraban una ensalada de fruta o un licuado, y pidió ver la propuesta en la app antes de decidir.

## Options

- Sólo ingredientes: el owner no se convenció, porque una ensalada de fruta o un licuado son recetas.
- Cargar sólo día por día, sin lo habitual: obliga a cargar lo mismo cada día. Se descartó.
- Sumar desayuno y merienda como comidas: suma dos filas al calendario por día. Se descartó.

## Consequences

- Es un plan, no un registro: si un día no se come la fruta y no se cambia, la meta se ve cumplida.
- El queso cuenta como lácteo a 200 g la porción, así que queda subcontado.
- Una cocción que empezó antes del período que se mira y ya se estaba comiendo no se descuenta, así que una superposición rara puede avisar una porción que sí hay.
- Una cocción de snack no tira porciones: lo que sobra no se cuenta como desperdicio.
- El redondeo a unidades enteras también vale para las compras de las comidas: medio paquete se compra entero.
