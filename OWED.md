# Lo que queda por hacer fuera del código

## Antes de publicar por primera vez

### Activar GitHub Pages

El workflow `.github/workflows/pages.yml` está escrito y apagado: corre sólo a mano. Publicar es del owner (`docs/implementacion.md`, paso 6). Para activarlo:

1. El repositorio en GitHub se llama `comidainas`, porque la app se sirve en `/comidainas/` (`base` en `vite.config.ts`). Con otro nombre, cambiar `base`.
2. En Settings, Pages, elegir "GitHub Actions" como fuente.
3. Pushear `main` y correr el workflow `pages` desde la pestaña Actions.
4. Para publicar en cada push a `main`, agregar `push: { branches: [main] }` bajo `on:` en el workflow.
