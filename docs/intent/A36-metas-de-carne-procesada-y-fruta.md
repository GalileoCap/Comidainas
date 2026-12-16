---
id: A36
from: [O5, O11]
source: owner
status: decided 2026-12-16
kind: behaviour
implemented_by: [src/core/metrics.ts, src/core/nutrition.ts, src/components/settings/nutrition-fields.tsx]
proven_by: []
supersedes: []
---

# A36 La carne procesada y la fruta tienen meta, y la semana no cuenta vegetales distintos ni ultraprocesados

- Carne procesada: la meta es ninguna comida con ella.
- Fruta: la meta es al menos 14 porciones por semana, dos por día. Es lo que pide GAPA (2 o 3 por día).
- Vegetales distintos y comidas con ultraprocesados: la sección de la semana ya no los muestra.
- Configuración ya no tiene la marca de ultraprocesado. Un ingrediente que la tenía la guarda, y un archivo exportado la sigue llevando, pero ninguna métrica la lee.

## Context

El owner, el 2026-12-16, después de que la sesión le explicó cada métrica de `A29` (nutrición de la semana):

- Pidió meta 0 para la carne procesada y la recomendada para la fruta.
- Pidió sacar vegetales distintos y comidas con ultraprocesados.
- Las porciones iguales para los dos (`A34`, dos personas) le parecen bien, porque suelen comer los mismos platos.

## Options

- La fruta sin meta, como estaba en `A29`: el owner pidió ponerla.
- Fruta entre 14 y 21: se eligió sólo el mínimo, porque más fruta no es un problema.

## Consequences

- La fruta se cuenta sólo en almuerzo y cena, así que va a faltar casi siempre. El owner va a sumar la fruta como un plan aparte, además de almuerzo y cena. Está anotado en `docs/plan-nutricion.md`, "Después".
- Completar suma puntaje a una receta con fruta y resta a una con carne procesada.
