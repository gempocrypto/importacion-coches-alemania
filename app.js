"use strict";

// Todo el contenido sale de datos.json. Las secciones vacías no se muestran.

const principal = document.getElementById("contenido");
let datos;

// --- Utilidades -----------------------------------------------------------

function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos.filter((h) => h !== null && h !== undefined));
  return nodo;
}

function urlSegura(url) {
  return /^(https?:\/\/|documentos\/)/.test(url) ? url : null;
}

// Admite dos marcas en los textos: **negrita** y [enlace](url).
function conFormato(texto) {
  const trozos = document.createDocumentFragment();
  const marca = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
  let posicion = 0;
  for (const m of texto.matchAll(marca)) {
    trozos.append(texto.slice(posicion, m.index));
    if (m[1] !== undefined) {
      trozos.append(el("strong", {}, conFormato(m[1])));
    } else {
      const url = urlSegura(m[3]);
      trozos.append(url ? el("a", { href: url }, conFormato(m[2])) : m[2]);
    }
    posicion = m.index + m[0].length;
  }
  trozos.append(texto.slice(posicion));
  return trozos;
}

const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
const euros = (n) => `${miles(n)} €`;
const porcentaje = (n) => `${Math.round(n * 100)} %`;
const plano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function tabla(columnas, filas) {
  const clase = (c) => [c.numero && "n", c.plegable && "plegable"].filter(Boolean).join(" ") || null;
  return el("div", { class: "tabla", tabindex: "0", role: "region", "aria-label": "Tabla" },
    el("table", {},
      columnas.some((c) => c.titulo) ? el("thead", {}, el("tr", {}, ...columnas.map((c) => el("th", { scope: "col", class: clase(c) }, c.titulo)))) : null,
      el("tbody", {}, ...filas.map((fila) => el("tr", {}, ...fila.map((celda, i) => el("td", { class: clase(columnas[i] || {}) }, celda)))))));
}

function volver(destino, texto) {
  return el("a", { class: "volver", href: destino }, `← ${texto}`);
}

// --- Portada --------------------------------------------------------------

function flecha() {
  const caja = document.createElement("template");
  caja.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 16h22M16 6l10 10-10 10" fill="none" stroke="currentColor" stroke-width="4"/></svg>';
  return caja.content.firstChild;
}

function destinos() {
  const lista = datos.documentos.map((d) => ({ ruta: `#/documento/${d.id}`, titulo: d.titulo, resumen: d.resumen }));
  if (datos.usados.modelos.length) {
    lista.push({
      ruta: "#/usados",
      titulo: "Usados más vendidos",
      resumen: "Modelos más vendidos en España, con sus motores, el CO₂ y el impuesto de matriculación por año.",
    });
  }
  return lista;
}

function portada() {
  const lista = destinos();
  const nodos = [el("h1", {}, datos.titulo)];
  if (!lista.length && !datos.enlaces.length) {
    nodos.push(el("p", { class: "aviso" }, "Todavía no hay documentos publicados."));
  }
  if (lista.length) {
    nodos.push(el("ul", { class: "destinos" }, ...lista.map((d) =>
      el("li", {}, el("a", { href: d.ruta }, el("strong", {}, d.titulo), el("span", {}, d.resumen), flecha())))));
  }
  if (datos.enlaces.length) {
    nodos.push(el("h2", {}, "Páginas oficiales"));
    nodos.push(el("ul", { class: "enlaces" }, ...datos.enlaces.map((e) =>
      el("li", {}, el("a", { href: urlSegura(e.url) }, e.titulo), el("span", {}, `${e.sitio}. ${e.resumen}`)))));
  }
  return { titulo: null, nodos };
}

// --- Documentos -----------------------------------------------------------

function casillas(documento, bloque) {
  const clave = (texto) => `comprobar:${documento.id}:${texto}`;
  const leer = (texto) => { try { return localStorage.getItem(clave(texto)) === "1"; } catch { return false; } };
  const guardar = (texto, si) => { try { si ? localStorage.setItem(clave(texto), "1") : localStorage.removeItem(clave(texto)); } catch { /* sin almacenamiento */ } };
  return el("ul", { class: "comprobar" }, ...bloque.elementos.map((texto) => {
    const casilla = el("input", { type: "checkbox" });
    casilla.checked = leer(texto);
    casilla.addEventListener("change", () => guardar(texto, casilla.checked));
    return el("li", {}, el("label", {}, casilla, el("span", {}, conFormato(texto))));
  }));
}

function bloqueANodo(documento, bloque, indice) {
  switch (bloque.tipo) {
    case "titulo": return el(`h${Math.min(bloque.nivel, 4)}`, { id: `s${indice}`, tabindex: "-1" }, bloque.texto);
    case "parrafo": return el("p", {}, conFormato(bloque.texto));
    case "lista": return el("ul", {}, ...bloque.elementos.map((t) => el("li", {}, conFormato(t))));
    case "pasos": return el("ol", {}, ...bloque.elementos.map((t) => el("li", {}, conFormato(t))));
    case "comprobar": return casillas(documento, bloque);
    case "tabla": return tabla(bloque.cabecera.map((t) => ({ titulo: t && conFormato(t) })), bloque.filas.map((f) => f.map(conFormato)));
    default: return null;
  }
}

function documento(id) {
  const doc = datos.documentos.find((d) => d.id === id);
  if (!doc) return noEncontrado();
  const cuerpo = el("div", { class: "cuerpo" });
  const indice = el("ol");
  doc.bloques.forEach((bloque, i) => {
    const nodo = bloqueANodo(doc, bloque, i);
    if (nodo) cuerpo.append(nodo);
    if (bloque.tipo === "titulo" && bloque.nivel === 2) {
      const enlace = el("a", { href: `#/documento/${doc.id}` }, bloque.texto);
      enlace.addEventListener("click", (evento) => {
        evento.preventDefault();
        nodo.scrollIntoView();
        nodo.focus({ preventScroll: true });
      });
      indice.append(el("li", {}, enlace));
    }
  });
  const desplegable = el("details", { class: "indice" }, el("summary", {}, "En este documento"), indice);
  desplegable.open = matchMedia("(min-width: 60rem)").matches;
  const descarga = doc.descarga && urlSegura(doc.descarga);
  return {
    titulo: doc.titulo,
    nodos: [
      volver("#/", "Inicio"),
      el("h1", {}, doc.titulo),
      el("p", { class: "entrada" }, doc.resumen, descarga ? " " : null, descarga ? el("a", { href: descarga, download: "" }, "Descargar en Word") : null),
      el("div", { class: "documento" }, desplegable, cuerpo),
    ],
  };
}

// --- Usados más vendidos --------------------------------------------------

function usados() {
  const { modelos, notas, descarga } = datos.usados;
  const buscador = el("input", { type: "search", autocomplete: "off" });
  const resultado = el("div", { "aria-live": "polite" });
  const pintar = () => {
    const busca = plano(buscador.value.trim());
    const filas = modelos.filter((m) => plano(`${m.marca} ${m.modelo}`).includes(busca));
    resultado.replaceChildren(filas.length ? tabla(
      [{ titulo: "Puesto", numero: true }, { titulo: "Modelo" }, { titulo: "Unidades", numero: true }, { titulo: "Edad mediana", numero: true, plegable: true },
        { titulo: "Diésel", numero: true, plegable: true }, { titulo: "Gasolina", numero: true, plegable: true }, { titulo: "Híbrido o eléctrico", numero: true, plegable: true }],
      filas.map((m) => [String(m.puesto), el("a", { href: `#/usados/${m.id}` }, `${m.marca} ${m.modelo}`), miles(m.unidades), `${m.edad_mediana} años`,
        porcentaje(m.diesel), porcentaje(m.gasolina), porcentaje(m.electrificado)]))
      : el("p", { class: "aviso" }, "Ningún modelo coincide con esa búsqueda."));
  };
  buscador.addEventListener("input", pintar);
  pintar();
  return {
    titulo: "Usados más vendidos",
    nodos: [
      volver("#/", "Inicio"),
      el("h1", {}, "Usados más vendidos"),
      el("p", { class: "entrada" }, "Elige un modelo para ver sus motores y el impuesto de matriculación. ",
        descarga && urlSegura(descarga) ? el("a", { href: descarga, download: "" }, "Descargar en Excel") : null),
      el("div", { class: "filtros" }, el("label", {}, "Buscar modelo", buscador)),
      resultado,
      ...(notas.length ? [el("h2", {}, "Cómo leer estos datos"), el("ul", {}, ...notas.map((n) => el("li", {}, el("strong", {}, `${n.titulo}. `), n.texto)))] : []),
    ],
  };
}

function modelo(id) {
  const m = datos.usados.modelos.find((x) => x.id === id);
  if (!m) return noEncontrado();
  const anos = [...new Set(m.motores.flatMap((x) => Object.keys(x.impuesto_por_ano)))].sort((a, b) => b - a);
  const masUsado = (ano) => m.motores.filter((x) => x.impuesto_por_ano[ano]).length;
  const selector = el("select", {}, ...anos.map((a) => el("option", { value: a }, a)));
  selector.value = [...anos].sort((a, b) => masUsado(b) - masUsado(a) || b - a)[0];
  const resultado = el("div", { "aria-live": "polite" });
  const importe = (n) => (n === null || n === undefined ? "no consta" : euros(n));

  const pintar = () => {
    const filas = m.motores.filter((x) => x.impuesto_por_ano[selector.value]).map((x) => {
      const i = x.impuesto_por_ano[selector.value];
      const detalle = [x.cc && `${miles(x.cc)} cc`, x.cv ? `${x.cv} CV` : "potencia no consta"].filter(Boolean).join(", ");
      const estimado = i.estimado === null ? i.falta : el("span", {}, el("strong", {}, euros(i.estimado)),
        i.maximo !== null && i.maximo !== i.minimo ? el("span", { class: "secundario" }, `${miles(i.minimo)} a ${euros(i.maximo)}`) : null);
      return [el("span", {}, x.combustible, el("span", { class: "secundario" }, detalle)), x.co2 === null ? "no consta" : String(x.co2), estimado,
        x.etiqueta || "no consta", x.consumo === null ? "no consta" : String(x.consumo).replace(".", ","), importe(i.co2_121_159), importe(i.co2_160_199), importe(i.co2_200)];
    });
    resultado.replaceChildren(tabla(
      [{ titulo: "Motor" }, { titulo: "CO₂ (g/km)", numero: true }, { titulo: "Impuesto estimado", numero: true }, { titulo: "Etiqueta" },
        { titulo: "Consumo (l/100 km)", numero: true }, { titulo: "Si emite 121 a 159", numero: true }, { titulo: "Si emite 160 a 199", numero: true }, { titulo: "Si emite 200 o más", numero: true }], filas));
  };
  selector.addEventListener("change", pintar);
  pintar();
  return {
    titulo: `${m.marca} ${m.modelo}`,
    nodos: [
      volver("#/usados", "Usados más vendidos"),
      el("h1", {}, `${m.marca} ${m.modelo}`),
      el("p", { class: "entrada" }, "El impuesto de matriculación es orientativo. Confirma el CO₂ en los papeles del coche: si no coincide con el típico, mira la columna de su tramo."),
      el("div", { class: "filtros" }, el("label", {}, "Año de matriculación", selector)),
      resultado,
    ],
  };
}

// --- Navegación -----------------------------------------------------------

function noEncontrado() {
  return { titulo: "No encontrado", nodos: [el("h1", {}, "Esta página no existe"), volver("#/", "Inicio")] };
}

function mostrar(mover) {
  const [seccion, id] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const vista = !seccion ? portada()
    : seccion === "documento" ? documento(id)
    : seccion === "usados" && datos.usados.modelos.length ? (id ? modelo(id) : usados())
    : noEncontrado();
  principal.replaceChildren(...vista.nodos);
  document.title = vista.titulo ? `${vista.titulo} · ${datos.titulo}` : datos.titulo;
  document.getElementById("menu").replaceChildren(...destinos().map((d) =>
    el("a", { href: d.ruta, "aria-current": location.hash.startsWith(d.ruta) ? "page" : null }, d.titulo)));
  if (mover) {
    scrollTo(0, 0);
    principal.focus({ preventScroll: true });
  }
}

async function iniciar() {
  try {
    const respuesta = await fetch("datos.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    datos = await respuesta.json();
    document.getElementById("marca").textContent = datos.titulo;
    if (datos.actualizado) {
      const [a, m, d] = datos.actualizado.split("-");
      document.getElementById("pie").append(el("p", {}, `Actualizado el ${Number(d)}/${Number(m)}/${a}. Información general: confirma los importes antes de comprar.`));
    }
    mostrar(false);
    addEventListener("hashchange", () => { if (location.hash !== "#contenido") mostrar(true); });
  } catch (error) {
    console.error(error);
    principal.replaceChildren(el("h1", {}, "No se han podido cargar los datos"), el("p", {}, "Recarga la página. Si sigue igual, revisa que datos.json no tenga errores."));
  }
}

iniciar();
