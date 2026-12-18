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
| `recipes`, `cookings` | `recipes/<id>`, y así |
| `meals`, `daySnacks`, `purchases` | `meals/<clave>`, y así |
| `goals` | Un solo registro, porque una meta no tiene id |
| `bought` | `bought/<día\|ingrediente>`, con valor verdadero |
| `people` | `people/<persona>` |
| `noShopWeekdays`, `noCookDays`, `eaters`, `utensils`, `snacks` | Un registro cada uno |

Un registro borrado queda como lápida, para que el borrado también viaje. La lápida guarda el último valor. La división es pura, en `src/core/sync.ts`, con un test de que partir y volver a armar da el mismo plan. Al armar, las listas (`recipes`, `cookings`, `bought`) quedan ordenadas por clave, así todos los dispositivos llegan al mismo plan.

Un borrado puede cruzarse con un cambio que todavía usa lo borrado: un dispositivo saca una cocción mientras el otro sirve un plato de ella, o saca un ingrediente mientras el otro lo suma a una receta. Al armar el plan, lo borrado que otro registro todavía usa vuelve, con el valor de su lápida. Así el plan siempre se lee, y no se pierde lo que hizo el otro.

### Ids nuevos

Hoy un id nuevo es el prefijo más `plan.seq + 1`. Dos dispositivos sin red darían el mismo id a dos recetas distintas. Con el sync, cada dispositivo tiene un id corto propio, y los ids nuevos lo llevan (`rk3.12`). El id del dispositivo y su `seq` son del dispositivo y no viajan. Nadie usó la app todavía, así que no hay datos viejos que migrar (owner, 2026-12-17).

### Conflictos

Cada registro lleva un reloj lógico híbrido: la hora, un contador y el id del dispositivo. Si dos dispositivos cambian el mismo registro, queda el cambio más nuevo, en todos los dispositivos por igual. El servidor compara relojes y no mira el contenido.

### El protocolo

| Llamada | Qué hace |
| --- | --- |
| `POST /plans` | Crea un plan vacío y devuelve su token. |
| `POST /sync` | Recibe la cola del dispositivo y el último número que vio. Guarda cada registro cuyo reloj es más nuevo, y devuelve los registros con número mayor, más el número nuevo. |
| `POST /token` | Da un token nuevo al plan y anula el viejo. |
| `POST /chain/search` | Busca en la tienda de una cadena y devuelve sus productos con precio (`A50`, [`plan-precios.md`](plan-precios.md), 6d). |
| `POST /chain/prices` | Devuelve el último precio de cada producto pedido que tiene uno (`A50`). |
| `POST /chain/discounts` | Devuelve los descuentos por medio de pago que el servidor leyó de los sitios de Día, Carrefour y Coto (`A52`, [`plan-precios.md`](plan-precios.md), 6f). |

El token va en el encabezado `Authorization`. Son 32 bytes al azar en base64url, y el servidor guarda sólo su SHA-256. Cada llamada valida el token y lo convierte en el plan que puede tocar (CODE.md: un chequeo devuelve una prueba).

### El dispositivo

- Cada edición se guarda en IndexedDB, como hoy, y sus registros cambiados van a una cola, también en IndexedDB.
- La app sincroniza al abrir, al volver la red (`online`), al volver a primer plano y unos segundos después de cada edición. No usa Background Sync, porque Safari en iOS no lo tiene.
- Un registro que llega con un documento de versión más nueva que la de la app no se aplica: la app pide recargar para que el service worker traiga la versión nueva.
- Configuración, sección Sync: el estado (al día, cuántos cambios esperan, el último error), el link para sumar otro dispositivo con su QR, "Token nuevo" y "Salir del plan".

### La primera vez

La app ofrece "Crear un plan nuevo" y "Sumarme a un plan".

- No hay datos locales sin un plan en el servidor (owner, 2026-12-17). La app no muestra nada más hasta crear un plan o sumarse, así que la primera vez necesita red.
- Crear no sube nada: el servidor da un plan vacío y su token, y la app muestra el link para sumar el otro dispositivo.
- Sumarse toma el token de un link (`https://comidainas.smplworks.net/#sumarse=<token>`), que la cámara del celular abre desde el QR, o pegado a mano, y baja el plan.
- El token va después del `#` para que no llegue a ningún log, y la app lo borra de la dirección apenas lo lee.
- Exportar el JSON sigue como respaldo (`A3`, datos en el navegador, con exportar e importar un JSON). Importar reemplaza el contenido del plan, y se sube como cualquier otro cambio.

### El servidor

- Un crate en `server/`, con axum, tokio de un solo hilo y SQLite (`rusqlite` con `bundled`). Una tabla de planes (el digest del token) y una de registros (plan, clave, reloj, valor, número).
- El tope de 50 MB se sostiene limitando cada request a 1 MB y los requests atendidos a la vez a 8: los demás esperan su turno. Una respuesta de `/sync` corta en unos 512 kB y avisa que hay más (`more`), y el dispositivo pide la página siguiente. Un test de carga (`server/tests/load.rs`) manda 16 dispositivos a la vez con el cuerpo más grande que se acepta y mide el RSS máximo: dio 34 a 38 MB en el build de test y 29 MB en release, en macOS. Con 16 a la vez daba 47 MB, demasiado cerca del tope. Si igual pasa de 50 MB, el kernel lo para y systemd lo vuelve a levantar.
- CORS sólo para `https://comidainas.smplworks.net` y el servidor de desarrollo.
- Un binario estático (`x86_64-unknown-linux-musl`), compilado con Nix. No depende de la distribución del servidor.
- Respaldo: una copia diaria de la base, con un timer de systemd. Además, cada dispositivo tiene el plan entero.
- Gates: `cargo fmt --check`, `cargo clippy -D warnings` y `cargo test`, sumados a `scripts/check` y `scripts/test`. El servidor sigue CODE.md: los errores son `Result`, y lo que hace I/O está separado de lo que decide.

### OpalStack

Lo que dicen sus docs (`docs.opalstack.com`, 2026-12-17):

- Es hosting administrado: sin root ni sudo, y no mencionan systemd.
- Un binario propio corre como app "CUS - Proxied Port": el panel le da un puerto, y el proceso se levanta con un script de start. Lo mantiene vivo un cron que corre cada 10 minutos (y `@reboot`) y lo levanta si no está.
- En el VPS del owner hay `systemd --user` con linger, y sus otros servidores corren así, con `MemoryMax`. Es lo que usa este, en vez del cron (2026-12-17).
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
| 5, despliegue | Las units de systemd del servidor y del respaldo, `scripts/deploy-server` y las entradas de `OWED.md`. |

La tanda 1 quedó hecha el 2026-12-17. Un dispositivo nuevo saca su id de 6 caracteres al azar, y un plan importado o borrado conserva el id y el `seq` del dispositivo.

La tanda 2 quedó hecha el 2026-12-17, en `server/`:

- `core.rs` decide sin I/O: la forma de lo que entra y sale, qué versión de un registro queda y qué es un token. La regla `rs-core-no-effects` de ast-grep lo sostiene.
- `store.rs` guarda en SQLite. Sólo `open_plan` y `create_plan` dan un `Access`, y cada lectura y escritura lo pide.
- `http.rs` tiene las llamadas y convierte cada falla en una respuesta `{"error": "<código>"}`: `unauthorized` (401), `malformed`, `bad_stamp` y `bad_key` (400), `too_large` (413) y `stamp_ahead` (422).
- `/sync` recibe `{since, changes}` y devuelve `{records, upTo, more}`. Un registro es `{key, value, deleted, stamp}`, el `Stored` de `src/core/sync.ts`.
- Un stamp de más de un día después del reloj del servidor se rechaza (`stamp_ahead`): un dispositivo con el reloj adelantado ganaría todos los choques.
- `GET /health` responde 204, para ver que el servidor arrancó.
- El puerto y la base salen de `COMIDAINAS_PORT` y `COMIDAINAS_DB`. El servidor escucha sólo en `127.0.0.1`, detrás del proxy de OpalStack.

La tanda 3 quedó hecha el 2026-12-17:

- `src/core/replica.ts` es la copia de los registros en el dispositivo: los registros, la cola, el último stamp y el último número leído. Un cambio local se sella y entra a la cola, y la respuesta del servidor saca de la cola sólo lo que no volvió a cambiar mientras viajaba.
- `src/effects/api.ts` hace las tres llamadas, y `src/effects/sync.ts` decide cuándo: al abrir, al volver la red, al volver a primer plano y 3 segundos después de cada cambio. Expone `startPlan`, `joinPlan`, `replaceToken`, `leavePlan` y el estado (`useSyncStatus`) para las pantallas de la tanda 4.
- Lo que cambió otro dispositivo reemplaza el plan y borra el historial de deshacer, porque deshacer un paso de antes lo desharía también.
- La réplica se guarda en IndexedDB bajo `sync`, al lado del plan.
- `src/effects/api.test.ts` corre contra el servidor de verdad: el setup de vitest (`scripts/test-server.ts`) levanta el binario que compila `cargo test`, así que `scripts/test` corre primero los tests del servidor. Para desarrollar, la configuración `server` de `.claude/launch.json` lo levanta en el puerto 8787, que es el que usa la app en desarrollo.

La tanda 4 quedó hecha el 2026-12-17:

- Sin plan, la app muestra sólo la primera vez (`src/components/welcome/welcome.tsx`): crear un plan nuevo, o pegar el link o el token de otro dispositivo. Si la app abre con `#sumarse=<token>` y el dispositivo no tiene plan, se suma solo y saca el token de la dirección. Si ya tiene otro, avisa que primero hay que salir.
- Configuración, General: Sincronización (el estado y "Sincronizar"), Sumar otro dispositivo (el QR, el link y "Copiar link") y Token y plan ("Token nuevo" y "Salir del plan", cada uno con su confirmación). El QR lo dibuja `uqr`, que llega sólo al abrir esa sección.
- Salir del plan deja el dispositivo sin plan y vuelve a la primera vez. Los otros dispositivos lo siguen teniendo.
- "Empezar de cero" avisa que borra en todos los dispositivos del plan, porque los borrados viajan.

La tanda 5 quedó hecha el 2026-12-17, y el servidor está desplegado desde ese día:

- `scripts/deploy-server <host> [x86_64|aarch64]` compila un binario estático para Linux desde cualquier máquina (el devShell `deploy` del flake: un toolchain de fenix con la std de musl, y `cargo-zigbuild`), y lo sube a `~/apps/comidainas` con el nombre cambiado. Después lo renombra, instala las units de `server/deploy/`, reinicia y prueba `/health`. Sale de 2,1 MB.
- En el VPS, `comidainas.service` corre el servidor con `MemoryMax=50M` y `Restart=always`: si pasa de 50 MB el kernel lo para y systemd lo levanta a los 2 segundos. Probado matándolo con `kill -9`. El log va a `~/logs/apps/comidainas/`, porque el usuario no puede leer el journal.
- `backup` (`comidainas-backup.timer`, cada día a las 4:17) copia la base con `comidainas-server backup`, que usa el backup de SQLite y no necesita `sqlite3` en el VPS. Guarda una copia por día de la semana.
- Si la base vuelve de un respaldo, los dispositivos leen todo de nuevo y vuelven a subir lo que tienen, así no se pierde lo que cambió después del respaldo.
- No corrió en Linux: el binario se compiló, pero el RSS sólo se midió en macOS.

## Decisiones de la sesión

Cada una puede cambiar cuando el owner las mire.

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Qué viaja | Registros con clave, no el documento entero. | El plan lo usan dos personas. Con el documento entero, el cambio de uno pisa el del otro. |
| Conflicto en un registro | Queda el más nuevo según un reloj lógico híbrido. | Es simple, todos los dispositivos llegan a lo mismo, y para dos personas un choque en el mismo registro es raro. |
| Ids nuevos | Llevan el id del dispositivo. | Con `seq` solo, dos dispositivos sin red dan el mismo id. |
| Un borrado que otro todavía usa | Lo borrado vuelve. | Sacar la referencia perdería lo que hizo el otro, y dejarla haría que el plan no se lea. |
| Orden de las listas | Por clave. | Todos los dispositivos arman el mismo plan, y el recomendador propone lo mismo en todos. |
| Dónde va el token | En `Authorization`, y en el link después del `#`. | Ni el servidor ni ningún proxy lo guarda en un log. |
| El link de sumarse | Un link con QR, que la cámara del celular abre. | No hace falta un lector de QR dentro de la app. |
| Proceso en OpalStack | Cron cada 10 minutos y `@reboot`. | Sin root no hay systemd, y es lo que usa su instalador de Node. |
