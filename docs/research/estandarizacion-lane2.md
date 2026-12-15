# La estandarización de la UI en lane2, y qué toma Comidainas

Resumen de la revisión que hizo un subagente del frontend de lane2 el 2026-12-14. Sostiene `A23`. No copia código de lane2: describe los patrones.

## Qué hace lane2

- **Layouts de página.** Son diez (lista, registro, sub-registro, secciones, resumen, tarjetas, flujo, lienzo, documento y callejón sin salida), cada uno un componente. El encabezado es un objeto de datos (título, subtítulo, migas, acciones tipadas) y el espaciado lo pone el layout. Un mapa asigna un layout a cada página ruteada, y un gate falla si una página no dibuja el suyo.
- **Un slot es dato salvo que tenga el contenido propio de la página.** Título, marcas, hechos y acciones son datos. El cuerpo es `ReactNode`.
- **Componentes estándar por "set".** Hubo un set por cosa que se dibuja (títulos, chips, botones, tarjetas, formularios, estados, diálogos, avisos, grises, íconos, tiempo, números, tipografía y más). Cada uno siguió el mismo ciclo: un relevamiento con conteos, cuatro o cinco decisiones del owner, las piezas con su entrada de catálogo, las migraciones de páginas, el gate y capturas de antes y después.
- **Catálogo sólo de desarrollo.** Hay un `<nombre>.catalog.tsx` al lado de cada componente, que exporta una entrada con su nivel (layout, estándar, especial), cuándo usarlo, variantes vivas con datos de muestra y un playground. `import.meta.glob` las junta sin lista central, y la ruta existe sólo con `import.meta.env.DEV`.
- **Enforcement.** Son unos 45 gates en TypeScript, cada uno con una lista de excepciones que sólo se achica y una prueba contra un proyecto plantado, más `@shadcn/lint` en oxlint para valores arbitrarios, colores crudos y estilos en línea.

## Lo débil, según la revisión

- Los gates prohíben las clases familia por familia (unas 10.000 líneas), y la regla de causa, "una página no escribe `className`", nunca se construyó. Una página todavía puede escribir `flex gap-7 px-5`.
- No hay primitivos de espaciado: el gap está escrito a mano en cada layout.
- El nivel "especial" existe en el tipo pero no tiene entradas, aunque el owner pidió una demo por componente especial.
- Que el catálogo no llegue al build se comprobó a mano una vez, sin gate.
- Cubrir el catálogo quiere decir "alguna entrada importa el componente", no que muestre sus variantes.

## Qué toma Comidainas

- El catálogo con sus tres niveles, al lado de cada componente, en `#/catalogo` sólo en desarrollo, y todo componente exportado con su entrada, los especiales incluidos.
- Un solo layout, `Page`, con el encabezado como datos: seis pantallas no justifican diez layouts. Lo propio de una pantalla es un componente especial.
- La regla de causa como gate ast-grep: una vista no escribe `className`, `style` ni elementos HTML.
- `Row` y `Stack` con el espacio como token, la escala tipográfica y los radios en el tema, y `@shadcn/lint` en oxlint.
- Un gate que busca una palabra centinela del catálogo en el build.
