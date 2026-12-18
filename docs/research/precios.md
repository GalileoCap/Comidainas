# De dónde salen precios y descuentos en CABA

Investigado el 2026-12-17 para la fase 6 ([`plan-precios.md`](../plan-precios.md)). [V] es verificado ese día con una consulta propia. [I] es inferido, o sacado de prensa o de terceros.

## Veredicto

| Qué | Fuente | Problema |
| --- | --- | --- |
| Precio por sucursal | SEPA (Precios Claros), diario, CC-BY 4.0, con verdura y carne por kg. | Unos 330 MB por día, sin `Range`. |
| Precio online y promos de góndola | La búsqueda pública de VTEX: Carrefour, Jumbo, Disco, Vea, Día y ChangoMás. | Las condiciones de una promo están sólo en su nombre. |
| Coto | Su buscador, que devuelve JSON. | No se sabe todavía cómo elegir la sucursal. |
| Descuentos bancarios | Los datos detrás de las páginas de Carrefour, Día y Coto. | El tope, si se acumula y las exclusiones vienen en texto. |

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

[V] Las páginas de descuentos bancarios de las cadenas se arman en el navegador o son imágenes, pero los datos detrás se pueden leer (ver abajo). [I] No hay un agregado de todas las cadenas: sólo notas de prensa mensuales y la app de cada banco. Un descuento es cadena, día de la semana, medio de pago, porcentaje (15 a 30 %, a veces 50) y tope de reintegro por día, semana o mes, a veces con mínimo de compra y exclusiones. Ejemplos de 2026: ICBC en Coto los lunes, 20 % con tope de $5.000 al mes. Cuenta DNI los martes de febrero, 15 % con tope de $20.000 por día. Cambian cada mes.

## Descuentos de las cadenas en sus sitios

Verificado el 2026-12-17, para `A52`. La investigación anterior no había encontrado fuente porque miró las páginas armadas y no los datos detrás.

[V] Carrefour arma `/descuentos-bancarios` con una consulta GraphQL persistida, `GetPromotions`, por GET a `/_v/public/graphql/v1`, con el hash `a0d4b1a173de19eaa40b6dc09774b09b05873b4a9a4f25bc7714130ae3207526` del proveedor `valtech.carrefourar-bank-promotions@0.x`. Responde sin credenciales unos 120 kB. `GetCards` y `GetBanks` dan los nombres de las tarjetas y los bancos. Cada promo trae como datos:
- `discount_percentage`, los días (`monday` a `sunday`) y `active_from` y `active_to`.
- los formatos donde vale (`hyper`, `market`, `express`, `maxi`, `ecommerce`) y el banco o la tarjeta.
- `legal`, en texto: el tope ("TOPE DE DESCUENTO DE $10.000 POR SEMANA"), si es acumulable y las exclusiones ("CARNICERÍA", "FRUTAS Y VERDURAS").

Un banco tiene una promo por segmento de tarjeta: Patagonia da 20, 25 o 35 % según la tarjeta. El hash cambia si Carrefour cambia la consulta.

[V] Día pone sus promos en el contenido de `/medios-de-pago-y-promociones`. Con `?__pickRuntime=extensions` viene un JSON de unos 600 kB, y la tarjeta `landing-medios-pago` trae `cards`. Cada una tiene:
- `daysToShow`, `availableOn` (`online`, `store`) y `associatedBanks`, como datos.
- `active` y un título como "Columbia 20% de reintegro".
- `terms`, en texto, con el porcentaje, el tope, la vigencia y "ES ACUMULABLE CON OTRAS OFERTAS".

Hay términos copiados de otra promo y vigencias vencidas en promos activas.

[V] Coto da `GET /rest/model/atg/actors/cProfileActor/getPromocionesMulticanal?enviroment=ag&pushSite=CotoDigital`, unos 70 kB, con `promocionesDigitales` y `promocionesSucursalesFisicas` aparte. Cada una trae:
- `dias` y `textoDescuento` ("30% DE DESCUENTO"), como datos.
- `banco`, como número, y su logo.
- `descripcion` con el medio de pago, y `observacion` con el tope ("Tope de reintegro $25.000 por transacción").

Varias dicen "Aplica en los productos sin oferta". Las de cuotas sin interés no descuentan.

## Promos de góndola por producto

[V] En Carrefour, `PromotionTeasers` y `DiscountHighLight` nombran la promo con sus números:
- "PROMO-2do al 70% Max 8 unidades Combinable LUCCHETTI-Reg-2-70-…" son 2 unidades con 70 % en la segunda.
- "PROMO-3x2 Mi Crf Max 48 unidades…-Reg-3-100-…" es un 3x2 que pide Mi Carrefour.
- "PROMO-Mi CRF -mfl-1-8-Dto de 8% Doble Precio" ya está en `Price`: Carrefour muestra el precio con la tarjeta.
- "PROMO-Exclusivo online 25% Off" vale sólo online.

[V] En Día, `PromotionTeasers` dice "2do al 50%", "3x2" o "2x$2400", y `DiscountHighLight` dice "20%", que ya está en `Price`.

[V] En Coto, `product.dtoDescuentos` trae `textoDescuento` "N%Dto", "70% 2da" o "2x1", con `precioDescuento` por unidad y `comentarios` "No acumulable con otras promos".

Verificado de nuevo el 2026-12-18, para `A53`, con seis búsquedas por cadena:

- [V] En VTEX, cada promo trae `Conditions.MinimumQuantity`. Las que piden un medio de pago traen `Conditions.Parameters` con `RestrictionsBins` (los primeros dígitos de las tarjetas) y `Effects` con `PercentualDiscount`. "Tarjeta Carrefour 15%" y "Cuenta Digital Carrefour 15% Off Viernes" están en casi todos los productos de Carrefour.
- [V] En Carrefour, `DiscountHighLight` dice "PROMO-Mi CRF -mfl-1-9-Dto de 9% Doble Precio" y `Price` ya trae ese 9 %: el precio de góndola de la tienda es el de la tarjeta.
- [V] En Coto, un descuento por cantidad trae `textoLlevando` ("Llevando 2") y `precioDesc`, lo que sale cada unidad llevando esa cantidad. Hay "10%Dto" llevando 2. `product.dtoDescuentosMediosPago` vino vacío en todas.
- [V] En una búsqueda de Coto, el registro de afuera trae sólo el nombre y el id. Los datos están en el registro de adentro.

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
