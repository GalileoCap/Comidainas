---
id: A17
from: [O4]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/research/frontend-lane2.md]
proven_by: [unproven]
supersedes: [A2]
---

# A17 Una SPA estática en TypeScript y React, con Tailwind 4, shadcn y Lucide, instalable y offline

TypeScript, React 19, Vite como build, un service worker para offline, desplegada en GitHub Pages. Los estilos son Tailwind 4, los componentes son de shadcn (sobre Radix) y los íconos son de Lucide (`lucide-react`). El cálculo (porciones, vencimientos, compras, prep) es un núcleo puro sin dependencias. La UI y el almacenamiento son la cáscara.

## Context

El owner pidió Tailwind, componentes de shadcn u otro proveedor que funcione bien, y un proveedor de íconos en vez de íconos SVG hechos a mano. `A2` había elegido Preact por liviano. shadcn está hecho para React, y lane2 ya usa React 19, Tailwind 4, shadcn sobre `radix-ui` y `lucide-react` (`docs/research/frontend-lane2.md`). El generador de capas del kit también conoce `react` y no `preact`.

## Options

- Preact con `preact/compat` y shadcn: unos 40 kB menos, pero Radix sobre compat tiene diferencias de foco, portales y eventos, y el kit necesita aprender `preact`.
- React con shadcn: la combinación para la que shadcn está hecho, la misma que lane2. Elegida.
- Otra biblioteca de componentes sin React: no hay una con el mismo nivel de accesibilidad y de uso.

## Consequences

C1 pide una app liviana: React suma unos 45 kB comprimidos, que el service worker guarda una vez. Los mocks siguen sin build, con los íconos de Lucide copiados de su paquete (`mocks/lib/iconos.js`).
