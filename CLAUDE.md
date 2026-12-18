# Comidainas

Planificador personal de comidas: recetario, calendario de cocciones y comidas, lista de compras y prep por día. Corre entero en el navegador, desplegado en GitHub Pages.

@~/.claude/plugins/marketplaces/galileo-kit/global/CODE.md

## Idioma

La UI y los documentos van en español rioplatense. Los identificadores del código van en inglés.

## Autonomía

La sesión sigue sola hasta terminar el trabajo pedido, paso tras paso, sin pedir permiso para el siguiente. Para sólo cuando necesita una decisión del owner que la frena. Una pregunta que no la frena se junta con las otras y va al final.

## Mapa

- `docs/README.md`: índice de los documentos.
- `docs/design.md`: el diseño funcional, carril MVP y carril final, con las preguntas abiertas.
- `docs/implementacion.md`: el plan de la primera versión real, paso por paso.
- `docs/plan-nutricion.md`: el plan de la fase 4, nutrición (`O5`).
- `docs/plan-stock.md`: el plan de la fase 5, unidades y stock (`O2`).
- `docs/plan-sync.md`: el plan del sync contra un servidor propio (`O12`).
- `docs/plan-precios.md`: el plan de la fase 6, precios, locales y descuentos (`O8`).
- `docs/flujos.md`: las acciones principales, su frecuencia y la meta de pasos de cada una. El diseño de la UI parte de acá.
- `docs/intent/`: goals, objectives, constraints y actions, uno por archivo. `docs/intent/INDEX.md` lo genera `session-intent index`, y `session-intent check` es el gate.
- `docs/suppressions.md`: las supresiones y escapes de tipos con su razón, generado por `session-suppressions index`.
- `src/`: la app. `core` puro, `effects` con `@effects` en cada export, `components` (shadcn en `components/ui`, los especiales de cada pantalla en `components/<pantalla>/`) y `views`, que sólo componen (`A23`). Cada componente tiene su `<nombre>.catalog.tsx`, y el catálogo (`src/catalogue`) se abre en `#/catalogo` sólo en desarrollo, sobre un plan de muestra que no se guarda.
- `scripts/check` corre todos los gates (ast-grep, biome, `tsc`, oxlint con `@shadcn/lint`, el catálogo, looks, presupuesto del bundle y que el catálogo no llegue al build, los del kit), y `scripts/test` los tests. Los dos entran al devShell del flake solos. En CI (`CI=true`, sin los comandos del kit) `scripts/check` salta looks y los del kit, y lo dice.
- `.github/workflows/pages.yml`: publica en GitHub Pages (`comidainas.smplworks.net`) en cada push a `main`. `OWED.md` lista lo que queda por hacer fuera del código.
- `server/`: el servidor del sync en Rust (`A45`), con sus tests en `server/tests`. `server/deploy/` tiene lo que corre en el VPS, y `scripts/deploy-server` lo compila y lo sube (lo corre el owner). La configuración `server` de `.claude/launch.json` lo levanta para desarrollar.
- `scripts/fdc/`: la tabla de composición (`A30`). `foods.tsv` es la lista curada, y `table.py` escribe `generated/fdc-foods.json` desde los CSV de USDA FoodData Central, SR Legacy.
- `lint/ast-grep/`: las reglas y sus casos. Las `ts-core-*` y `ts-effects-declared` las escribe `session-codeintel layers`. `lint/planted/` tiene los casos malos de los gates que no son ast-grep.
- `docs/research/`: investigaciones que sostienen decisiones: `frontend-lane2.md` (cómo se arma el frontend), `estandarizacion-lane2.md` (layouts, componentes y catálogo) `nutricion.md` (qué nutrición se trackea), `precios.md` (de dónde salen los precios en CABA) y `planificadores.md` (cómo muestran la semana otras apps).
- `mocks/`: mocks clickeables sin build, servidos con la configuración `mocks` de `.claude/launch.json`. `index.html` lleva a `g-flujos.html`, el último, desde `docs/flujos.md`. Los anteriores se borraron y siguen en el historial (`docs/design.md`). G toma sus datos y cálculos de `lib/modelo.js`, y sus íconos de Lucide de `lib/iconos.js`.

## Intent

- `G1` Menos tiempo y decisiones: saber siempre qué comer, qué comprar y qué preparar, sin pensarlo cada día.
- `G2` Comer sano.
- `G3` Disfrutar lo que como.
- `G4` Gastar menos.
- `O4` La uso en el día a día cuanto antes, y el diseño final llega por iteraciones. From `G1`.
- `O5` Mi semana cumple recomendaciones nutricionales con evidencia, sin que yo sepa de nutrición. From `G2`, `G1`.
- `O6` Como más de lo que me gusta, con la variedad que pido. From `G3`, `G1`.
- `O7` Voy a comprar la menor cantidad de veces que permite lo que cocino. From `G1`.
- `O8` Compro cada cosa donde y cuando sale menos, sin buscarlo yo. From `G4`, `G1`.
- `O9` Sé cuánto me lleva cocinar cada día y en qué orden hacer los pasos. From `G1`.
- `O10` Sé qué utensilios de cocina voy a usar y lavar. From `G1`.
- `C1` Sin servidor, en GitHub Pages, offline y liviana. Sólo el scraper de precios y el sync pueden tener servidor.
- `O1` Sé qué como en cada comida sin decidirlo ese día. From `G1`.
- `O2` Sé qué comprar y cuándo, sin armar la lista a mano. From `G1`.
- `O3` Sé qué preparar cada día, incluida la prep adelantada. From `G1`.
- `O11` Sé si la semana de cada uno de los dos cumple las recomendaciones. From `G2`, `G1`.
- `O12` Uso el mismo plan en cada dispositivo, con o sin red. From `G1`.
