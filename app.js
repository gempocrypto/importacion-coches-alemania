"use strict";

// Todo el contenido sale de datos.json. Cada elemento de "secciones" es una sección con su título h2.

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

function tabla(etiqueta, columnas, filas) {
  const clase = (i) => (columnas[i].numero ? "n" : null);
  return el("div", { class: "tabla", tabindex: "0", role: "region", "aria-label": etiqueta },
    el("table", {},
      el("thead", {}, el("tr", {}, ...columnas.map((c, i) => el("th", { scope: "col", class: clase(i) }, c.titulo)))),
      el("tbody", {}, ...filas.map((fila) => el("tr", {}, ...fila.map((celda, i) => el("td", { class: clase(i) }, celda)))))));
}

// --- Sección de ciudades: tabla y mapa ------------------------------------

function enlaceMaps(ciudad, texto) {
  const consulta = encodeURIComponent(`${ciudad.aleman}, Deutschland`);
  return el("a", { href: `https://www.google.com/maps/search/?api=1&query=${consulta}`, target: "_blank", rel: "noopener" }, texto);
}

function mapa(ciudades) {
  const caja = el("div", { class: "mapa", role: "region", "aria-label": "Mapa de las ciudades de la tabla" });
  const iniciar = () => {
    const vista = L.map(caja, { scrollWheelZoom: false, zoomSnap: 0.25, zoomControl: false });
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
    const encajar = () => vista.fitBounds(ciudades.map((c) => [c.lat, c.lon]), { paddingTopLeft: [54, 60], paddingBottomRight: [30, 36] });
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
  const filas = seccion.ciudades.map((c) => [
    el("span", {}, enlaceMaps(c, c.nombre), c.aleman !== c.nombre ? el("span", { class: "secundario", lang: "de" }, c.aleman) : null),
    `${miles(c.km_zaragoza)} km`,
    miles(c.poblacion),
  ]);
  return {
    nodos: [
      el("p", {}, conEnlaces(seccion.entrada)),
      tabla(seccion.titulo, [{ titulo: "Ciudad" }, { titulo: "Distancia desde Zaragoza", numero: true }, { titulo: "Población", numero: true }], filas),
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
      return el("section", { id: s.id }, el("h2", {}, s.titulo), ...nodos);
    });
    document.title = datos.titulo;
    principal.replaceChildren(el("h1", {}, datos.titulo), ...secciones);
    if (datos.secciones.length > 1) {
      document.getElementById("menu").append(...datos.secciones.map((s) => el("a", { href: `#${s.id}` }, s.menu || s.titulo)));
    }
    alMostrar.forEach((iniciar) => iniciar());
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (error) {
    console.error(error);
    principal.replaceChildren(el("h1", {}, "No se han podido cargar los datos"), el("p", {}, "Recarga la página. Si sigue igual, revisa que datos.json no tenga errores."));
  }
}

cargar();
