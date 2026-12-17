---
id: A45
from: [O12]
source: owner
status: decided 2026-12-17
kind: behaviour
implemented_by: [docs/plan-sync.md, src/core/sync.ts, src/effects/device.ts, server/src/core.rs, server/src/store.rs, server/src/http.rs, src/core/replica.ts, src/effects/api.ts, src/effects/sync.ts, src/components/welcome/welcome.tsx, src/components/settings/sync.tsx]
proven_by: [src/core/sync.test.ts, server/tests/protocol.rs, server/tests/load.rs, src/effects/api.test.ts]
supersedes: []
---

# A45 Sync por registro contra un servidor propio en Rust, con un token por plan

El servidor es del owner: en Rust, con 50 MB de RAM como máximo, en OpalStack, detrás de `api.comidainas.smplworks.net`. Guarda el plan en claro y no lo entiende. Sin cuentas: un token por plan, y la primera vez la app ofrece crear un plan o sumarse a uno. El core sigue en TypeScript. La sesión decidió el resto: el plan viaja en registros con clave, un conflicto en el mismo registro lo gana el más nuevo según un reloj lógico híbrido, los ids nuevos llevan el id del dispositivo, y lo borrado que otro registro todavía usa vuelve. No hay datos locales sin un plan en el servidor, y crear un plan no sube nada (owner).

## Context

El owner, el 2026-12-17: "Siendo que para la fase 6 vamos a necesitar hacer un servidor igual". Propuso además reescribir el core en Rust y compilarlo a wasm. Lo dejó para cuando el servidor tenga que calcular algo del plan, porque el sync no lo necesita.

## Options

- Dropbox en la carpeta de la app, un repo privado de GitHub, Google Drive: sin servidor propio, pero mueven el documento entero, y con dos personas un cambio pisa el otro. Están en `docs/implementacion.md`, sección Después.
- Cifrar en el dispositivo con una clave que sale del token: el owner prefirió el plan en claro.
- Un token por dispositivo, que se revoca solo: el owner prefirió uno por plan, que se cambia entero.

## Consequences

Hay un servidor que mantener, con su respaldo. Quien tenga el token puede leer y cambiar el plan, y el operador del VPS lo puede leer. Un choque en el mismo registro pierde el cambio más viejo sin avisar. Se deshace si los choques resultan frecuentes o si el servidor no se sostiene en 50 MB.
