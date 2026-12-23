# Importar coches de Alemania

Web: https://gempocrypto.github.io/importacion-coches-alemania/

Todo el contenido sale de [`datos.json`](datos.json). Cada elemento de `secciones` es una sección con su propio título, y `tipo` indica cómo se dibuja:

- `ciudades`: tabla y mapa a partir de la misma lista `ciudades`. `rotulo` dice a qué lado de la chincheta va el nombre (`right`, `left`, `top` o `bottom`).

| Archivo | Qué es |
|---|---|
| `datos.json` | El contenido |
| `index.html`, `estilo.css`, `app.js` | La web |
| `leaflet/` | Biblioteca del mapa, con su licencia. El fondo es de OpenStreetMap |
| `fuentes/` | Tipografía Barlow, con su licencia |
