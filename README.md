# Importar coches de Alemania

Web que muestra el contenido de [`datos.json`](datos.json). Para cambiar lo que se ve, se edita ese archivo; las secciones vacías no aparecen.

| Archivo | Qué es |
|---|---|
| `datos.json` | Todo el contenido |
| `index.html`, `estilo.css`, `app.js` | La web |
| `fuentes/` | Tipografía Barlow, con su licencia |

En `datos.json`:

- `documentos`: cada uno con `id`, `titulo`, `resumen`, `descarga` y una lista de `bloques`. Los bloques pueden ser `titulo`, `parrafo`, `lista`, `pasos`, `comprobar` o `tabla`.
- `usados`: modelos de coche con sus motores.
- `enlaces`: páginas externas.

Los textos de los documentos admiten `**negrita**` y `[enlaces](https://…)`.
