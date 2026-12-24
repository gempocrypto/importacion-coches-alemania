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

const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");

// Tabla que se ordena al pulsar un encabezado; si se vuelve a pulsar, se invierte el orden.
// Cada columna: titulo, numero, valor(dato) para ordenar y celda(dato) para mostrar. Sin valor, la columna no se ordena.
function tabla(etiqueta, columnas, datos, inicial) {
  let orden = { columna: inicial, sentido: 1 };
  const clase = (c) => (c.numero ? "n" : null);
  const cuerpo = el("tbody");
  const cabeceras = columnas.map((c, i) => {
    if (!c.valor) return el("th", { scope: "col", class: clase(c) }, c.titulo);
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

const SURTIDOR = '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M2.5 21h13M7 6.5h4V11H7zM14 12h1.5a1.5 1.5 0 0 1 1.5 1.5V17a1.75 1.75 0 0 0 3.5 0V9L17 5.5"/>';

function icono(clase, contenido) {
  const nodo = el("span", { class: `icono ${clase}`, "aria-hidden": "true" });
  nodo.innerHTML = `<svg viewBox="0 0 24 24">${contenido}</svg>`;
  return nodo;
}

const iconoSurtidor = () => icono("surtidor", SURTIDOR);
const iconoGoogleMaps = () => icono("google-maps",
  '<path fill="#4285f4" d="M12 1.5c2.5 0 4.7 1.2 6 3.2L12 12z"/><path fill="#ea4335" d="M12 1.5A7.3 7.3 0 0 0 6 4.7L12 9.5z"/>' +
  '<path fill="#fbbc04" d="M6 4.7A7.3 7.3 0 0 0 6.2 13l5.8-6.5z"/><path fill="#34a853" d="M18 4.7c2 2.9 1.5 6.1-.4 8.9-2.2 3.1-4.3 4.6-5.6 8.9-1.2-4.3-3.7-6.2-5.8-9.5z"/><circle cx="12" cy="8.7" r="2.7" fill="#fff"/>');

const euros = (n) => `${n.toFixed(3).replace(".", ",")} €/l`;
const fecha = (iso) => iso.split("-").reverse().map(Number).join("/");
const lineas = (...textos) => el("div", {}, ...textos.flatMap((t, i) => (i ? [el("br"), t] : [t])));

// Trazado guardado en el formato "encoded polyline" de Google, con cinco decimales.
function descifrar(trazado) {
  const puntos = [];
  let i = 0, lat = 0, lon = 0;
  const siguiente = () => {
    let valor = 0, bits = 0, parte;
    do { parte = trazado.charCodeAt(i++) - 63; valor |= (parte & 31) << bits; bits += 5; } while (parte >= 32);
    return valor & 1 ? ~(valor >> 1) : valor >> 1;
  };
  while (i < trazado.length) { lat += siguiente(); lon += siguiente(); puntos.push([lat / 1e5, lon / 1e5]); }
  return puntos;
}

// "paso" obliga a Google Maps a seguir la ruta del mapa cuando, si no, cruzaría Suiza.
function rutaGoogleMaps(ciudad, seccion) {
  const { paso, paradas } = ciudad.ruta;
  const puntos = [...(paso ? [paso] : []), ...paradas.map((id) => seccion.gasolineras[id])];
  const lugares = [`${ciudad.aleman}, Deutschland`, ...puntos.map((p) => `${p.lat},${p.lon}`), `${seccion.destino.nombre}, España`];
  // Con la vista automática, Google Maps no dibuja la línea de las rutas más largas: hay que darle el centro y el zoom.
  // En escritorio, el centro se desplaza hacia el oeste para que el panel lateral no tape la ruta.
  const escritorio = matchMedia("(min-width: 60rem)").matches;
  const lat = (ciudad.lat + seccion.destino.lat) / 2;
  const lon = (ciudad.lon + seccion.destino.lon) / 2 - (escritorio ? 5 : 0);
  const vista = `@${lat.toFixed(4)},${lon.toFixed(4)},${escritorio ? 6 : 5}z`;
  return `https://www.google.com/maps/dir/${lugares.map(encodeURIComponent).join("/")}/${vista}/data=!4m2!4m1!3e0`;
}

// El mapa enseña todas las ciudades o, con verRuta(ciudad), la ruta de una de ellas con sus gasolineras.
// Las paradas de la ruta van en grande y con su nombre; el resto de gasolineras, en pequeño.
function mapa(seccion, alCambiar) {
  const { ciudades, gasolineras, destino } = seccion;
  const caja = el("div", { class: "mapa", role: "region", "aria-label": "Mapa de las ciudades de la tabla" });
  let vista, capa, encajar;

  const chincheta = (clase) => L.divIcon({
    className: `chincheta ${clase}`,
    html: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C12 31 23 19.5 23 12A11 11 0 1 0 1 12C1 19.5 12 31 12 31Z"/><circle cx="12" cy="12" r="4.2"/></svg>',
    iconSize: [24, 32],
    iconAnchor: [12, 31],
    popupAnchor: [0, -28],
  });
  const separacion = { right: [12, -19], left: [-12, -19], top: [0, -30], bottom: [0, 2] };
  const marcar = (punto, nombre, lado, contenido, clase = "") => L.marker([punto.lat, punto.lon], { icon: chincheta(clase), title: nombre, alt: nombre })
    .bindTooltip(nombre, { permanent: true, direction: lado, offset: separacion[lado], className: "rotulo" })
    .bindPopup(contenido)
    .addTo(capa);
  const marcarCiudad = (c, lado) => marcar(c, c.nombre, lado, lineas(el("strong", {}, c.nombre), `${miles(c.km_zaragoza)} km desde Zaragoza`,
    `${miles(c.poblacion)} habitantes`, enlaceMaps(c, "Abrir en Google Maps")));
  const marcarGasolinera = (g, esParada, situacion) => {
    const marcador = L.marker([g.lat, g.lon], {
      icon: L.divIcon({
        className: esParada ? "parada" : "parada menor",
        html: `<svg viewBox="0 0 24 24" aria-hidden="true">${SURTIDOR}</svg>`,
        iconSize: esParada ? [32, 32] : [22, 22],
        popupAnchor: [0, esParada ? -14 : -9],
      }),
      zIndexOffset: esParada ? 1000 : 0,
      title: esParada ? `${g.marca}, ${g.poblacion}` : `${g.marca}, ${g.poblacion}. Diésel: ${euros(g.diesel)}. Gasolina: ${euros(g.gasolina)}`,
      alt: `Gasolinera ${g.marca} de ${g.poblacion}`,
    })
      .bindPopup(lineas(el("strong", {}, g.marca), g.direccion, `${g.codigo_postal} ${g.poblacion}, ${g.pais}`, `Diésel: ${euros(g.diesel)}`,
        `Gasolina ${g.tipo_gasolina}: ${euros(g.gasolina)}`, `Precios del ${fecha(g.fecha_precios ?? seccion.fecha_precios)}`,
        g.abierta_24_horas ? "Abierta 24 horas" : "Horario sin confirmar", ...situacion,
        el("a", { href: `https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lon}`, target: "_blank", rel: "noopener" }, "Abrir en Google Maps")))
      .addTo(capa);
    if (esParada) marcador.bindTooltip(g.poblacion, { permanent: true, direction: g.rotulo, offset: { left: [-16, 0], right: [16, 0], bottom: [0, 14] }[g.rotulo], className: "rotulo rotulo-parada" });
  };

  const cambiar = (dibujar) => {
    if (!vista) return;
    vista.closePopup();
    capa.clearLayers();
    encajar = dibujar();
    encajar();
  };
  const verCiudades = () => cambiar(() => {
    caja.classList.remove("con-ruta");
    alCambiar(null);
    for (const c of ciudades) marcarCiudad(c, c.rotulo);
    return () => vista.fitBounds(ciudades.map((c) => [c.lat, c.lon]), { paddingTopLeft: [62, 60], paddingBottomRight: [30, 36] });
  });
  const verRuta = (ciudad) => cambiar(() => {
    const { ruta } = ciudad;
    const puntos = descifrar(ruta.trazado);
    caja.classList.add("con-ruta");
    alCambiar(ciudad);
    L.polyline(puntos, { className: "borde-ruta", interactive: false }).addTo(capa);
    L.polyline(puntos, { className: "linea-ruta", interactive: false }).addTo(capa);
    marcarCiudad(ciudad, "top");
    let anterior = { nombre: ciudad.nombre, km: 0 };
    const desdeAnterior = (km) => `A ${miles(km - anterior.km)} km de ${anterior.nombre}`;
    ruta.gasolineras.forEach(({ id, km }, i) => {
      const g = gasolineras[id];
      marcarGasolinera(g, ruta.paradas.includes(id), [desdeAnterior(km), ...(i ? [`A ${miles(km)} km de ${ciudad.nombre}`] : [])]);
      anterior = { nombre: g.poblacion, km };
    });
    marcar(destino, destino.nombre, "top", lineas(el("strong", {}, destino.nombre), `Ruta de ${miles(ruta.km)} km desde ${ciudad.nombre}`, desdeAnterior(ruta.km)));
    return () => vista.fitBounds(L.latLngBounds(puntos), { paddingTopLeft: [64, 66], paddingBottomRight: [80, 58] });
  });

  const iniciar = () => {
    vista = L.map(caja, { scrollWheelZoom: false, zoomSnap: 0.1, zoomControl: false });
    capa = L.layerGroup().addTo(vista);
    L.control.zoom({ position: "bottomleft", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(vista);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(vista);
    vista.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    const volver = L.control({ position: "topleft" });
    volver.onAdd = () => {
      const boton = el("button", { type: "button", class: "volver" }, "Ver ciudades");
      L.DomEvent.disableClickPropagation(boton);
      boton.addEventListener("click", verCiudades);
      return boton;
    };
    volver.addTo(vista);
    verCiudades();
    // Leaflet solo mira los cambios de la ventana; la altura del mapa también cambia con la de la tabla.
    new ResizeObserver(() => { vista.invalidateSize({ animate: false }); encajar(); }).observe(caja);
  };
  return { caja, iniciar, verCiudades, verRuta };
}

function seccionCiudades(seccion) {
  const botones = new Map();
  const { caja, iniciar, verCiudades, verRuta } = mapa(seccion, (activa) => {
    for (const [ciudad, boton] of botones) boton.setAttribute("aria-pressed", String(ciudad === activa));
  });
  for (const ciudad of seccion.ciudades) {
    const nombre = `Ver en el mapa la ruta de ${ciudad.nombre} a ${seccion.destino.nombre} con gasolineras`;
    const boton = el("button", { type: "button", class: "accion", "aria-pressed": "false", "aria-label": nombre, title: nombre }, iconoSurtidor());
    boton.addEventListener("click", () => {
      if (boton.getAttribute("aria-pressed") === "true") return verCiudades();
      verRuta(ciudad);
      caja.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    botones.set(ciudad, boton);
  }
  const enlaceRuta = (ciudad) => {
    const nombre = `Abrir en Google Maps la ruta de ${ciudad.nombre} a ${seccion.destino.nombre} con gasolineras`;
    return el("a", { class: "accion", href: rutaGoogleMaps(ciudad, seccion), target: "_blank", rel: "noopener", "aria-label": nombre, title: nombre }, iconoGoogleMaps());
  };
  const columnas = [
    { titulo: "Ciudad", valor: (c) => c.nombre, celda: (c) => enlaceMaps(c, c.nombre) },
    { titulo: "Distancia desde Zaragoza", numero: true, valor: (c) => c.km_zaragoza, celda: (c) => `${miles(c.km_zaragoza)} km` },
    { titulo: "Población", numero: true, valor: (c) => c.poblacion, celda: (c) => miles(c.poblacion) },
    { titulo: "Ruta", numero: true, celda: (c) => el("div", { class: "acciones" }, botones.get(c), enlaceRuta(c)) },
  ];
  return {
    nodos: [
      tabla(seccion.nombre, columnas, seccion.ciudades, 1),
      caja,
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
      return el("section", { id: s.id, class: s.tipo, "aria-label": s.nombre }, s.titulo ? el("h2", {}, s.titulo) : null, ...nodos);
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
