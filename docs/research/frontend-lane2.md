# La práctica de frontend de lane2, y qué tomamos para Comidainas

Investigación del 2026-12-14 sobre `~/devel/iquall/tagents/lane2`, para fijar el frontend de Comidainas bajo `CODE.md`. Sirve a `A2` (SPA estática en TypeScript y Preact) y a `C1` (sin servidor, offline y liviana). lane2 es código de la empresa: acá se describen patrones y se citan claves de configuración, nada se copia entero.

El 2026-12-14 el owner aceptó Tailwind y pidió componentes de shadcn e íconos de un proveedor. `A17` reemplaza a `A2`: React 19 en vez de Preact, con Tailwind 4, shadcn y `lucide-react`, como lane2. Donde abajo dice `preact`, `@preact/preset-vite` o `@testing-library/preact`, va su par de React, y el generador de capas del kit ya conoce `react`.

## Veredicto

lane2 tiene un frontend grande y muy vigilado, pero `CODE.md` no está aplicado ahí. El núcleo puro con `Effects:`, `fail` tipado y gates de capas existe solo en Python, en `tagents-platform/src/tagents_platform/inboxes/`. La consola (`tagents-platform/frontend/`) tiene su propio reglamento previo (`docs/code-quality-frontend.md`, reglas F1 a F16) con gates hechos a mano. Lo que sirve copiar es la base de herramientas (tsconfig estricto, oxlint más biome, gates que se prueban contra un caso plantado). La forma de código para el frontend la tenemos que armar nosotros, y el modelo más cercano es `~/devel/galileo/misc/generic-app/frontend`, el proyecto de donde salió `CODE.md`.

## 1. Stack y build de lane2

El frontend es un paquete dentro de `tagents-platform/frontend/`, al lado del backend en Python. Lo maneja pnpm (`pnpm-lock.yaml`), y el devShell da `nodejs_22` y `pnpm`.

| Pieza | Qué usa |
| --- | --- |
| Framework | React 19 con `react-dom` |
| Estado | TanStack Query como caché de lecturas, envuelto en `@/lib/query` (`useRead`, tipo `Async<T>`). No hay store global. El resto es estado local de React |
| Ruteo | `react-router` 8, con un árbol de rutas que lee un gate (`scripts/quality/routeTree.ts`) |
| Estilos | Tailwind 4 por `@tailwindcss/vite`, shadcn sobre `radix-ui`, `class-variance-authority`, `clsx` y `tailwind-merge` (`cn`) |
| i18n | `i18next` con catálogos tipados en `src/locales/` y tres gates propios |
| Bundler | Vite 8, dos entradas (`index` y `embed-frame`) |
| TypeScript | Dos versiones: `typescript7` para `tsc -b --force` y `typescript` 6 para scripts y `openapi-typescript` |
| Tipos del wire | Generados del OpenAPI servido (`src/api/schema.ts`) |

TypeScript estricto: `tsconfig.app.base.json` extiende `@tsconfig/vite-react` y suma seis flags: `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride`, `allowUnreachableCode: false`, `allowUnusedLabels: false`. El de Node (`tsconfig.node.base.json`) agrega `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters` y `noFallthroughCasesInSwitch`. Los archivos `*.base.*` los escribe `abstract-template` y un gate falla si derivan.

Lint y formato: biome solo formatea (`biome.base.jsonc`: dos espacios, ancho 100, comillas simples, sin punto y coma, `linter.enabled: false`, orden de imports). oxlint lintea con `--deny-warnings`. `oxlint.base.json` activa los plugins `react`, `typescript`, `oxc`, `unicorn`, `jsx-a11y`, `import`, y `.oxlintrc.json` suma `@shadcn/lint` (`no-restyle`, `no-raw-colors`, `no-arbitrary-values`, `no-inline-styles`), `no-alert` y `no-restricted-imports` que obliga a leer por `@/lib/query`.

Tests: vitest 4 con happy-dom y `@testing-library/react`. `vite.config.ts` separa dos proyectos: `page` (los `.test.tsx`, con DOM) y `node` (los `.test.ts`, sin DOM). Las funciones puras que arman lo que muestra una pantalla se llaman folds (`jobs/fold.ts`, `chat/fold.ts`) y se prueban sin DOM. Hay además un smoke de Playwright (`smoke/`) con un centinela de ritmo de pedidos, tests `*.landing.test.*` que solo corren en `dev`, y una pila de afinado de memoria (`isolate: false`, un sequencer propio, `--max-old-space-size=512`, `--maxWorkers 6`).

## 2. Cómo se aplica CODE.md en lane2

| Regla de CODE.md | En Python (inboxes) | En el frontend |
| --- | --- | --- |
| Núcleo puro y cáscara | `inboxes/core` y `inboxes/shell`, gates `py-core-no-io`, `py-core-sync` | No hay división. `lib/` mezcla funciones puras con efectos, y el bloque `layers` de `.claude/claude-kit.json` no tiene `typescript` |
| `@effects` | `Effects:` en cada función de `shell` | Unos cinco sitios (`components/table/kept.ts`, `projects/MatrixChips.tsx`), sin gate |
| Fallas como valores | `fail: Fail[DeletingRefusal]`, un `Protocol` genérico sobre un `Literal` de códigos, en `refusal_errors.py` | No hay `Result`. 134 `throw` fuera de tests. Los errores del servidor llegan como códigos tipados (`Record<RefusalCode, string>`), que es lo más cercano |
| Prueba y escritura | Gates en `scripts/shape/` | No aplica en la consola |
| Vistas | Lo que sale del servidor | No aplica en la consola |
| Unidades como tipos | Parcial | No hay tipos marcados. `unique symbol` aparece solo como clave interna (`lib/query/read.ts`) |
| Componente nombrado y looks | | Catálogo de componentes (`*.catalog.tsx`, página `/catalogue`), constantes de clases sueltas (`components/caption-classes.ts`), y unos 45 ratchets en `scripts/quality/ratchets/*.txt`. `session-codeintel looks` no corre, y no hay bloque `looks` |
| Defaults y fallbacks | Ledger de `tagents-quality` | Ledger de 12.000 líneas en `frontend/quality-ledger.toml`, con clases `declared`, `spoken`, `silent`, `dead`, `refusal-class`. El veredicto `dead` lo da el typechecker y falla siempre |
| Duplicados y largo | `tagents-quality` | `tagents-quality check frontend` y `filelength frontend`, con un lector propio de TypeScript (`scripts/quality/facts.ts`). Tope de 500 líneas de código |
| Gate probado | `scripts/layers/tests/*-test.yml` | Gates en TypeScript que se prueban contra una consola plantada (`scripts/quality/planted.ts`) antes de leer `src` |

Configuración del kit (`.claude/claude-kit.json`):

- `layers`: `rules` y `tests` bajo `tagents-platform/scripts/layers/`, solo `python` con `core`, `shell` y `source` sobre inboxes. `sgconfig.yml` en la raíz lo escribe `session-codeintel layers`.
- `iterate.static`: dos comandos, `scripts/check --halves backend --vitest none` y `--halves frontend --vitest none`.
- `rulebook`: `rules: 4500`, `skills: 15000`.
- `tells.readers`: `python` y `typescript`, con un comando propio para `.ts` y `.tsx` (`scripts/quality/prose.ts`).
- `suppressions.skip`: `local-scratch`. El índice es `docs/suppressions.md`.
- No hay bloques `looks`, `quality` ni `measure`.

## 3. Gates y ciclo de trabajo en lane2

La mitad de frontend de `tagents-platform/scripts/check` (un bash de 540 líneas) corre, en orden: los gates de forma (`node frontend/scripts/quality/check.ts`, `caseNames.ts`, `brand.ts`) y `tagents-quality` en paralelo, `biome check .`, `abstract-template check frontend`, `tsc -b --force` con TypeScript 7, `oxlint --deny-warnings`, los gates de i18n (`scripts/i18n/lint.mjs`, `dead-keys.ts`, `import-graph.ts`, `tokens.ts`), el mapa de rutas (`scripts/routemap --check`) y vitest (`whole`, `changed`, `all` o `none`). Los gates de ast-grep (`scripts/codeintel ast-grep test` y `scan`) cubren solo inboxes en Python. `scripts/codeintel` fija `session-codeintel` y su ast-grep a un commit con `uvx --exclude-newer`.

El devShell (`flake.nix`) es `mkShellNoCC` con `uv`, `nodejs_22`, `pnpm`, `jq`, `pyright`, `typescript-language-server` y la infraestructura del backend. ast-grep no viene del flake sino de `scripts/codeintel`.

No hay CI, por decisión (`docs/decisions/P0030-no-ci-for-now.md`). La prueba de un carril es `scripts/prove`, que corre local.

## 4. Qué copiar, qué está flojo y qué cambiar

### Para copiar tal cual

- Las seis flags de TypeScript, más las del archivo de Node.
- biome solo para formato y oxlint como único linter con `--deny-warnings`. Dos linters se pisan.
- `no-restricted-imports` en oxlint para que un paquete se use solo a través de su envoltorio.
- Un gate que planta su caso malo y falla si deja de verlo. Es la idea más valiosa de lane2.
- La regla F13: un control nativo (`button`, `input`, `select`, `textarea`, `dialog`) se escribe solo en `components/`.
- Folds como funciones puras probadas sin DOM, y los dos proyectos de vitest (`node` para `.test.ts`, DOM para `.test.tsx`).
- La regla de tests F9: un test afirma comportamiento y no texto ni clases, y una afirmación negativa nombra un texto que el código puede producir.
- `iterate.static` con los chequeos estáticos solos.

### Flojo o inconsistente

- `CODE.md` está declarado para el código nuevo de la consola (`CLAUDE.md` §3) pero ningún gate lo sostiene ahí. La prosa dice una cosa y los gates otra, que es justo lo que la última regla de `CODE.md` prohíbe.
- Los looks se reparten entre constantes sueltas, ratchets en `.txt` y gates a medida, en vez de un archivo de looks y `session-codeintel looks`.
- `scripts/quality/check.ts` tiene 1379 líneas y `planted.ts` 676, con una consola plantada descrita en un solo párrafo. Los gates rompen el tope que imponen.
- El ledger de 12.000 líneas es deuda heredada. En un proyecto nuevo no hace falta ninguno.
- Dos TypeScripts a la vez, y una pila de afinado de vitest que existe porque la suite es enorme y la máquina está cargada.
- `scripts/check` usa `mktemp` en `/tmp`, contra la regla de `local-scratch/`.
- El lector de TypeScript para duplicados y fallbacks es de la empresa (`tagents-quality` con `facts.ts`). `session-codeintel quality` del kit lee solo Python.

### Qué cambiar para una app chica, offline y sin servidor

- Núcleo y cáscara desde el día uno, con el bloque `layers.typescript` del kit.
- `Result` propio en el núcleo, sin `throw`, y `try` solo en la cáscara.
- Unidades marcadas (`Day`, `RecipeId`, `Plates`) hechas en un solo módulo.
- Un archivo de looks y `session-codeintel looks` en el gate. Nada de ratchets.
- Sin router ni librería de datos: un signal de ruta y uno del documento.
- Un presupuesto de tamaño del bundle como gate de `C1`.
- Un solo TypeScript, vitest sin afinado, y Playwright recién cuando haya algo offline que probar.

### Lo de lane2 que no aplica acá

Pruebas y autoridad (`scripts/shape/`), vistas y `Redacted` del servidor, tipos generados de OpenAPI, el registro de rechazos, los tres gates de i18n (la UI va solo en español), el centinela de ritmo de pedidos, TanStack Query, el rastro del topbar (F16), el catálogo `/catalogue` (los mocks cumplen ese papel por ahora), los tests de aterrizaje, `testslot`, `vitest-changed`, `abstract-template`, los carriles y `scripts/merge`, y la entrada `embed`. El único análogo de una vista es el archivo exportado: un tipo `ExportV1` que solo arma `core/document.ts`, y el codificador no acepta otra cosa.

## 5. Configuración recomendada para Comidainas

### Directorios

```
src/
  core/          puro, solo .ts: model.ts (tipos y marcas), result.ts, days.ts,
                 batches.ts, calendar.ts, shopping.ts, prep.ts, autofill.ts,
                 document.ts (decodificar, migrar y exportar), route.ts (parsear el hash)
  effects/       con @effects: store.ts (signals del documento y acciones),
                 storage.ts (IndexedDB), clock.ts (today), file.ts (exportar e importar),
                 location.ts (hashchange), worker.ts (registrar el service worker)
  components/    lo que se muestra en dos lugares, nombrado por lo que muestra
                 (PlateCount, BatchChip, DayHeader, Checklist, Field, Button)
  looks/         text-looks.ts, layout-looks.ts, control-looks.ts
  views/         una por pantalla: Week.tsx, Recipes.tsx, Shopping.tsx, Prep.tsx, Data.tsx
  app.tsx, main.tsx
lint/ast-grep/rules/   y   lint/ast-grep/tests/
lint/planted/          raíces chicas con un caso malo para los gates que no son ast-grep
scripts/check, scripts/test
```

Los tests del núcleo van al lado (`src/core/batches.test.ts`). `effects/store.ts` guarda el documento en un `signal` y expone `computed` que llaman al núcleo. Cada acción exportada persiste, así que lleva `@effects writes IndexedDB`. La fecha de hoy entra al núcleo como argumento `today: Day`, nunca la lee el núcleo.

Ruteo por hash (`#/semana`, `#/recetas`), porque GitHub Pages no tiene reescritura a `index.html`. El parseo es puro (`core/route.ts`) y el evento vive en `effects/location.ts`.

### Archivos de configuración

`package.json`: dependencias `preact`, `@preact/signals`, `idb-keyval` (o IndexedDB directo). De desarrollo: `vite`, `@preact/preset-vite`, `typescript`, `vitest`, `happy-dom`, `@testing-library/preact`, `oxlint`, `@biomejs/biome`, `vite-plugin-pwa`, y `tailwindcss` con `@tailwindcss/vite` si el owner acepta Tailwind (ver abajo). Scripts `check` y `test` que llaman a `scripts/`.

`tsconfig.json` y `tsconfig.node.json`: las seis flags de lane2, más `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, `verbatimModuleSyntax`, `jsx: "react-jsx"`, `jsxImportSource: "preact"`, `paths: { "@/*": ["./src/*"] }`.

`vite.config.ts`: `base: "/comidainas/"`, `@preact/preset-vite`, `VitePWA` con `registerType: "autoUpdate"` y precache del build. Bloque `test`: `environment: "node"` por defecto, `testTimeout: 2000`, y un proyecto con happy-dom solo para `*.test.tsx`.

`biome.json`: solo formato, las mismas opciones que lane2, `linter.enabled: false`.

`.oxlintrc.json`: plugins `typescript`, `react`, `jsx-a11y`, `import`, `unicorn`, `oxc`. Reglas: `typescript/no-non-null-assertion`, `typescript/no-explicit-any`, `import/no-cycle` y `max-lines` en `error` con `max: 500`, `skipBlankLines` y `skipComments` (el tope del kit cuenta código y no prosa). `no-restricted-imports`: `idb-keyval` solo en `effects/storage.ts`, `preact/hooks` fuera de `components/` (las vistas leen signals, no arman estado propio).

`.claude/claude-kit.json`:

```json
{
  "test_commands": ["scripts/test", "scripts/check"],
  "iterate": { "static": ["scripts/check"] },
  "tells": { "readers": ["typescript"] },
  "layers": {
    "rules": "lint/ast-grep/rules",
    "tests": "lint/ast-grep/tests",
    "typescript": {
      "core": "src/core",
      "effects": "src/effects",
      "outside": ["preact", "@preact/", "idb-keyval", "@/effects", "@/components", "@/views", "@/looks"]
    }
  },
  "looks": { "src": "src", "skip": [], "allowed": [] },
  "measure": { "areas": [{ "name": "src", "path": "src" }] }
}
```

`outside` hace falta porque el generador del kit (`layers.py`, `FRAMEWORKS`) solo conoce `react`, `react-dom` y `@tanstack/`. Sin `preact` en la lista, el núcleo podría importar Preact sin que nada falle.

`flake.nix`: `mkShellNoCC` con `nodejs_22`, `pnpm` y `ast-grep`. Cuando llegue Playwright, `playwright-driver.browsers` con `PLAYWRIGHT_BROWSERS_PATH`, y la versión de `@playwright/test` atada a la de nixpkgs.

`.github/workflows/pages.yml`: build y publicación en Pages, con `scripts/check` antes del build. Correr ese workflow es publicar, así que lo activa el owner. En CI no están los comandos del kit, así que ahí corren solo los gates del proyecto.

### Estilos y el archivo de looks

`session-codeintel looks` lee clases en atributos `className` o `*ClassName`, en `cn(...)` y en los valores de `*-looks.ts`. No lee `class`. Preact acepta los dos, así que el código usa `className` y un gate lo obliga. Con CSS plano de clases semánticas el gate de looks casi no tiene qué contar. Con Tailwind 4 (cero runtime, CSS podado en el build) el gate tiene sentido y la práctica es la misma que en generic-app. Recomiendo Tailwind, y es una decisión del owner porque suma una dependencia de build.

### Gates de `scripts/check`

1. `biome check .`
2. `tsc -b`
3. `oxlint --deny-warnings` (incluye el tope de largo)
4. `ast-grep test --skip-snapshot-tests` y después `ast-grep scan`
5. `session-codeintel looks`, más su caso plantado
6. `vite build` y el presupuesto de bundle: el JS inicial comprimido con gzip bajo un número que fije el owner (propongo 30 kB)
7. `session-suppressions check`, `session-docs check`, `session-intent check`

`scripts/test` corre `vitest run`. Más adelante suma un smoke de Playwright que carga la app, corta la red y recarga, para probar el offline de `C1`.

### Reglas de ast-grep para empezar

Las tres que escribe `session-codeintel layers`: `ts-effects-declared`, `ts-core-no-effects`, `ts-core-imports-only-core`. Ojo con dos huecos del generador: sus reglas miran solo `**/*.ts` (un `.tsx` en `core/` pasaría sin control) y no hay regla de `throw` para TypeScript. Las propias:

| Regla | Qué rechaza | Dónde |
| --- | --- | --- |
| `ts-core-ts-only` | cualquier archivo `.tsx` | `src/core/**` |
| `ts-no-throw` | `throw_statement` | `src/**` menos `main.tsx` |
| `ts-try-in-effects` | `try_statement` | todo `src/` menos `src/effects/**` |
| `ts-views-no-effects` | `fetch`, `localStorage`, `indexedDB`, `navigator`, `Date.now()`, `new Date(...)`, `Math.random()`, `setTimeout` | `src/views/**` y `src/components/**` |
| `ts-brand-made-at-home` | `as Day`, `as RecipeId`, `as Plates` y el resto de las marcas | todo menos `src/core/model.ts` y `src/core/days.ts` |
| `ts-date-through-days` | `new Date`, `Intl.DateTimeFormat`, `toLocaleDateString` | todo menos `src/core/days.ts` y `src/effects/clock.ts` |
| `ts-class-name-not-class` | un atributo JSX `class` | `src/**/*.tsx` |
| `ts-class-no-template` | un template con sustitución en `className` (tomada de generic-app) | `src/**/*.tsx` |
| `ts-view-classes-from-looks` | un string literal en `className` | `src/views/**` |
| `ts-control-through-component` | `<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>` | todo menos `src/components/**` |
| `ts-fallback-named` | `$A ?? <literal>` y `$A \|\| <literal>` (string, número, `[]`, `{}`) | `src/**` |

La última reemplaza al ledger de fallbacks mientras el kit no lea TypeScript: un default se declara como constante con nombre o como parámetro, y una ausencia se propaga en el tipo. No usar `// ast-grep-ignore`, porque `session-suppressions` no lo reconoce como marcador. Una excepción va en `ignores:` de la regla, con su razón en un comentario.

### Primeros casos plantados

Cada regla de ast-grep tiene su `lint/ast-grep/tests/<id>-test.yml` con `valid` e `invalid`. Los primeros:

- `ts-no-throw`: válido `return err('expired')`, inválido `throw new Error('x')`.
- `ts-views-no-effects`: válido `const n = props.today`, inválidos `localStorage.getItem('k')` y `new Date()`.
- `ts-brand-made-at-home`: válido `const d: Day = parseDay(s)`, inválido `const d = s as Day`.
- `ts-class-name-not-class`: válido `<p className={text.hint}>`, inválido `<p class="a b">`.
- `ts-view-classes-from-looks`: válido `className={layout.grid}`, inválido `className="grid gap-2"`.
- `ts-fallback-named`: válidos `x ?? DEFAULT_DINERS` y `a ?? b`, inválidos `x ?? 0` y `name || ''`.

Para lo que no es ast-grep, `lint/planted/` tiene raíces mínimas y `scripts/check` espera que fallen:

- `lint/planted/looks/`: su propio `.claude/claude-kit.json` y dos `.tsx` con el mismo `className="p-2 text-sm"`. `session-codeintel looks lint/planted/looks` tiene que salir distinto de cero.
- `lint/planted/length/long.ts`: 501 líneas de código, y `oxlint` sobre ese archivo tiene que fallar.
- `src/core/types.test-d.ts` (o un archivo que `tsc` compila): un `@ts-expect-error` con su razón donde un `string` va a un parámetro `Day`, y otro donde una función devuelve un error que su `Result` no declara. Si la marca o la lista de fallas se aflojan, la directiva sobra y `tsc` falla. Cada directiva entra al índice de supresiones, como pide la regla.

### Fallas y unidades en el núcleo

`core/result.ts` define `Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`, con `ok`, `err` y un par de combinadores. `E` es una unión de literales por función, por ejemplo `Result<Batch, 'unknown-recipe' | 'zero-plates'>`, así que el typechecker sostiene la lista. neverthrow (lo que usa generic-app) agrega peso sin ganar nada a esta escala. Importar el JSON es puro: `decodeDocument(raw: unknown): Result<Plan, DecodeError>` en `core/document.ts`, con migraciones por versión. Solo leer el archivo y llamar a `JSON.parse` dentro de un `try` vive en `effects/file.ts`, y el `try` devuelve un `Result`.

Unidades: `Day` es una fecha de calendario `YYYY-MM-DD` sin zona horaria, que es lo que pide `design.md`. También `RecipeId`, `CookingId` (la tanda sale de una cocción), `IngredientId`, `Plates` y `Diners`. Lo que dura una receta o un ingrediente es una duración, y `CODE.md` dice que queda como entero.

## Lo que falta del lado del kit

- `session-codeintel quality` lee solo Python (`facts.py` usa `ast`). Comidainas queda sin gate de cuerpos duplicados. Propuesta: un lector de TypeScript en el kit. `facts.ts` de lane2 muestra que se puede, y el kit también lo necesita para generic-app.
- `layers.py`: agregar `preact` y `@preact/` a `FRAMEWORKS`, mirar también `.tsx` en el núcleo, y generar una regla `ts-no-throw` como la de Swift.
- `session-suppressions`: decidir si `ast-grep-ignore` es un marcador.
