# Plan del sync

Del 2026-12-17. Sirve a `O12` (uso el mismo plan en cada dispositivo, con o sin red), y el mecanismo es `A45` (sync por registro contra un servidor propio en Rust, con un token por plan). Va en tandas, y cada una termina en commits con los gates en verde.

## Lo que decidió el owner

El 2026-12-17, en sus palabras: "Siendo que para la fase 6 vamos a necesitar hacer un servidor igual".

| Tema | Decisión |
| --- | --- |
| Servidor | En Rust, con 50 MB de RAM como máximo, en el VPS de OpalStack, detrás de `api.comidainas.smplworks.net`. |
| Core | Sigue en TypeScript. El servidor guarda y reparte los cambios sin entenderlos. Se lleva a Rust el día que el servidor tenga que calcular algo del plan. |
| Qué ve el servidor | El plan en claro. |
| Acceso | Sin cuentas: un token por plan. La primera vez que se entra, la app ofrece crear un plan nuevo o sumarse a uno con su token. |
| Offline | La app ya es una PWA offline (`vite-plugin-pwa`). Lo que se cambia sin red se sube al volver. |

Esto cambia `C1` (sin servidor, en GitHub Pages, offline y liviana): el sync es la segunda pieza con servidor, después del scraper, y la app sigue andando sin él.

## Cómo funciona

```mermaid
sequenceDiagram
  participant A as Dispositivo A
  participant S as api.comidainas
  participant B as Dispositivo B
  A->>A: edita, guarda en IndexedDB y en la cola
  A->>S: POST /sync (cola, desde=n)
  S->>S: guarda cada registro si su reloj es más nuevo
  S-->>A: registros con número > n
  B->>S: POST /sync (cola vacía, desde=m)
  S-->>B: los registros de A
  B->>B: los aplica al plan local
```

### Registros

El plan se parte en registros, cada uno con su clave. Sync mueve registros, no el documento entero, así que dos personas que cambian cosas distintas no se pisan.

| Parte del plan | Clave |
| --- | --- |
| `ingredients`, `stock`, `lasting` | `ingredients/<id>`, y así |
| `recipes`, `goals`, `cookings` | `recipes/<id>`, y así |
| `meals`, `daySnacks`, `purchases` | `meals/<clave>`, y así |
| `bought` | `bought/<día\|ingrediente>`, con valor verdadero |
| `people` | `people/<persona>` |
| `noShopWeekdays`, `noCookDays`, `eaters`, `utensils`, `snacks` | Un registro cada uno |

Un registro borrado queda como lápida, para que el borrado también viaje. La división es pura: `planRecords(plan)` y `applyRecords(plan, records)` en `src/core/sync.ts`, con un test de que partir y volver a armar da el mismo plan.

### Ids nuevos

Hoy un id nuevo es el prefijo más `plan.seq + 1`. Dos dispositivos sin red darían el mismo id a dos recetas distintas. Con el sync, cada dispositivo tiene un id corto propio, y los ids nuevos lo llevan (`r12-k3`). Los ids viejos no cambian.

### Conflictos

Cada registro lleva un reloj lógico híbrido: la hora, un contador y el id del dispositivo. Si dos dispositivos cambian el mismo registro, queda el cambio más nuevo, en todos los dispositivos por igual. El servidor compara relojes y no mira el contenido.

### El protocolo

| Llamada | Qué hace |
| --- | --- |
| `POST /plans` | Crea un plan con los registros del dispositivo y devuelve su token. |
| `POST /sync` | Recibe la cola del dispositivo y el último número que vio. Guarda cada registro cuyo reloj es más nuevo, y devuelve los registros con número mayor, más el número nuevo. |
| `POST /token` | Da un token nuevo al plan y anula el viejo. |

El token va en el encabezado `Authorization`. Son 32 bytes al azar en base64url, y el servidor guarda sólo su SHA-256. Cada llamada valida el token y lo convierte en el plan que puede tocar (CODE.md: un chequeo devuelve una prueba).

### El dispositivo

- Cada edición se guarda en IndexedDB, como hoy, y sus registros cambiados van a una cola, también en IndexedDB.
- La app sincroniza al abrir, al volver la red (`online`), al volver a primer plano y unos segundos después de cada edición. No usa Background Sync, porque Safari en iOS no lo tiene.
- Un registro que llega con un documento de versión más nueva que la de la app no se aplica: la app pide recargar para que el service worker traiga la versión nueva.
- Configuración, sección Sync: el estado (al día, cuántos cambios esperan, el último error), el link para sumar otro dispositivo con su QR, "Token nuevo" y "Salir del plan".

### La primera vez

La app ofrece "Crear un plan nuevo" y "Sumarme a un plan".

- Crear sube el plan local, que puede estar vacío, y muestra el link para sumar el otro dispositivo.
- Sumarse toma el token de un link (`https://comidainas.smplworks.net/#sumarse=<token>`), que la cámara del celular abre desde el QR, o pegado a mano. El plan local se reemplaza por el del servidor, después de avisar si tenía algo.
- El token va después del `#` para que no llegue a ningún log, y la app lo borra de la dirección apenas lo lee.
- Exportar e importar el JSON siguen como están (`A3`, datos en el navegador, con exportar e importar un JSON).

### El servidor

- Un crate en `server/`, con axum, tokio de un solo hilo y SQLite (`rusqlite` con `bundled`). Una tabla de planes (el digest del token) y una de registros (plan, clave, reloj, valor, número).
- El tope de 50 MB se sostiene limitando cada request a 1 MB y las conexiones simultáneas a 16. Un test de carga mide el RSS máximo, y el cron de salud lo reinicia si pasa de 50 MB.
- CORS sólo para `https://comidainas.smplworks.net` y el servidor de desarrollo.
- Un binario estático (`x86_64-unknown-linux-musl`), compilado con Nix. No depende de la distribución del servidor.
- Respaldo: una copia diaria de la base con `sqlite3 .backup`, por cron. Además, cada dispositivo tiene el plan entero.
- Gates: `cargo fmt --check`, `cargo clippy -D warnings` y `cargo test`, sumados a `scripts/check` y `scripts/test`. El servidor sigue CODE.md: los errores son `Result`, y lo que hace I/O está separado de lo que decide.

### OpalStack

Lo que dicen sus docs (`docs.opalstack.com`, 2026-12-17):

- Es hosting administrado: sin root ni sudo, y no mencionan systemd.
- Un binario propio corre como app "CUS - Proxied Port": el panel le da un puerto, y el proceso se levanta con un script de start. Lo mantiene vivo un cron que corre cada 10 minutos (y `@reboot`) y lo levanta si no está.
- El subdominio y el certificado se configuran en el panel: dominio, site y app en `/`, con el certificado automático que da el panel.
- Los servidores corren AlmaLinux 9 o CentOS 7. Los docs no dicen la arquitectura: se confirma con `uname -m` antes del primer despliegue.

`scripts/deploy-server` copia el binario por SSH y reinicia el proceso. Lo corre el owner, porque publicar es del owner. Lo que hay que hacer en el panel va a `OWED.md`.

## Tandas

| Tanda | Qué entra |
| --- | --- |
| 1, registros | `src/core/sync.ts`: partir el plan en registros, aplicar registros, el reloj híbrido, ids con el dispositivo. Con tests. |
| 2, servidor | `server/` con las tres llamadas, SQLite, los límites y el test de carga. Rust al flake, y sus gates a `scripts/check`. |
| 3, cliente | La cola en IndexedDB, las llamadas al servidor y cuándo sincroniza, en `src/effects/`. Probado contra el servidor local. |
| 4, pantallas | La primera vez (crear o sumarse), la sección Sync de Configuración y el QR (cargado sólo al abrir esa sección, por el tope de 200 kB). |
| 5, despliegue | El script de start, el cron de salud y el de respaldo, `scripts/deploy-server` y las entradas de `OWED.md`. El despliegue lo hace el owner. |

## Decisiones de la sesión

Cada una puede cambiar cuando el owner las mire.

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Qué viaja | Registros con clave, no el documento entero. | El plan lo usan dos personas. Con el documento entero, el cambio de uno pisa el del otro. |
| Conflicto en un registro | Queda el más nuevo según un reloj lógico híbrido. | Es simple, todos los dispositivos llegan a lo mismo, y para dos personas un choque en el mismo registro es raro. |
| Ids nuevos | Llevan el id del dispositivo. | Con `seq` solo, dos dispositivos sin red dan el mismo id. |
| Dónde va el token | En `Authorization`, y en el link después del `#`. | Ni el servidor ni ningún proxy lo guarda en un log. |
| El link de sumarse | Un link con QR, que la cámara del celular abre. | No hace falta un lector de QR dentro de la app. |
| Proceso en OpalStack | Cron cada 10 minutos y `@reboot`. | Sin root no hay systemd, y es lo que usa su instalador de Node. |
