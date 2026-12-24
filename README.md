# Importar coches de Alemania

Web: https://gempocrypto.github.io/importacion-coches-alemania/

Todo el contenido sale de [`datos.json`](datos.json). Cada elemento de `secciones` es una sección independiente. `titulo` es su encabezado h2 y no sale si está vacío; `nombre` solo lo leen los lectores de pantalla; `tipo` indica cómo se dibuja:

- `ciudades`: tabla y mapa a partir de la misma lista `ciudades`. `rotulo` dice a qué lado de la chincheta va el nombre (`right`, `left`, `top` o `bottom`). `ruta` es la ruta hasta `destino`: `paradas` son claves de `gasolineras` por las que pasa la línea y el enlace de Google Maps; `gasolineras` son todas las que se ven en el mapa, paradas incluidas, con su `km` desde la salida, y `trazado` es la línea, en formato *encoded polyline*. Las que no son parada quedan a menos de 4 km de la línea y no la desvían; no van en el enlace de Google Maps, que admite 9 puntos intermedios como máximo y 3 en el navegador del móvil. `paso` es un punto de la autopista A5 que solo se añade al enlace de Google Maps, para que no cruce Suiza. `fecha_precios` es la fecha de los precios; una gasolinera puede llevar la suya.

| Archivo | Qué es |
|---|---|
| `datos.json` | El contenido |
| `index.html`, `estilo.css`, `app.js` | La web |
| `leaflet/` | Biblioteca del mapa, con su licencia. El fondo es de OpenStreetMap |
| `fuentes/` | Tipografía Barlow, con su licencia |

## Reglas de la web

- En escritorio, `main` ocupa el 98 % del ancho de la pantalla.
- Todos los elementos ocupan el ancho de `main`. En la sección de ciudades, en escritorio, la tabla y el mapa van en la misma línea, al 50 % cada uno.
- Las tablas se ordenan al pulsar sus encabezados.

## Fuentes

- Ciudades: distancias de centro a centro por la ruta más rápida, según [OSRM con datos de OpenStreetMap](https://project-osrm.org/), consultadas el 23 de diciembre de 2026. Población a 31 de diciembre de 2025, de la oficina estadística alemana, [recogida por Localpedia](https://localpedia.de/statistik/deutsche-grossstaedte).
- Rutas: OSRM, consultadas el 23 de diciembre de 2026, con paradas cada 320 a 485 km. No pasan por Suiza y van por autopista o autovía todo lo posible.
- Gasolineras: de entre las cercanas a la ruta que venden diésel y gasolina, sin contar las de autopista, se eligieron las que menos obligan a salir de la autopista y, entre esas, las más baratas, a unos 100 km unas de otras. Precios consultados el 23 y el 24 de diciembre de 2026: en Alemania, de [Benzinpreis-Aktuell](https://www.benzinpreis-aktuell.de/), con datos de la oficina oficial de transparencia (MTS-K); en Francia, de los [datos abiertos del Gobierno](https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/); en España, de las fichas de [Ballenoil](https://www.ballenoil.es/gasolineras/cataluna/) y de [fuel-prices.eu](https://www.fuel-prices.eu/live/spain/), con datos del Ministerio. Cuando las fuentes no coinciden en el horario, o no se ha podido comprobar, sale «Horario sin confirmar».
