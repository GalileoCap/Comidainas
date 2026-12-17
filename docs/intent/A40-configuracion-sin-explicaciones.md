---
id: A40
from: [O4]
source: owner
status: decided 2026-12-17
kind: design
implemented_by: [src/components/modal.tsx, src/components/pop-menu.tsx, lint/ast-grep/rules/tsx-overlay-through-component.yml, src/components/editor/steps.tsx, src/views/settings.tsx, src/components/settings/people.tsx, src/components/settings/kitchen.tsx, src/components/settings/nutrition-fields.tsx, src/components/layout.tsx]
proven_by: [src/core/people.test.ts, lint/ast-grep/tests/tsx-overlay-through-component-test.yml]
supersedes: []
---

# A40 Configuración sin explicaciones, con formularios que no crecen al completarlos

El owner lo pidió el 2026-12-17: "no todo necesita descripción", y los formularios de quién come, entre comidas e ingredientes "no escalan cuando los completo".

- Las secciones no llevan párrafo que explique. Queda sólo el aviso de "Empezar de cero", que borra.
- Quién come cada comida: una comida por vez con sus chips, y una tabla de días por personas e invitados.
- Entre comidas habitual: una línea por cosa, con su cantidad y siete chips de días. Agregar la pone todos los días, y un chip la saca de ese día de hoy en adelante.
- Ingredientes: un buscador y una línea por ingrediente con lo que es, y "sin grupo" cuando la nutrición no lo cuenta. Un toque abre su formulario en una ventana, con un rótulo por línea.
- Utensilios: pastillas en fila que se acomodan, cada una con su cruz.
- Todo menú y toda ventana pasa por un componente que pone el marco y el margen: `PopMenu`, `Combobox` o `Modal`. La regla `tsx-overlay-through-component` rechaza importar `ui/popover` o `ui/dialog` en otro lado. Fue porque el menú de entre comidas salió sin margen.

## Context

Configuración en pestañas no alcanzó: cada sección tenía un párrafo, quién come mostraba catorce bloques, entre comidas siete buscadores, y cada ingrediente cinco controles en tres renglones.

## Options

- Dejar los formularios y esconderlos en acordeones por sección: la sección sigue igual de larga al abrirla. Se descartó.

## Consequences

- Lo que decían los párrafos, como qué hace la vianda o la meta de proteína por peso, queda en los documentos y no en la pantalla.
- Una cosa de entre comidas con otra cantidad algún día muestra la del primer día de la semana, hasta que se cambie.
