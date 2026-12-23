"use strict";

// Todo el contenido sale de datos.json. Cada elemento de "secciones" es una sección; su título h2 sale si "titulo" no está vacío.

const principal = document.getElementById("contenido");

function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined) nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos.filter((h) => h !== null && h !== undefined));
  return nodo;
}

// Convierte [texto](https://…) en enlaces.
function conEnlaces(texto) {
  const trozos = document.createDocumentFragment();
  let posicion = 0;
  for (const m of texto.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    trozos.append(texto.slice(posicion, m.index), el("a", { href: m[2] }, m[1]));
    posicion = m.index + m[0].length;
  }
  trozos.append(texto.slice(posicion));
  return trozos;
}

const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");

// Tabla que se ordena al pulsar un encabezado; si se vuelve a pulsar, se invierte el orden.
// Cada columna: titulo, numero, valor(dato) para ordenar y celda(dato) para mostrar.
function tabla(etiqueta, columnas, datos, inicial) {
  let orden = { columna: inicial, sentido: 1 };
  const clase = (c) => (c.numero ? "n" : null);
  const cuerpo = el("tbody");
  const cabeceras = columnas.map((c, i) => {
    const boton = el("button", { type: "button" }, c.titulo);
    boton.addEventListener("click", () => {
      orden = { columna: i, sentido: orden.columna === i ? -orden.sentido : 1 };
      pintar();
    });
    return el("th", { scope: "col", class: clase(c) }, boton);
  });
  const pintar = () => {
    const { valor, numero } = columnas[orden.columna];
    const comparar = (a, b) => (numero ? valor(a) - valor(b) : valor(a).localeCompare(valor(b), "es"));
    cuerpo.replaceChildren(...[...datos].sort((a, b) => orden.sentido * comparar(a, b)).map((dato) =>
      el("tr", {}, ...columnas.map((c) => el("td", { class: clase(c) }, c.celda(dato))))));
    cabeceras.forEach((th, i) => {
      if (i === orden.columna) th.setAttribute("aria-sort", orden.sentido === 1 ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });
  };
  pintar();
  return el("div", { class: "tabla", tabindex: "0", role: "region", "aria-label": etiqueta },
    el("table", {}, el("thead", {}, el("tr", {}, ...cabeceras)), cuerpo));
}

// --- Sección de ciudades: tabla y mapa ------------------------------------

function enlaceMaps(ciudad, texto) {
  const consulta = encodeURIComponent(`${ciudad.aleman}, Deutschland`);
  return el("a", { href: `https://www.google.com/maps/search/?api=1&query=${consulta}`, target: "_blank", rel: "noopener" }, texto);
}

function mapa(ciudades) {
  const caja = el("div", { class: "mapa", role: "region", "aria-label": "Mapa de las ciudades de la tabla" });
  const iniciar = () => {
    const vista = L.map(caja, { scrollWheelZoom: false, zoomSnap: 0.1, zoomControl: false });
    L.control.zoom({ position: "bottomleft", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(vista);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(vista);
    vista.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    const icono = L.divIcon({
      className: "chincheta",
      html: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C12 31 23 19.5 23 12A11 11 0 1 0 1 12C1 19.5 12 31 12 31Z"/><circle cx="12" cy="12" r="4.2"/></svg>',
      iconSize: [24, 32],
      iconAnchor: [12, 31],
      popupAnchor: [0, -28],
    });
    const separacion = { right: [12, -19], left: [-12, -19], top: [0, -30], bottom: [0, 2] };
    for (const c of ciudades) {
      L.marker([c.lat, c.lon], { icon: icono, title: c.nombre, alt: c.nombre })
        .bindTooltip(c.nombre, { permanent: true, direction: c.rotulo, offset: separacion[c.rotulo], className: "rotulo" })
        .bindPopup(el("div", {}, el("strong", {}, c.nombre), el("br"), `${miles(c.km_zaragoza)} km desde Zaragoza`, el("br"),
          `${miles(c.poblacion)} habitantes`, el("br"), enlaceMaps(c, "Abrir en Google Maps")))
        .addTo(vista);
    }
    const encajar = () => vista.fitBounds(ciudades.map((c) => [c.lat, c.lon]), { paddingTopLeft: [62, 60], paddingBottomRight: [30, 36] });
    encajar();
    let ancho = caja.clientWidth;
    vista.on("resize", () => {
      if (caja.clientWidth !== ancho) { ancho = caja.clientWidth; encajar(); }
    });
  };
  return { caja, iniciar };
}

function seccionCiudades(seccion) {
  const { caja, iniciar } = mapa(seccion.ciudades);
  const columnas = [
    {
      titulo: "Ciudad",
      valor: (c) => c.nombre,
      celda: (c) => el("span", {}, enlaceMaps(c, c.nombre), c.aleman !== c.nombre ? el("span", { class: "secundario", lang: "de" }, c.aleman) : null),
    },
    { titulo: "Distancia desde Zaragoza", numero: true, valor: (c) => c.km_zaragoza, celda: (c) => `${miles(c.km_zaragoza)} km` },
    { titulo: "Población", numero: true, valor: (c) => c.poblacion, celda: (c) => miles(c.poblacion) },
  ];
  return {
    nodos: [
      tabla(seccion.nombre, columnas, seccion.ciudades, 1),
      caja,
      el("p", { class: "nota" }, conEnlaces(seccion.nota)),
    ],
    iniciar,
  };
}

const TIPOS = { ciudades: seccionCiudades };

// --- Página ---------------------------------------------------------------

async function cargar() {
  try {
    const respuesta = await fetch("datos.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = await respuesta.json();
    const alMostrar = [];
    const secciones = datos.secciones.map((s) => {
      const { nodos, iniciar } = TIPOS[s.tipo](s);
      if (iniciar) alMostrar.push(iniciar);
      return el("section", { id: s.id, "aria-label": s.nombre }, s.titulo ? el("h2", {}, s.titulo) : null, ...nodos);
    });
    document.title = datos.titulo;
    principal.replaceChildren(...secciones);
    alMostrar.forEach((iniciar) => iniciar());
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (error) {
    console.error(error);
    principal.replaceChildren(el("h1", {}, "No se han podido cargar los datos"), el("p", {}, "Recarga la página. Si sigue igual, revisa que datos.json no tenga errores."));
  }
}

cargar();
