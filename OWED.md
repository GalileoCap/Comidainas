# Lo que queda por hacer fuera del código

## Antes de publicar por primera vez

### Activar GitHub Pages

Hecho el 2026-12-14: `main` está en `GalileoCap/Comidainas` y el workflow `pages` publicó en `comidainas.smplworks.net`.

## Después de la primera publicación

### Forzar HTTPS

Sin HTTPS el service worker no se registra, así que la app no anda offline (`C1`). GitHub emite el certificado del dominio solo, en hasta una hora después de publicar. Cuando `https://comidainas.smplworks.net/` abra sin error de certificado, marcar Enforce HTTPS en Settings, Pages.

### Publicar en cada push

El workflow corre sólo a mano, desde la pestaña Actions. Para publicar en cada push a `main`, agregar `push: { branches: [main] }` bajo `on:` en `.github/workflows/pages.yml`.
