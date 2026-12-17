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

La app publicada sin plan muestra sólo la primera vez, que necesita el servidor. Estos pasos van antes del próximo push a `main`.

### Ver la arquitectura del VPS

`uname -m` por SSH. Con `x86_64`, `scripts/deploy-server` no necesita el tercer argumento. Con `aarch64`, se lo pasa.

### Crear la app del servidor en OpalStack

En el panel: una app "Proxied Port" llamada `comidainas_api` (anotar el puerto que le da), el dominio `api.comidainas.smplworks.net` con su registro DNS, y un site con ese dominio, la app en `/` y el certificado automático del panel.

### Primer despliegue

1. En el VPS: `mkdir -p ~/apps/comidainas_api && echo COMIDAINAS_PORT=<puerto> > ~/apps/comidainas_api/env`.
2. En la compu: `scripts/deploy-server <host-ssh> apps/comidainas_api`.
3. `curl -si https://api.comidainas.smplworks.net/health` responde 204.

### El cron

`crontab -e` en el VPS:

```
*/10 * * * * ~/apps/comidainas_api/keep
@reboot ~/apps/comidainas_api/keep
17 4 * * * ~/apps/comidainas_api/backup
```

## Después de la primera publicación con el sync

### Medir la RAM en el VPS

Un día después: `ps -o rss= -p $(cat ~/apps/comidainas_api/pid)` (en KiB), y `grep keep: ~/apps/comidainas_api/log` para ver si `keep` lo reinició. El test de carga midió en macOS, no en Linux con musl.

## En cada cambio de `server/`

### Desplegar el servidor

`scripts/deploy-server <host-ssh> apps/comidainas_api` después del commit. Un cambio del protocolo va antes que la app que lo usa.
