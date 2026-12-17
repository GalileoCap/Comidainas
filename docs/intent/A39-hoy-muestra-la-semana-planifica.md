---
id: A39
from: [O4, O1]
source: owner
status: decided 2026-12-17
kind: design
implemented_by: [src/components/week/snacks-line.tsx, src/components/today/snacks-card.tsx, src/components/week/day-row.tsx]
proven_by: [unproven]
supersedes: []
---

# A39 Hoy muestra lo del día y la Semana lo planifica

El owner lo dijo el 2026-12-17: "Hoy es un lugar de observación, no de planificación", y pidió ver y planear entre comidas en la Semana.

- Cada día de la Semana tiene, debajo de las comidas, la línea de entre comidas de los dos. Su menú cambia lo de ese día para cada uno, vuelve a lo habitual, y cocina ese día una receta de snack sin cocción.
- Hoy muestra entre comidas sin editarlo, con las porciones sin cocción en rojo. Un día sin nada lo dice, para que se vea (lo pidió el owner el 2026-12-17).

## Context

`A38` (entre comidas) puso lo de un día en la tarjeta de Hoy, que lo editaba. Así no se veía la semana ni se podía planear un día que no es hoy.

## Options

- Una fila más por día, como una tercera comida: ocupa lo mismo que el almuerzo aunque casi siempre sea igual a lo habitual. Se descartó.
- Una línea de texto bajo las comidas, que abre su menú: es la elegida.

## Consequences

- Hoy conserva acciones de su propio día, como Empezar a cocinar o el aviso de Completar. Las que cambian el plan de otros días van en la Semana.
