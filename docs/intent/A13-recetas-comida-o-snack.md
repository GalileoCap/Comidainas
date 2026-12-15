---
id: A13
from: [O1, O2, O3]
source: owner
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A13 Una receta es comida o snack, y los snacks se cocinan sin ir a las comidas

En palabras del owner: "Desayuno, merienda, y postre quedan afuera del calendario de comidas. Pero los quiero como tipos de receta (comida vs snack) y como parte del plan de cocción (ej: el Martes planeo hacer una torta)".

Una cocción de snack entra en compras, prep y la heladera, pero no se asigna a comidas ni cuenta para huecos. En el MVP sus porciones no se descuentan. En el diseño final se descuentan como el stock, con la idea que el owner va a contar.

## Consequences

La nutrición no cuenta los snacks hasta que se descuenten.
