---
id: A21
from: [O1, O7, O10]
source: owner
status: validated 2026-12-15
kind: behaviour
implemented_by: [src/views/settings.tsx, src/core/settings.ts, src/effects/theme.ts]
proven_by: [unproven]
supersedes: []
---

# A21 Configuración reemplaza Datos, con el tema, las personas por día, los utensilios y los ingredientes

La pantalla Configuración tiene el tema (día, noche o como el sistema), cuántas personas comen en cada almuerzo y cena de cada día de la semana, los días que no se compra, los utensilios con cuántos hay, el catálogo de ingredientes con su clase, unidad y duración, y lo que tenía Datos: exportar, importar y borrar todo.

## Context

El owner pidió reemplazar Datos por Configuración, con el tema y las personas por día, y poder agregar utensilios que faltaban, como un wok. El catálogo de ingredientes entra porque cambiar un ingrediente a especia (`A20`) no tenía otro lugar.

## Options

- El tema en el plan: viajaría en el archivo exportado a otro dispositivo, que puede preferir otro.
- El tema en el navegador: elegida. Es de cada dispositivo, como el modo oscuro del sistema.

## Consequences

Un archivo exportado antes tiene una sola cantidad de personas para almuerzo y otra para cena, y se lee igual para todos los días. Un utensilio o un ingrediente que usa alguna receta no se puede sacar: el aviso dice quién lo usa. Un ingrediente se renombra en Configuración, y un nombre repetido se rechaza.
