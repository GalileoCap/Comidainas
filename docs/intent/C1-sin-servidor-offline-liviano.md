---
id: C1
source: owner
status: stated 2026-12-17
---

# C1 Sin servidor, en GitHub Pages, offline y liviana

En palabras del owner: "No necesita un servidor, todo puede pasar del lado del cliente", "Idealmente la desplegamos por GitHub pages", "Idealmente puede correr en modo offline", "Es importante que el cliente sea eficiente, que no use mucha RAM ni CPU". Y: "Es para uso personal y quiero mantenerla simple".

Cuando una decisión pide un servidor, una cuenta o una dependencia pesada, la respuesta es una alternativa del lado del cliente, o la pregunta al owner.

Cambio del 2026-12-14, en palabras del owner sobre precios y descuentos: "idealmente scrappeados de forma automática, esto sí puede tener un servidor". El scraper de `A7` (precios, locales y descuentos) es la única excepción, y la app sigue funcionando sin él.

Cambio del 2026-12-17, en palabras del owner: "Siendo que para la fase 6 vamos a necesitar hacer un servidor igual", propuso un servidor de sync en Rust, con 50 MB de RAM como máximo, en su VPS de OpalStack. El sync (`A45`) es la segunda excepción, y la app sigue funcionando sin red y sin él.
