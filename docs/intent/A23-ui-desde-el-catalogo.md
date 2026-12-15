---
id: A23
from: [O4]
source: owner
status: validated 2026-12-15
kind: design
implemented_by: [src/components, src/catalogue, src/index.css, lint/ast-grep/rules/tsx-view-composes.yml, scripts/catalogue.ts, docs/research/estandarizacion-lane2.md]
proven_by: [unproven]
supersedes: []
---

# A23 La UI se arma con el catálogo

Una pantalla de `src/views` lee el store y la ruta, decide con `src/core` y compone componentes: no escribe `className`, `style` ni elementos HTML. Lo que dibuja vive en `src/components` en tres niveles. El **layout** es `Page`, el marco de cada pantalla, con el encabezado como datos (título, subtítulo, flechas, hechos y acciones). Los **estándar** son las piezas que se repiten (`Section`, `Card`, `Banner`, `Row`, `Stack`, `Pill`, `Text`, los controles). Los **especiales** son las piezas de dominio de una pantalla, en `src/components/<pantalla>/`, armadas sobre las estándar. Cada componente tiene un `<nombre>.catalog.tsx` al lado, con cuándo se usa y sus variantes vivas con datos de muestra. El catálogo se abre en `#/catalogo` sólo en desarrollo. La tipografía, los radios y los colores salen de los tokens del tema, sin valores arbitrarios.

## Context

El owner pidió replicar la estandarización que se está haciendo en el frontend de lane2 (layouts, componentes estándar y especiales, y catálogo), revisada por un subagente. El informe está resumido en `docs/research/estandarizacion-lane2.md`. Antes de esto cada pantalla tenía su archivo de clases en `src/looks`, con 19 `text-[13px]`, siete tamaños de título distintos y cinco formas de tarjeta: la pantalla diseñaba, aunque fuera desde otro archivo.

## Options

- Copiar lane2 tal cual: diez layouts y un gate por familia de clases. Para seis pantallas son layouts de un solo uso, y los gates por familia dejan que una pantalla siga escribiendo cualquier clase que no esté en una familia prohibida.
- Mantener `src/looks` y sólo pasar los valores a tokens: menos trabajo, pero el diseño sigue repartido por pantalla.
- La regla de causa que lane2 propuso y no construyó, "una pantalla no escribe clases", más los tokens con `@shadcn/lint` y el catálogo. Elegida.

## Consequences

`src/looks` desaparece: cada clase vive en el componente que la dibuja. Los gates son pocos: la regla ast-grep `tsx-view-composes`, `@shadcn/lint` en oxlint (valores arbitrarios, colores crudos, estilos en línea), `scripts/catalogue.ts` (todo componente exportado tiene entrada, el catálogo no se importa fuera de su lugar) y una palabra centinela que no puede llegar al build. A diferencia de lane2, los especiales también tienen entrada: el owner pidió una demo por componente especial. Un componente nuevo cuesta su entrada de catálogo en el mismo commit.
