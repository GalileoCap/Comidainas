# De dónde salen precios y descuentos en CABA

Investigado el 2026-12-17 para la fase 6 ([`plan-precios.md`](../plan-precios.md)). [V] es verificado ese día con una consulta propia. [I] es inferido, o sacado de prensa o de terceros.

## Veredicto

| Qué | Fuente | Problema |
| --- | --- | --- |
| Precio por sucursal | SEPA (Precios Claros), diario, CC-BY 4.0, con verdura y carne por kg. | Unos 330 MB por día, sin `Range`. |
| Precio online y promos de góndola | La búsqueda pública de VTEX: Carrefour, Jumbo, Disco, Vea, Día y ChangoMás. | Las condiciones de una promo están sólo en su nombre. |
| Coto | Su buscador, que devuelve JSON. | No se sabe todavía cómo elegir la sucursal. |
| Descuentos bancarios | Ninguna legible por máquina. | Se cargan a mano. |

## SEPA

[V] El dataset `sepa-precios` de datos.produccion.gob.ar sigue vivo: se actualizó el 2026-12-17 a las 16:19, con periodicidad diaria y licencia Creative Commons Attribution 4.0. La API de CKAN responde en `https://datos.produccion.gob.ar/api/3/action/package_show?id=sepa-precios`.

[V] Hay siete zips, `sepa_lunes.zip` a `sepa_domingo.zip`, y el de cada día se pisa a las 16:20. Pesan entre 326 y 341 MB comprimidos, unos 12 millones de filas. Adentro va una carpeta por fecha con un zip por comercio, y cada uno trae tres CSV separados por `|`:

- `comercio.csv`, con el CUIT, la razón social y la bandera.
- `sucursales.csv`, con la dirección, lat y lng, el barrio y la provincia (CABA es `AR-C`).
- `productos.csv`, con la sucursal, `id_producto` (el EAN), `productos_ean` (1 si es un EAN real, 0 si es un código interno), la descripción, la presentación, la marca, el precio de lista, el precio de referencia con su cantidad y unidad, y dos promos con precio y leyenda libre.

[V] Coto tiene 124 sucursales, 65 en CABA, y 14.807 productos. La verdura y la carne van con código interno: `ACELGA PAQ` a $1499 la unidad, `ZANAHORIA X KG` a $1499, `PICADA COMUN NOVILLITO X KG` a $5999. Hay errores de carga, como una nalga a $559,9 el kg. Las promos de SEPA son de góndola, y los descuentos bancarios no figuran.

[V] El servidor anuncia `accept-ranges`, pero ante un `Range` devuelve el archivo entero, y por HTTP/2 corta seguido. Hay que bajarlo completo por HTTP/1.1 y con reintentos. Los zips internos vienen sin comprimir, así que se puede leer en streaming y quedarse con las sucursales elegidas.

[V] La API sin documentar de la web de Precios Claros (`d3e6htiiul5ek9.cloudfront.net/prod/`) busca productos en una lista de sucursales, con hasta 100 resultados. Encontró sólo la acelga congelada, con EAN. [I] Muestra sólo productos con EAN, y se puede caer en cualquier momento.

## Tiendas online

[V] Las seis tiendas VTEX responden sin credenciales a `GET /api/catalog_system/pub/products/search?ft=<texto>&_from=0&_to=49`. Los hosts son `www.carrefour.com.ar`, `www.jumbo.com.ar`, `www.disco.com.ar`, `www.vea.com.ar`, `diaonline.supermercadosdia.com.ar` y `www.masonline.com.ar`.

[V] El canal de venta (`sc`) cambia por cadena: Jumbo responde sólo con 32, Carrefour con 1, 3 y 5, Día con 1 y 2. Sin `sc`, todas usan el canal por defecto. `/api/checkout/pub/regions?country=ARG&postalCode=` devuelve las sucursales de la zona, salvo en Disco. Pasar esa región a la búsqueda no cambió el precio. [I] El precio online parece único por canal.

[V] Unas 120 consultas espaciadas no encontraron límite ni bloqueo, y Carrefour cachea 5 minutos. Ningún robots.txt prohíbe `/api/`. Los términos de uso de cada cadena no se encontraron.

[V] Coto está ahora en `www.coto.com.ar`. Su buscador devuelve JSON con `https://www.coto.com.ar/sitios/cdigi/categoria?Ntt=<texto>&format=json`, unos 370 kB por respuesta. Cada producto trae el EAN, el precio, si es pesable, la unidad, las categorías y los descuentos en JSON dentro de un string. El precio de la picada especial coincide con SEPA. [I] `sku.dtoPrice078` y los campos `product.sDisp_NNN` parecen ser precio y disponibilidad por sucursal.

[V] Un producto se pide solo: en VTEX con `?fq=productId:<id>`, y en Coto en `/sitios/cdigi/productos/_/R-<id>-<id>-200?format=json`, unos 30 kB. En VTEX, un producto con `AvailableQuantity` en 0 trae precios sin sentido: Jumbo daba $332 el kg de pechuga. Coto contestó en 0,3 a 9,6 segundos la misma búsqueda, sin importar el user agent.

## Descuentos

[V] VTEX pone las promos de góndola en `commertialOffer.Teasers`. En Carrefour el nombre es como "2do al 70% Max 8 unidades", con `MinimumQuantity`. En Día dice "15%" y `Price` ya trae el descuento. El porcentaje, el tope y la vigencia sólo se sacan del texto.

[V] En Jumbo y Vea, `Teasers` vino vacío. Las promos aparecen como `productClusters` ("20% en Carnes") sin condiciones, y `ListPrice` no tiene sentido. [I] El precio final sale de la simulación de checkout, que no se probó.

[V] Las páginas de descuentos bancarios de las cadenas se arman en el navegador o son imágenes. [I] No hay un agregado legible por máquina: sólo notas de prensa mensuales y la app de cada banco. Un descuento es cadena, día de la semana, medio de pago, porcentaje (15 a 30 %, a veces 50) y tope de reintegro por día, semana o mes, a veces con mínimo de compra y exclusiones. Ejemplos de 2026: ICBC en Coto los lunes, 20 % con tope de $5.000 al mes. Cuenta DNI los martes de febrero, 15 % con tope de $20.000 por día. Cambian cada mes.

## Cómo se une un ingrediente con un producto

[V] VTEX da el EAN, `measurementUnit` (`un` o `kg`), `unitMultiplier` y las categorías. En un producto por kg, `Price` es el precio del kg y `unitMultiplier` el paso de venta (la picada de Carrefour va de a 0,6 kg). Coto da si es pesable y la unidad. SEPA da el precio de referencia con unidades escritas de muchas formas (`kgm`, `KG`, `kgr`, `GRM`, `UNI`).

[V] Un seco de marca tiene el mismo EAN en todas las cadenas. [I] La verdura y la carne usan un código interno por cadena, así que se unen a mano una vez por cadena. Hay cadenas que venden la acelga por paquete y otras por kg.

## Pendiente

- Los términos de uso de cada cadena.
- Si Vea está en SEPA.
- Cómo fijar la sucursal en Coto.
- La simulación de checkout en VTEX, y si Intelligent Search cambia el precio por región.

## Fuentes

- https://datos.produccion.gob.ar/dataset/sepa-precios
- https://www.preciosclaros.gob.ar/terminos_y_condiciones.html
- https://developers.vtex.com/api/openapi/catalog-api
- https://help.vtex.com/docs/tutorials/regionalization
- https://www.iprofesional.com/economia/419985-dias-descuento-cuando-conviene-comprar-cada-cadena-supermercados
- https://www.cronista.com/economia-politica/atencion-supermercados-uno-por-uno-los-bancos-que-ofrecen-descuentos-los-lunes-de-diciembre
- Los endpoints y los robots.txt de cada cadena, consultados el 2026-12-17.
