---
id: A2
from: [O4]
source: session
status: retired 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A2 Una SPA estática en TypeScript y Preact, instalable y offline

TypeScript, Preact con signals, Vite como build, un service worker para offline, desplegada en GitHub Pages. El cálculo (porciones, vencimientos, compras, prep) es un núcleo puro sin dependencias. La UI y el almacenamiento son la cáscara.

## Context

C1 pide cliente puro, offline y liviano.

## Options

- Vanilla JS: el más liviano, pero la UI de calendario y formularios cuesta mucho código a mano.
- Preact (unos 4 kB): API de componentes conocida, runtime mínimo. Elegida.
- Svelte o Solid: igual de livianos, ecosistema y herramientas menos directos con TypeScript estricto.
- React: 40 kB+ para nada que Preact no haga.

## Consequences

Una build con Node en el devShell de Nix. Se deshace si Preact limita algo que el diseño final necesita.
