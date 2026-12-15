# Plan de la primera versión

Del 2026-12-14. Implementa `A18` (la primera versión es el mock G, sin recetas al arrancar) con el stack de `A17` (React 19, Tailwind 4, shadcn y Lucide) y los gates de `A9` (CODE.md con gates desde el primer commit). La configuración de detalle está en [`research/frontend-lane2.md`](research/frontend-lane2.md), sección 5, con React donde dice Preact. Lo que hay que construir está en `mocks/g-flujos.html` y `mocks/lib/modelo.js`, y las razones de cada pantalla en [`flujos.md`](flujos.md).

## Decisiones del owner para esta versión

| Tema | Decisión |
| --- | --- |
| Alcance | Todo lo de G: Hoy con modo cocina, la Semana de Cocciones con Completar, Recetas con formulario y editor de texto, compras por día, exportar e importar, offline. |
| Datos al arrancar | Vacía. El set base de recetas reales se arma después. |
| Peso | El JS inicial, comprimido con gzip, no pasa de 130 kB. Un gate lo sostiene (`C1`, liviana). Era 120: el owner lo subió el 2026-12-14, cuando la primera versión llegó a 119,7, en vez de pasar a Preact. |
| Vistas alternativas de la Semana | Quedan en el mock. La app tiene sólo Cocciones. |
| Publicar | El workflow de GitHub Pages se escribe, y lo activa el owner. |

## Pasos

Cada paso termina en un commit con los gates en verde.

1. Herramientas: `flake.nix` con un devShell (`nodejs_22`, `pnpm`, `ast-grep`) y `.envrc`. `package.json` con pnpm: `react`, `react-dom`, `lucide-react`, `idb-keyval`, `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`, `vitest`, `happy-dom`, `@testing-library/react`, `@biomejs/biome`, `oxlint`. shadcn inicializado con `radix-ui`.
2. Gates: `tsconfig` estricto, `biome.json` sólo para formato, `.oxlintrc.json` con el tope de 500 líneas, `.claude/claude-kit.json` con `layers.typescript` (`react`, `@/effects`, `@/components`, `@/views` y `@/looks` fuera del núcleo), las reglas de `session-codeintel layers` y las propias de la sección 5 con sus casos plantados, `scripts/check` y `scripts/test`, y el presupuesto de bundle. Un primer `src/` mínimo que pase todo.
3. Núcleo: `mocks/lib/modelo.js` y los cálculos de G pasados a TypeScript en `src/core`, puros y con unidades marcadas: modelo y documento versionado con su decodificador, días, tandas y reparto, idas a comprar, prep y orden de cocina, metas, recomendador, y el lector del editor de texto de recetas. Los tests salen del comportamiento de `design.md`, no del código del mock.
4. Cáscara: `src/effects`: el estado con deshacer y rehacer, IndexedDB, la fecha de hoy, exportar e importar el archivo, la ruta por hash, el service worker y el sonido de las alarmas.
5. Pantallas: Hoy y el modo cocina, la Semana, Recetas (lista, lectura, formulario y texto), y Datos para exportar e importar. Cada una se compara con G en el navegador, en compu y en teléfono.
6. Offline y publicación: Cargar, cortar la red y recargar. El workflow de Pages queda escrito y apagado, y su activación va a `OWED.md`.

## Lo que se prueba a mano al final

Cargar una receta con el editor de texto, planificar una semana con Completar, aceptar y quitar propuestas, marcar una comida afuera, tildar compras, cocinar un día con el modo cocina y sus alarmas, exportar, borrar los datos e importar, y todo eso sin red.

## Después

- El set base de recetas reales.
- La pantalla de Ajustes (personas por comida, días en que no se puede comprar).
- Mejorar el recomendador: deja la cena del domingo con un plato de menos y tira platos.
- Archivar los mocks A a F y v1.
- Metas de variedad en Configuración: el recomendador ya las usa, pero no hay pantalla para cargarlas.
- Sync entre dispositivos, adelantado de la fase 5. El owner lo dejó para más adelante el 2026-12-15 sin elegir proveedor. Lo que se habló:
  - Dropbox, en la carpeta de la app: una sesión por dispositivo con un token que se renueva solo, y la puede usar cualquiera. Es la recomendada. Falta confirmar en la documentación de Dropbox que el token se renueva sin servidor.
  - Un repo privado de GitHub con un token fine-grained: la más simple, pero sólo la puede usar alguien que sepa crear un token.
  - Google Drive y OneDrive: piden volver a iniciar sesión cada hora y cada 24 horas.
  - Firebase o Supabase: el plan deja de ser un archivo del usuario (`A3`), y en espíritu rompen `C1`.
  - Directo entre dispositivos por WebRTC: no deja ninguna copia de respaldo.
  - En cualquiera de las opciones el sync mueve el documento entero y detecta si otro dispositivo lo cambió, así que se puede sumar un segundo proveedor sin rehacer el primero.
