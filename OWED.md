# Lo que queda por hacer fuera del código

## Antes de publicar por primera vez

### Activar GitHub Pages

El workflow `.github/workflows/pages.yml` está escrito y apagado: corre sólo a mano. Publicar es del owner (`docs/implementacion.md`, paso 6). Para activarlo:

1. La app se sirve en la raíz de `comidainas.smplworks.net` (`base: "/"` en `vite.config.ts`). En Settings, Pages, elegir "GitHub Actions" como fuente, poner ese dominio en Custom domain y marcar Enforce HTTPS cuando GitHub lo permita. Con Actions no hace falta un archivo `CNAME`.
2. El DNS de `comidainas.smplworks.net` es un `CNAME` al `<usuario>.github.io` de la cuenta dueña del repositorio.
3. Pushear `main` y correr el workflow `pages` desde la pestaña Actions.
4. Para publicar en cada push a `main`, agregar `push: { branches: [main] }` bajo `on:` en el workflow.
