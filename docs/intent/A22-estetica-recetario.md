---
id: A22
from: [O4]
source: owner
status: validated 2026-12-15
kind: design
implemented_by: [src/index.css, src/components/nav.tsx, src/components/layout.tsx, public/icon.svg]
proven_by: [unproven]
supersedes: []
---

# A22 La estética Recetario de dev, y la noche en grises cálidos

De día, la app toma la estética "Recetario" de `~/devel/galileo/ainas/dev`: fondo crema `#faf2e0`, texto tinta `#3d3a33`, tarjetas blancas, el vino `#b03a34` como color principal y de alarma, rosa `#fbe3df` para lo activo, Nunito para el texto, Playfair Display para los títulos y esquinas de 12 px. El ícono es la olla sellada de Comidainas en dev. De noche, la paleta es propia, en grises cálidos: fondo `#262422`, tarjetas `#3a3733`, texto crema `#ebe5d9` y el vino aclarado a `#ec8f86`.

## Context

El owner pidió tomar colores y estilos de dev y sus íconos de Comidainas, y que un subagente leyera dev para que la sesión no copiara su código: la sesión trabajó sobre un informe de valores. El owner dijo que el modo noche era difícil de leer y pidió algo más gris. Dev no tiene modo noche.

## Options

- Noche casi negra, como la plantilla de shadcn: la que el owner encontró difícil de leer.
- Noche en grises neutros: legible, pero ajena a la crema y la tinta del día.
- Noche en grises cálidos: elegida. Cada par de texto y fondo pasa WCAG AA, medido al elegir los valores.

## Consequences

Toda superficie que se apoya en la página (tarjetas de comida y de cocción, campos, chips, el cajón de recetas) usa el color de tarjeta, no el de fondo: el contraste entre tarjeta y página es lo que hacía funcionar la crema en dev, y de noche el fondo es más oscuro que la tarjeta por lo mismo. Sólo el modo cocina, que ocupa la pantalla, usa el fondo. Como en dev, no hay un rojo de error aparte: el vino marca lo principal y lo que falta. De las fuentes sólo se cargan los archivos latinos, que cubren el español, así que el cache offline no guarda otros alfabetos. En el menú el ícono se dibuja como máscara con el color principal, así de noche toma el vino aclarado. El favicon y el ícono del iPhone quedan en el vino del día.
