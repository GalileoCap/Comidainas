# Plan de la fase 6: precios, locales y descuentos

Del 2026-12-17. Sirve a `O8` (compro cada cosa donde y cuando sale menos, sin buscarlo yo), con `A7` (precios, locales y descuentos, con un scraper que puede tener servidor). Los mecanismos son `A46` (locales con precios, e idas de día y local), `A49` (descuentos por medio de pago, cargados a mano) y `A50` (precios de las cadenas por el servidor del sync). Las fuentes de precios están en [`research/precios.md`](research/precios.md). Va en tandas, y cada una termina en commits con los gates en verde.

## Lo que decidió el owner

El 2026-12-17:

| Tema | Decisión |
| --- | --- |
| Locales | Cadenas de supermercados, con precios que se bajan solos, y locales de barrio, como la verdulería, con precios a mano. |
| Zona | CABA. |
| Descuentos | Cuentan sólo los de los medios de pago que el owner marca en Configuración, por nombre, sin números de tarjeta. |
| Precio a mano | Se pone al tildar la compra, y no ponerlo no agrega pasos. |

## Cómo funciona

```mermaid
flowchart LR
  T[Tildar con precio] --> P[Precios por local]
  S[Servidor: precios de las cadenas] --> P
  D[Descuentos por medio de pago] --> E
  P --> E[Elegir día y local de cada compra]
  E --> L[Lista por ida: día y local]
```

Un local es un nombre, y puede ser de una cadena (Coto, Carrefour, Jumbo, Disco, Vea, Día o ChangoMás). Un ingrediente tiene un precio por local, por la unidad del ingrediente (`A42`): por kg, por litro o por unidad. Cada precio guarda de cuándo es y si se cargó a mano o vino de la cadena.

Una ida pasa a ser un día y un local. La lista elige, para cada cosa, la ida donde sale menos, sin salirse de los días que la deja comprar su frescura. Un local vende algo si tiene precio de eso, y lo que no tiene precio en ningún local va al local principal.

## 6a: locales y precios a mano

1. Configuración, Plan: los locales, con su nombre y su cadena, y cuál es el principal. Sin locales, la app sigue como hoy.
2. Al tildar un ítem, además de la cantidad comprada (`A43`), se puede poner lo que se pagó y dónde. El local de entrada es el de la ida. Queda como el precio de ese local, por unidad del ingrediente.
3. La ficha del ingrediente muestra el último precio en cada local, con su fecha, y deja corregirlo.
4. La lista muestra cuánto sale cada ida y la semana, con lo que tiene precio, y cuántas cosas no tienen.

La tanda quedó hecha el 2026-12-17 (`A46`):

- Los locales están en Configuración, Plan.
- Al tildar, "¿Cuánto pagaste?" abre una ventana con lo pagado en total y el local. Ofrece primero el local del último precio del ingrediente, y si no hay, el principal.
- Un ingrediente que pasa a una unidad que no convierte pierde sus precios.

## 6b: dónde y cuándo

1. Las idas son (día, local). La búsqueda es exhaustiva, porque el tamaño es chico: hasta 7 días, pocos locales y pocas idas por semana.
   - Primero, los días: los conjuntos de días con la cantidad mínima de idas que cubre todo, como hoy (`A6`), y además los que tienen una más.
   - Después, en cada día, qué locales: cada cosa va al local más barato del día entre los elegidos, o a una ida anterior dentro de su ventana si ahí sale menos.
2. Una ida de más, sea otro día u otro local el mismo día, se acepta sólo si ahorra más que un monto que el owner pone en Configuración. De entrada son $3.000.
3. Entre dos opciones con el mismo costo gana la que compra más tarde, que es la más fresca, como hoy.
4. La lista muestra el ahorro frente a comprar todo en el local principal con las mismas idas. Es la medida de `O8`.

La tanda quedó hecha el 2026-12-17 (`A46`), sólo con los locales. Los días siguen siendo los de `A6`: sin descuentos por día, comprar algo otro día no cambia su precio. Los días se vuelven a elegir en 6c.

- `src/core/trip-stores.ts` prueba cada conjunto de locales de cada día, siempre que haya hasta 8 locales además del principal. Con más, sólo pares. Un local vende lo que tiene precio ahí, y el principal vende todo: lo que no tiene precio ahí lo cuenta al precio más barato de otro local, así no gana ni pierde por eso.
- La lista agrupa por local cuando la ida va a más de uno, con lo que sale cada parte. Abajo dice lo que sale la ida, cuánto menos que todo en el principal y cuántas cosas no tienen precio.
- El encabezado de la Semana dice cuánto salen las compras que faltan.
- "Otro local en la misma ida ahorra al menos" está en Locales, con $3.000 de entrada.

## 6c: descuentos

1. Configuración, Plan, Locales: los medios de pago del owner, por nombre (un banco, una billetera).
2. Un descuento es un local o una cadena, los días de la semana, un medio de pago, un porcentaje, un tope de reintegro (por compra, por semana o por mes), hasta cuándo vale y, opcionalmente, sólo un grupo de alimentos (carnes, verduras). Se cargan a mano: no hay una fuente que se pueda leer sola ([`research/precios.md`](research/precios.md)).
3. Sólo cuentan los descuentos de los medios de pago del owner. La elección de 6b los aplica a la ida de ese día y local, hasta el tope. Uno vencido se muestra tachado hasta que se borra.

La tanda quedó hecha el 2026-12-17 (`A49`):

- Configuración, Plan tiene "Medios de pago" y "Descuentos". Un descuento se carga en una ventana: dónde (un local o toda una cadena de los locales del owner), los días, con qué se paga, el porcentaje, si es sólo para carnes, frutas y verduras o pescados, el tope por compra, semana o mes, y hasta cuándo. Sacar un medio de pago saca sus descuentos, y sacar un local, los de ese local.
- Cada parada de la ida paga con el descuento que más devuelve ahí, hasta lo que le queda al tope. La lista lo dice en el encabezado de la parada: "pagá con ICBC: $ 1.500 menos". Los topes por semana o por mes se cuentan de la primera ida en adelante. Lo ya pagado antes de hoy no descuenta del tope, porque la app no sabe con qué se pagó.
- `src/core/trips.ts` vuelve a elegir los días. Prueba los días mínimos de `A6` (compras con el mínimo de idas), cada uno de esos días cambiado por otro de los próximos 14, y los mínimos con un día más. En cada conjunto, cada cosa va al día de su ventana donde sale menos con descuento, y en un empate, al más tardío. Gana el conjunto más barato, cada ida de más a `extraTrip`, y en un empate, los días mínimos. Sin descuentos los días son los de `A6`.
- Para elegir el día de cada cosa se usa el porcentaje sin el tope, y para elegir el conjunto, el total con los topes.
- El ahorro de la lista sigue siendo frente a todo en el principal, a precio de lista: incluye lo que ahorran los descuentos.

## 6d: precios de las cadenas

1. El servidor del sync (`A45`) suma dos llamadas, con el mismo token del plan, para no ser un proxy abierto:
   - `GET /precios/buscar?cadena=&q=` busca en la tienda de la cadena (VTEX o Coto) y devuelve nombre, id, unidad, paso de venta y precio. La app no puede llamar a las tiendas directo, por CORS.
   - `POST /precios` recibe una lista de productos `{cadena, id}` y devuelve el último precio de cada uno, con el texto de su promo de góndola.
2. El servidor guarda los precios en SQLite. Un timer diario refresca los productos pedidos en los últimos 30 días, de a uno por segundo, y un producto que nunca se bajó se baja al pedirlo.
3. En la ficha del ingrediente, cada local de una cadena tiene "Buscar en la cadena": se elige el producto una vez. Si la cadena lo vende por paquete y el ingrediente se cuenta en kg, se pide cuánto pesa el paquete (o se usa el de la descripción).
4. La app pide los precios al abrir y al volver la red, como el sync. Sin red usa los últimos que bajó. Un precio a mano más nuevo que el de la cadena gana.
5. Una promo de góndola se muestra como texto. Las de forma "N%" y "2do al N%" se aplican cuando la cantidad llega.

La tanda quedó hecha el 2026-12-17 (`A50`), con estos cambios al plan:

- Las dos llamadas son `POST /chain/search` (`{chain, q}`) y `POST /chain/prices` (`{products: [{chain, id}]}`), como las otras del servidor, con el token del plan. El servidor sale a las tiendas de a una llamada por vez, con 9 segundos de espera: Coto tarda de un tercio de segundo a nueve.
- En vez de un timer diario, el servidor tiene un lazo que baja un producto por segundo mientras haya alguno pedido en los últimos 30 días y sin probar hace 20 horas, primero los que nunca se bajaron. Un producto pedido por primera vez tiene precio al minuto, y la app lo toma al abrir o al volver la red. Al unirlo, la app ya pone el precio que trajo la búsqueda.
- El precio de VTEX (`Price`) ya trae el descuento de góndola sin condiciones, y el de Coto se toma con su "N%Dto". Las promos con condiciones, como "2do al 70%" o "35% con tarjeta Carrefour", se muestran como texto y no se aplican: casi todas piden una tarjeta de la cadena o una cantidad mínima. Un producto sin stock queda afuera, porque su precio no significa nada.
- El precio de la cadena se guarda en el plan como el de cada local de esa cadena, marcado como de la cadena y con su promo, así la elección de 6b y 6c lo usa igual que uno a mano. Uno a mano del mismo día o más nuevo gana. Unir es por ingrediente y cadena (`plan.products`), con cuánto de la unidad del ingrediente trae uno del producto: la app lo adivina de un kg, del peso o el volumen del nombre ("x 500 Gr"), o uno para algo que se cuenta por pieza, y el owner lo corrige.
- La ficha del ingrediente tiene "Producto de Coto" con "Buscar en Coto", o el producto unido con Cambiar y Desunir. El precio de la cadena dice "de la cadena" y la promo.
- Buscar necesita el plan en el servidor. Sin él, la ventana lo dice.

## Lo que pidió el owner al ver 6d

El 2026-12-17, después de 6d:

| Tema | Decisión |
| --- | --- |
| Unir productos | Lo hace la app, no el owner. El producto se elige una vez y queda, y el owner lo puede cambiar. |
| Descuentos que no se acumulan | Cada descuento dice si se acumula con la promo de góndola. Si no, cuenta el mayor de los dos. |
| Tarjetas de las cadenas | El owner tiene las de Carrefour, Día y Coto, así que las promos que las piden cuentan. |
| Promos por cantidad | Casi siempre las toma. Si lo que se pide no llega a la cantidad, la lista propone llevar de más cuando no se echa a perder. |
| Cadenas | Va sólo a Día, Carrefour y Coto, que tiene cerca. Los sitios de las tres publican los descuentos de bancos y tarjetas con sus condiciones, y la app los lee de ahí. |

## 6e: los productos se unen solos (`A51`)

1. Al abrir y al volver la red, después de los precios, la app busca en cada cadena de los locales del owner cada alimento que no tiene producto de esa cadena. Lo hace de a uno, en segundo plano.
2. El producto se elige en el núcleo, por el nombre:
   - Todas las palabras del alimento tienen que estar en el nombre del producto. Se comparan sin tildes y sin el plural.
   - Se descarta lo elaborado que el nombre del alimento no dice: "sopa", "salsa", "puré", "caldo", "jugo", "sabor", "galletitas" y parecidas.
   - Si el alimento se cuenta en kg o en litros, tiene que poder sacarse cuánto trae el producto.
   - Gana el que nombra antes al alimento y, entre esos, el más barato por unidad del alimento.
3. El producto unido queda. La ficha del ingrediente lo muestra con Cambiar y Desunir, como hasta ahora. Uno que el owner desunió no se vuelve a unir solo: queda marcado como "sin producto".
4. Un alimento sin producto que sirva no se vuelve a buscar ese día.
5. El servidor guarda cada búsqueda 20 horas, así abrir la app en dos dispositivos no repite las llamadas a las cadenas.

La tanda quedó hecha el 2026-12-17 (`A51`):

- `src/core/product-match.ts` compara las palabras sin tildes, sin plural y sin género. Descarta lo elaborado, lo envasado y los platos que llevan el alimento: salsa, puré, lata, remojado, ñoquis, medallones y parecidos. Lo congelado o bebible gana sólo si no hay otra cosa.
- Para un alimento que se cuenta por pieza, el tamaño sale también de cuántas trae el paquete ("x 30u", "30 Un.").
- Probado contra las tres cadenas con 15 alimentos comunes. Eligió bien casi todos. Coto busca mal "arroz" y devuelve legumbres, y ahí no une nada. Carrefour no tiene tomate suelto en su tienda online y une el cherry.

## 6f: los descuentos de las cadenas, leídos de sus sitios (`A52`)

1. El servidor baja una vez por día los descuentos de Día, Carrefour y Coto (fuentes en [`research/precios.md`](research/precios.md)) y los da en `POST /chain/discounts`. Cada uno trae:
   - la cadena y los días de la semana.
   - el medio de pago, por el nombre que le da la cadena.
   - el porcentaje y el tope en pesos, por compra, semana o mes.
   - la compra mínima, hasta cuándo vale y si se acumula con las promos de góndola.
   - los grupos de alimentos que excluye.
   - en Carrefour, en qué formatos de local vale.
2. Sólo cuentan los que valen en el local, no los de la tienda online. En Coto vienen aparte. En Día, `availableOn.store`. En Carrefour, el formato del local: el local de Carrefour gana un campo "formato" (Hiper, Market, Express o Maxi), y la app lo adivina del nombre.
3. Configuración, Medios de pago, pasa a ser una lista para tildar: los medios que nombran los descuentos de las cadenas del owner, más los que el owner agrega a mano. El owner tilda los que tiene, y sólo cuentan los descuentos de esos. Las tarjetas de las cadenas (Mi Carrefour, ClubDía, Comunidad Coto) van en la misma lista.
4. Los descuentos cargados a mano siguen, para los locales de barrio. Un descuento de una cadena no se edita: si está mal, se puede apagar.
5. Un descuento que no se acumula se aplica sólo a lo que no tiene promo de góndola, o a lo que la tiene si ahorra más que ella. El cálculo parte del precio de lista: el de góndola o el del medio de pago, el menor.
6. La compra mínima se cumple con lo que se compra en esa parada.

La parte del servidor quedó hecha el 2026-12-17 (`A52`), en `server/src/discounts.rs`:

- El lazo de los precios lee primero los descuentos de una cadena cuando pasaron 20 horas y alguien los pidió en el último mes. Día se lee del bloque de contenido de la página, que tiene las promos que se muestran: las propiedades del bloque traen otras, viejas.
- Un medio de pago tiene el mismo nombre en las tres cadenas ("Banco Columbia", "Naranja X", "Cuenta DNI"), así un tilde vale para todas. En Carrefour cuenta el banco, y la tarjeta sólo cuando no nombra banco.
- Quedan afuera las cuotas sin interés, lo que vale sólo online, lo de una provincia que no es Buenos Aires, lo vencido y, en Día, una promo cuyos términos no la nombran ni a sus bancos.
- Un tope sin período dice por mes, y un descuento que no dice si se acumula no se acumula: los dos prometen de menos.

La parte de la app quedó hecha el 2026-12-18 (`A52`):

- El servidor da también el precio de lista de cada producto: `ListPrice` en VTEX, el de antes del "N%Dto" en Coto. Una base hecha antes gana la columna al arrancar. El precio del local guarda `list`, por unidad del ingrediente, sólo cuando la góndola descuenta algo.
- `plan.chainDiscounts` se reemplaza con lo que trae `/chain/discounts`, antes de los precios, al abrir, al volver la red y cuando el plan suma un local de otra cadena, en este dispositivo o en otro. El servidor lee los de una cadena después de la primera vez que se los piden, así que mientras a una cadena del owner le falten, la app vuelve a pedir a los dos minutos, hasta cinco veces. `plan.discountsOff` guarda los que el owner apagó, y olvida los que la cadena ya no lista. Los dos van al sync como mapas.
- El local de Carrefour tiene "Hiper", "Market", "Express" o "Maxi" al lado de la cadena, adivinado del nombre (Market si no dice).
- `discountsAt` da los descuentos a mano y los de las cadenas con la misma forma. Uno de cadena cuenta si alguno de sus medios es del owner por nombre, sin mayúsculas ni tildes, está prendido, el día está entre `from` y `until`, y el local es de un formato que nombra. Un alimento sin grupo conocido queda afuera de un descuento que excluye algo.
- Por cosa, uno que se acumula descuenta su porcentaje del de góndola, y uno que no, lo que el de lista con su porcentaje queda debajo del de góndola. En la parada, después va el tope, y nada si no llega a la compra mínima. Para elegir local y día se usa lo mismo por unidad, sin tope ni mínimo.
- Configuración, Medios de pago, son botones para marcar: los medios que nombran los descuentos que valen en los locales del owner, las tarjetas de sus cadenas y los agregados a mano. Los descuentos de cadena de los medios marcados van en Descuentos, arriba de los cargados a mano, cada uno en una línea con su nota y un botón "Cuenta" o "Apagado".
- Probado contra los sitios el 2026-12-18 desde la máquina de desarrollo: Carrefour dio 13 descuentos, Coto 19 y Día 13. Algunos medios son de un grupo de clientes y no un medio de pago ("Jubilados y pensionados", "ANSES"), y Coto da tres niveles de Naranja X con topes distintos. El owner no los marca, o apaga los que no le tocan.

## 6g: las promos de góndola con tarjeta y por cantidad (`A53`)

1. El servidor guarda de cada producto el precio de lista, además del de góndola, y su promo ya leída:
   - Un porcentaje sobre todo: "N%Dto" en Coto, el que ya trae `Price` en VTEX.
   - Una promo por cantidad, de cuántas unidades y cuánto descuenta el conjunto: "2do al 70%" son 2 con 35 % menos, "3x2" son 3 con un tercio menos, "2x$2400" son 2 a ese precio.
   - La tarjeta de la cadena que pide, si pide una: "Mi Crf" en Carrefour. Un porcentaje que pide una tarjeta que el owner no tildó no cuenta: vale el precio de lista.
   - Si se acumula con los descuentos del medio de pago: Coto dice "No acumulable con otras promos".
2. Al elegir dónde y cuándo, una promo por cantidad cuenta cuando lo que se compra llega a las unidades, en unidades enteras del producto.
3. Si lo que se pide no llega y el alimento no se echa a perder (dura 30 días o más, o es de los que duran, `A44`), la lista propone llevar las unidades que faltan para la promo, si así cada unidad sale menos. Lo de más va al stock al tildar.

La tanda quedó hecha el 2026-12-18 (`A53`):

- El servidor lee la promo en `server/src/deals.rs`. En Carrefour sale del código del nombre ("-Reg-2-70-" son 2 con 70 % en la última). En Día, de las palabras ("3x2", "2x$2400", "Llevando 2 a $1899 c/u"). En Coto, de `textoLlevando` y el precio por unidad que escribe. Guarda la mejor promo por cantidad de cada producto, con la tarjeta que pide.
- En Carrefour, el precio de góndola trae a veces el descuento de Mi Carrefour ("Mi CRF … Doble Precio"). El servidor lo marca, y sin la tarjeta tildada cuenta el precio de lista. La lista lo muestra como "9% con Mi Carrefour".
- Las promos de VTEX que piden un medio de pago ("Tarjeta Carrefour 15%", en casi todos los productos) no cuentan ni se muestran: son los descuentos de `A52`, y contarlas los sumaría dos veces.
- Coto escribe "No acumulable con otras promos" en todas. Un producto así cuenta el mayor entre su promo y el descuento del medio de pago, aunque el del medio diga que se acumula.
- Un "N%Dto" de Coto que pide llevar 2 era el precio de góndola desde 6d. Pasa a ser una promo por cantidad.
- La app guarda en el precio del local `card`, `deal` (cuánto del alimento trae el conjunto y el porcentaje) y `alone`. `src/core/shelf.ts` cuenta lo que sale una cantidad: los conjuntos enteros con su porcentaje, el resto al de góndola.
- La lista elige local por lo que sale lo que se necesita, al precio por unidad de lo que se lleva. El total de la ida es lo que se paga, con lo de más. La fila dice "500 g de más por la promo", y al tildar entra al stock.
- Para elegir el día se usa el precio de una unidad, sin la promo por cantidad, que vale todos los días.
- Probado contra las tres cadenas el 2026-12-18 con muestras de seis búsquedas: Carrefour tiene "2do al 70%", "2do al 50%" y "2x1" de marcas, Día "3x2", "2do al 50%" y "Llevando 2", y Coto "70% 2da", "3x2", "2x1" y "N%Dto" llevando 2. Ninguna promo por cantidad de Día pidió ClubDía.

## Decisiones de la sesión

Cada una puede cambiar cuando el owner las mire.

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Fuente de las cadenas | La tienda online de cada una, producto por producto. | SEPA pesa 330 MB por día y no trae los productos unidos a los ingredientes. Con la tienda se bajan sólo los productos unidos, unos cientos por día. El precio online de Coto coincidió con el de SEPA. |
| Dónde corre | En el servidor del sync, no en GitHub Actions. | Buscar un producto para unirlo necesita algo en línea que la app pueda llamar, por CORS. El servidor ya existe, con su respaldo y su límite de RAM. |
| Unir ingrediente y producto | La app sola, por el nombre, y el owner lo cambia (6e). | La verdura y la carne no tienen un código común entre cadenas, y el owner no lo quiere hacer. |
| Precio de cada local | Por unidad del ingrediente, el último. | Con un precio por unidad se compara entre locales que venden por kg y por paquete. El último es el que se va a pagar. |
| Lo que no tiene precio | Va al local principal. | Sin precio no se sabe si un local lo vende. |
| Descuentos bancarios | Los de las cadenas, leídos de sus sitios (6f), y a mano los de los locales de barrio. | Los sitios de Día, Carrefour y Coto los arman desde datos. Los de barrio no tienen fuente. |
| Orden de las tandas | Precios a mano, elegir, descuentos y al final las cadenas. | Cada tanda sirve sola. Los descuentos por día son el ahorro más grande, y unir productos de las cadenas lleva tiempo del owner. |

## Abierto

- Los términos de uso de las cadenas no se encontraron. Bajar unos cientos de precios por día, de a uno por segundo, es poco, pero una cadena puede bloquear el VPS. Si pasa, la alternativa es SEPA en un job de GitHub Actions que publique un JSON filtrado a las sucursales del owner.
- Cómo elegir la sucursal en Coto. Por ahora el precio es el de la tienda online.
- Los precios son los de la tienda online, y los descuentos los del local. La sesión supone que el owner compra en el local.
