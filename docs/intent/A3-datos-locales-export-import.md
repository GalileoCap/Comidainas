---
id: A3
from: [O4]
source: session
status: validated 2026-12-14
kind: behaviour
implemented_by: [docs/design.md]
proven_by: [unproven]
supersedes: []
---

# A3 Datos en el navegador, con exportar e importar un JSON

Todo el estado es un documento JSON versionado, guardado en IndexedDB, que se exporta e importa como archivo. El sync del diseño final sincroniza ese mismo documento.

## Context

El owner: "A efectos prácticos empecemos con exportar/importar archivo, pero consideremos algún tipo de sync". C1 excluye servidor propio.

## Consequences

Entre dispositivos el owner mueve el archivo a mano hasta que exista el sync. Se deshace si el documento único no escala al volumen real.
