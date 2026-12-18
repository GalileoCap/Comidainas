# Lo que queda por hacer fuera del código

## Antes de publicar por primera vez

### Activar GitHub Pages

Hecho el 2026-12-14: `main` está en `GalileoCap/Comidainas` y el workflow `pages` publicó en `comidainas.smplworks.net`.

## Después de la primera publicación

### Forzar HTTPS

Hecho el 2026-12-15: el certificado ya estaba emitido y el owner marcó Enforce HTTPS.

### Publicar en cada push

Hecho el 2026-12-14: el workflow `pages` corre en cada push a `main`.

## Antes de publicar la app con el sync

### Ver la arquitectura del VPS

Hecho el 2026-12-17: `x86_64`.

### Crear la app del servidor en OpalStack

Hecho el 2026-12-17 por el owner: la app `comidainas` en el puerto 11140, con el dominio `api.comidainas.smplworks.net`.

### Primer despliegue

Hecho el 2026-12-17: `~/apps/comidainas/env` tiene el puerto, `scripts/deploy-server opal` desplegó, y `/health` responde 204 desde afuera.

### El cron

Hecho el 2026-12-17 sin cron: el servidor y el respaldo diario son units de `systemd --user` que instala `scripts/deploy-server`.

## Después de la primera publicación con el sync

### Medir la RAM en el VPS

Un día después: `systemctl --user show comidainas -p MemoryPeak,NRestarts` en el VPS. Un `NRestarts` mayor a 0 sin despliegues de por medio quiere decir que pasó los 50 MB o se cayó, y `~/logs/apps/comidainas/server.log` dice cuándo arrancó cada vez. Quedó en 1 el 2026-12-17 por la prueba de matarlo. El test de carga midió en macOS, no en Linux con musl.

## Después de desplegar los precios de las cadenas

### Probar que el VPS llega a las cadenas

El servidor sale a las tiendas de Coto y de las VTEX (`A50`). Desde la app publicada, en la ficha de un ingrediente con un local de cadena, "Buscar en …" tiene que traer productos. Si no, `~/logs/apps/comidainas/server.log` dice "a chain's store" con el error, que puede ser un bloqueo de la cadena al VPS (`docs/plan-precios.md`, Abierto). Un día después, `MemoryPeak` como en "Medir la RAM en el VPS": una búsqueda de Coto lee unos 300 kB de JSON.

## En cada cambio de `server/`

### Desplegar el servidor

`scripts/deploy-server opal` después del commit. Un cambio del protocolo va antes que la app que lo usa.
