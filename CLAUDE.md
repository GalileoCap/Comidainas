# Comidainas

Planificador personal de comidas: recetario, calendario de cocciones y comidas, lista de compras y prep por día. Corre entero en el navegador, desplegado en GitHub Pages.

@~/.claude/plugins/marketplaces/galileo-kit/global/CODE.md

## Idioma

La UI y los documentos van en español rioplatense. Los identificadores del código van en inglés.

## Mapa

- `docs/README.md`: índice de los documentos.
- `docs/design.md`: el diseño funcional, carril MVP y carril final, con las preguntas abiertas.
- `docs/intent/`: goals, objectives, constraints y actions, uno por archivo. `docs/intent/INDEX.md` lo genera `session-intent index`, y `session-intent check` es el gate.
- `mocks/index.html`: mock clickeable del MVP, sin build. Se sirve con la configuración `mocks` de `.claude/launch.json`.

## Intent

- `G1` Menos tiempo y decisiones: saber siempre qué comer, qué comprar y qué preparar, sin pensarlo cada día.
- `O4` La uso en el día a día cuanto antes, y el diseño final llega por iteraciones. From `G1`.
- `C1` Sin servidor, en GitHub Pages, offline y liviana.
- `O1` Sé qué como en cada comida sin decidirlo ese día. From `G1`. Proposed.
- `O2` Sé qué comprar y cuándo, sin armar la lista a mano. From `G1`. Proposed.
- `O3` Sé qué preparar cada día, incluida la prep adelantada. From `G1`. Proposed.
