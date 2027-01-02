/**
 * Qué se puede escribir en un curso. De aquí salen tres cosas: los errores al
 * validar, la lista de textos que hay que traducir y los datos de cada página.
 *
 * Cada tipo es { mira(dato, ruta, c) → dato limpio }. `c` recoge los errores y
 * avisa de cada texto (c.texto), icono, foto y personaje que aparece.
 */
const esObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const corto = (v) => JSON.stringify(v)?.slice(0, 60);

const tipo = (mira, nombre) => ({ mira, nombre });

/** Texto que lee quien hace el curso: se traduce. */
export const texto = (max = 400) => tipo((v, ruta, c) => {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string" || !v.trim()) return c.error(ruta, `tiene que ser un texto (hay ${corto(v)})`);
  v = v.trim();
  if (v.length > max) c.error(ruta, `es demasiado largo: ${v.length} caracteres de ${max}. En pantalla se lee poco: córtalo o repártelo en dos pantallas`);
  return c.texto(v, ruta);
}, `texto de hasta ${max}`);

/** Texto que no se traduce: código, números de teléfono, frases en el idioma que se enseña. */
export const fijo = (max = 400) => tipo((v, ruta, c) => {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string" || !v.trim()) return c.error(ruta, `tiene que ser un texto (hay ${corto(v)})`);
  if (v.length > max) c.error(ruta, `es demasiado largo: ${v.length} caracteres de ${max}`);
  return v;
}, "texto que no se traduce");

export const numero = (min = -1e9, max = 1e9) => tipo((v, ruta, c) => (typeof v === "number" && v >= min && v <= max ? v : c.error(ruta, `tiene que ser un número entre ${min} y ${max} (hay ${corto(v)})`)), "número");
export const si = tipo((v, ruta, c) => (typeof v === "boolean" ? v : c.error(ruta, `tiene que ser true o false (hay ${corto(v)})`)), "true o false");
export const uno = (...valores) => tipo((v, ruta, c) => (valores.includes(v) ? v : c.error(ruta, `«${v}» no vale. Puede ser: ${valores.join(", ")}`)), valores.join(" | "));
export const icono = tipo((v, ruta, c) => c.icono(v, ruta), "icono");
export const foto = tipo((v, ruta, c) => c.foto(v, ruta), "foto");
export const personaje = tipo((v, ruta, c) => c.personaje(v, ruta), "personaje");
export const formula = tipo((v, ruta, c) => c.formula(v, ruta), "fórmula");
export const cualquiera = tipo((v) => v, "cualquier cosa");

export const lista = (de, min = 1, max = 99) => tipo((v, ruta, c) => {
  if (!Array.isArray(v)) return c.error(ruta, `tiene que ser una lista (hay ${corto(v)})`);
  if (v.length < min || v.length > max) c.error(ruta, `tiene ${v.length} y tienen que ser entre ${min} y ${max}`);
  return v.map((x, i) => de.mira(x, `${ruta}[${i + 1}]`, c));
}, "lista");

/** Los campos que acaban en «?» se pueden dejar. */
export const obj = (campos, revisa) => {
  const def = Object.entries(campos).map(([k, t]) => ({ k: k.replace(/\?$/, ""), opcional: k.endsWith("?"), t }));
  return Object.assign(tipo((v, ruta, c) => {
    if (!esObj(v)) return c.error(ruta, `tiene que llevar los campos ${def.map((d) => d.k + (d.opcional ? "?" : "")).join(", ")} (hay ${corto(v)})`);
    const sale = {};
    for (const { k, opcional, t } of def) {
      if (v[k] == null) {
        if (!opcional) c.error(ruta, `falta «${k}»`);
      } else sale[k] = t.mira(v[k], ruta ? `${ruta}.${k}` : k, c);
    }
    for (const k of Object.keys(v)) if (!def.some((d) => d.k === k)) c.error(ruta, `no se conoce el campo «${k}». Los que hay: ${def.map((d) => d.k).join(", ")}${v[k] === null ? ". ¿Es un trozo de una frase con comas? Entonces la frase va entre comillas" : ""}`);
    revisa?.(v, ruta, c, sale);
    return sale;
  }, "campos"), { campos });
};
/** Un mapa { nombre: algo } con nombres libres. */
export const mapa = (de) => tipo((v, ruta, c) => (esObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, de.mira(x, `${ruta}.${k}`, c)])) : c.error(ruta, "tiene que ser un mapa «nombre: …»")), "mapa");

// ── Partes que se repiten ──
export const ANIMOS = ["normal", "contento", "triste", "preocupado", "enfadado", "sorprendido", "serio", "duda", "llora", "calma"];
export const FONDOS = ["blanco", "niebla", "sol", "mar", "marino", "rojo", "verde", "arena"];
export const ESCENAS = ["cocina", "bano", "dormitorio", "salon", "calle", "almacen", "huerto", "oficina", "consulta", "playa", "clase", "lupa"];
export const MAPAS = ["canarias", "tenerife", "gran-canaria", "lanzarote", "fuerteventura", "la-palma", "la-gomera", "el-hierro", "espana", "europa", "africa", "america", "mundo"];

const opcion = obj({ texto: texto(220), "bien?": si, porque: texto(320), "icono?": icono });
const unaBuena = (l, ruta, c) => {
  if (!Array.isArray(l)) return;
  const n = l.filter((o) => o?.bien === true).length;
  if (n !== 1) c.error(ruta, `tiene que haber una opción con «bien: true», y solo una (hay ${n})`);
};
const opciones = tipo((v, ruta, c) => (unaBuena(v, ruta, c), lista(opcion, 2, 5).mira(v, ruta, c)), "opciones");
const cosa = { "icono?": icono, "foto?": foto };

/** Dentro de un documento: [[lo que hay que tocar||por qué]]. */
const conTrampas = (max) => tipo((v, ruta, c) => {
  if (typeof v !== "string") return c.error(ruta, "tiene que ser un texto");
  // Cada trozo se traduce aparte: lo de fuera, lo marcado y su explicación
  // «[[sal||…]] , agua»: el espacio de más antes de la coma se vería en la pantalla
  return v.replace(/\]\]\s+(?=[,.;:)»])/g, "]]").split(/(\[\[[^\]]*\]\])/).map((t, i) => {
    if (i % 2 === 0) return t.trim() ? { t: guardaBordes(t, (x) => texto(max).mira(x, `${ruta}(${i + 1})`, c)) } : { t };
    const [que, porque, sobra] = t.slice(2, -2).split("||");
    if (!porque || sobra) return c.error(ruta, `«${t.slice(0, 40)}» tiene que ser [[lo que se toca||por qué]]`);
    c.marcas++;
    return { t: texto(200).mira(que, `${ruta}(${i + 1})`, c), porque: texto(320).mira(porque, `${ruta}(${i + 1}).porque`, c) };
  }).filter(Boolean);
}, "texto con [[marcas||por qué]]");
const guardaBordes = (t, f) => t.match(/^\s*/)[0] + (f(t.trim()) ?? "") + t.match(/\s*$/)[0];

// ── Las piezas ──
// juego: cuenta para el sol. Las demás solo enseñan.
const cosaMovil = obj({
  tipo: uno("app", "fila", "boton", "campo", "mensaje", "mio", "texto", "titulo", "foto", "aviso"),
  "texto?": texto(200), "nota?": texto(160), "icono?": icono, "foto?": foto, "bien?": si, "escribe?": fijo(80), "exacto?": si, "porque?": texto(240), "color?": uno("mar", "marino", "rojo", "verde", "sol", "gris"),
});

export const PIEZAS = {
  girar: { juego: true, de: lista(obj({ ...cosa, cara: texto(90), "titulo?": texto(80), dorso: texto(320) }), 2, 8) },
  elegir: { juego: true, de: opciones },
  ronda: { juego: true, de: lista(obj({ pregunta: texto(260), ...cosa, opciones }), 2, 8) },
  verdad: {
    juego: true,
    de: obj({ "etiquetas?": lista(texto(30), 2, 2), frases: lista(obj({ frase: texto(220), es: si, porque: texto(320), "icono?": icono }), 3, 10) }, (v, ruta, c) => {
      if (Array.isArray(v.frases) && new Set(v.frases.map((f) => f?.es)).size < 2) c.error(ruta, "todas las frases tienen la misma respuesta: mezcla de las dos");
    }),
  },
  clasificar: {
    juego: true,
    de: obj({ zonas: lista(texto(40), 2, 6), "colores?": lista(uno("verde", "ambar", "rojo", "azul", "gris", "naranja", "amarillo", "blanco"), 2, 6), cosas: lista(obj({ ...cosa, texto: texto(90), va: numero(1, 6), "porque?": texto(260) }), 4, 14) }, (v, ruta, c) => {
      if (!Array.isArray(v.zonas) || !Array.isArray(v.cosas)) return;
      v.cosas.forEach((x, i) => x?.va > v.zonas.length && c.error(`${ruta}.cosas[${i + 1}]`, `«va: ${x.va}» y solo hay ${v.zonas.length} zonas (la primera es 1)`));
      v.zonas.forEach((z, i) => v.cosas.some((x) => x?.va === i + 1) || c.error(ruta, `en la zona ${i + 1} («${z}») no va nada`));
      if (v.colores && v.colores.length !== v.zonas.length) c.error(ruta, "«colores» tiene que llevar uno por zona");
    }),
  },
  ordenar: { juego: true, de: obj({ pasos: lista(obj({ "icono?": icono, texto: texto(140) }), 3, 8), "porque?": texto(320) }) },
  emparejar: { juego: true, de: lista(obj({ "icono?": icono, a: texto(90), b: texto(140) }), 3, 7) },
  memoria: { juego: true, de: lista(obj({ icono, texto: texto(40) }), 3, 10) },
  recuerda: {
    juego: true,
    de: obj({ "segundos?": numero(3, 60), cosas: lista(obj({ icono, texto: texto(40) }), 3, 9), intrusos: lista(obj({ icono, texto: texto(40) }), 3, 9) }),
  },
  explorar: {
    juego: true,
    de: obj({ "foto?": foto, "mapa?": uno(...MAPAS), "escena?": uno(...ESCENAS), puntos: lista(obj({ "x?": numero(0, 100), "y?": numero(0, 100), "lat?": numero(-90, 90), "lon?": numero(-180, 180), "icono?": icono, titulo: texto(80), texto: texto(400) }), 2, 12) }, (v, ruta, c) => {
      if (["foto", "mapa", "escena"].filter((k) => v[k]).length !== 1) c.error(ruta, "lleva «foto», «mapa» o «escena», y solo uno");
      for (const [i, p] of (Array.isArray(v.puntos) ? v.puntos : []).entries()) {
        const porMapa = p?.lat != null && p?.lon != null;
        if (v.mapa ? !porMapa : p?.x == null || p?.y == null) c.error(`${ruta}.puntos[${i + 1}]`, v.mapa ? "en un mapa los puntos van con «lat» y «lon»" : "faltan «x» e «y», en tanto por ciento desde arriba a la izquierda");
        if (v.escena && !p?.icono) c.error(`${ruta}.puntos[${i + 1}]`, "en una escena cada punto necesita «icono»: es lo que se ve");
      }
    }),
  },
  dialogo: {
    juego: true,
    de: obj({
      con: personaje, "lugar?": texto(80), "yo?": texto(40),
      turnos: lista(obj({ "dice?": texto(400), "animo?": uno(...ANIMOS), "yo?": texto(320), "cuenta?": texto(320), "elige?": opcionesDialogo() }, (v, ruta, c) => {
        if (["dice", "yo", "cuenta", "elige"].filter((k) => v[k] != null).length !== 1) c.error(ruta, "cada turno es una sola cosa: «dice», «yo», «cuenta» o «elige»");
      }), 3, 16),
    }, (v, ruta, c) => Array.isArray(v.turnos) && !v.turnos.some((t) => t?.elige) && c.error(ruta, "en un diálogo hay que poder elegir al menos una vez")),
  },
  historia: {
    juego: true,
    de: obj({
      empieza: fijo(30),
      escenas: mapa(obj({ "foto?": foto, "icono?": icono, "personaje?": personaje, "animo?": uno(...ANIMOS), "titulo?": texto(80), texto: texto(600), "pregunta?": texto(110), "opciones?": lista(obj({ texto: texto(180), va: fijo(30) }), 1, 4), "final?": uno("bien", "regular", "mal", "asi") })),
    }, (v, ruta, c) => {
      const hay = Object.keys(v.escenas ?? {});
      if (!hay.includes(v.empieza)) c.error(ruta, `«empieza: ${v.empieza}» no es ninguna escena`);
      const vistas = new Set();
      (function ir(n) {
        if (vistas.has(n) || !hay.includes(n)) return;
        vistas.add(n);
        for (const o of v.escenas[n]?.opciones ?? []) ir(o?.va);
      })(v.empieza);
      for (const [k, e] of Object.entries(v.escenas ?? {})) {
        if (!vistas.has(k)) c.error(`${ruta}.${k}`, "a esta escena no se llega nunca");
        if (!e?.opciones === !e?.final) c.error(`${ruta}.${k}`, "cada escena lleva «opciones» o es un «final: bien | regular | mal | asi»");
        for (const o of e?.opciones ?? []) if (!hay.includes(o?.va)) c.error(`${ruta}.${k}`, `«va: ${o?.va}» no es ninguna escena`);
      }
      if (!Object.values(v.escenas ?? {}).some((e) => ["bien", "asi"].includes(e?.final))) c.error(ruta, "hace falta al menos un «final: bien», o «asi» si no hay uno mejor que otro");
    }),
  },
  encuentra: {
    juego: true,
    de: obj({
      documento: uno("sms", "whatsapp", "correo", "web", "carta", "contrato", "factura", "anuncio", "etiqueta", "nota"),
      "de?": texto(120), "para?": texto(120), "asunto?": texto(140), "logo?": icono, "que?": texto(60),
      parrafos: lista(conTrampas(600), 1, 14),
    }),
  },
  calcular: {
    juego: true,
    de: obj({
      campos: lista(obj({ id: fijo(20), nombre: texto(80), min: numero(), max: numero(), "paso?": numero(0.0001), valor: numero(), "unidad?": texto(20), "icono?": icono }), 1, 8),
      resultados: lista(obj({ nombre: texto(90), formula, "formato?": uno("numero", "euros", "porcentaje", "anos", "horas"), "unidad?": texto(30), "grande?": si, "color?": uno("mar", "sol", "rojo", "verde", "marino") }), 1, 6),
      "mensajes?": lista(obj({ si: formula, texto: texto(300), "tono?": uno("bien", "ojo", "mal") }), 1, 6),
    }, (v, ruta, c) => {
      const ids = (Array.isArray(v.campos) ? v.campos : []).map((x) => x?.id);
      for (const id of ids) if (!/^[a-z][a-z0-9]*$/.test(id ?? "")) c.error(ruta, `el id «${id}» solo puede llevar letras minúsculas sin tilde y números`);
      for (const f of [...(v.resultados ?? []), ...(v.mensajes ?? [])].map((x) => x?.formula ?? x?.si)) {
        for (const [n] of String(f).matchAll(/[a-z][a-z0-9]*/g)) if (!ids.includes(n) && !["min", "max", "abs", "raiz", "entero", "redondea", "arriba"].includes(n)) c.error(ruta, `la fórmula «${f}» usa «${n}», que no es ningún campo`);
      }
    }),
  },
  linea: { juego: true, de: lista(obj({ cuando: texto(40), ...cosa, titulo: texto(90), texto: texto(400) }), 3, 10) },
  pasos: { juego: true, de: lista(obj({ ...cosa, titulo: texto(90), texto: texto(400) }), 2, 10) },
  lista: { juego: true, de: obj({ "que?": texto(120), cosas: lista(texto(160), 3, 12), "cuantas?": numero(1, 12), "alAcabar?": texto(320) }) },
  plan: {
    juego: true,
    de: obj({ titulo: texto(80), campos: lista(obj({ pregunta: texto(160), "ejemplo?": texto(160), "opciones?": lista(texto(100), 2, 8), "largo?": si, "icono?": icono }), 1, 12), "aviso?": texto(240) }),
  },
  pelicula: {
    juego: true,
    de: obj({ tomas: lista(obj({
      escena: uno(...ESCENAS), "hora?": fijo(8), "titulo?": texto(70), "norma?": texto(60), dice: texto(260), "oscuro?": si,
      "sale?": lista(obj({ "mancha?": si, "personaje?": personaje, "animo?": uno(...ANIMOS), "globo?": texto(80), "icono?": icono, x: numero(0, 100), "y?": numero(0, 100), "tam?": numero(0.4, 6), "cuantos?": numero(1, 400), "entra?": uno("izquierda", "derecha", "arriba", "aparece"), "mueve?": uno("sube", "lados", "gira", "tiembla") }, (v, ruta, c) => {
        if ([v.personaje, v.icono, v.mancha].filter(Boolean).length !== 1) c.error(ruta, "sale un «personaje», un «icono» o una «mancha»");
        if (v.globo && !v.personaje) c.error(ruta, "el «globo» lo dice un personaje");
        if (v.cuantos && !v.icono) c.error(ruta, "«cuantos» repite un «icono», no a una persona");
      }), 1, 8),
    }), 3, 24) }),
  },
  respirar: { juego: true, de: obj({ coge: numero(1, 12), "aguanta?": numero(0, 12), suelta: numero(1, 14), "espera?": numero(0, 12), "vueltas?": numero(1, 20), "alAcabar?": texto(240) }) },
  ritmo: { juego: true, de: obj({ min: numero(30, 240), max: numero(30, 240), "golpes?": numero(8, 60), "icono?": icono, "alAcabar?": texto(240) }) },
  escribir: {
    juego: true,
    de: lista(obj({ "icono?": icono, pregunta: texto(260), "antes?": fijo(160), "despues?": fijo(160), vale: lista(fijo(80), 1, 8), "pista?": texto(200), "porque?": texto(300), "exacto?": si, "idioma?": uno("es", "en", "fr", "ar", "de", "it") }), 1, 8),
  },
  frases: { juego: true, de: obj({ idioma: uno("es", "en", "fr", "ar", "de", "it"), frases: lista(obj({ "icono?": icono, frase: fijo(160), significa: texto(160), "suena?": fijo(160) }), 2, 12) }) },
  adivina: { juego: true, de: obj({ pregunta: texto(260), min: numero(), max: numero(), "paso?": numero(0.0001), valor: numero(), "unidad?": texto(30), "margen?": numero(0), porque: texto(400) }) },
  termometro: { juego: true, de: obj({ "pregunta?": texto(200), niveles: lista(obj({ nombre: texto(60), color: uno("azul", "verde", "amarillo", "naranja", "rojo"), "icono?": icono, texto: texto(360) }), 3, 6) }) },
  dinero: { juego: true, de: lista(obj({ "icono?": icono, texto: texto(200), precio: numero(0.01, 999), "paga?": numero(0.01, 1000) }), 1, 6) },
  movil: {
    juego: true,
    de: obj({
      "aparato?": uno("movil", "ordenador", "cajero"),
      pasos: lista(obj({ pide: texto(240), titulo: texto(80), "color?": uno("mar", "marino", "rojo", "verde", "blanco"), "forma?": uno("lista", "rejilla", "chat"), cosas: lista(cosaMovil, 1, 14), "luego?": texto(300) }, (v, ruta, c) => {
        const n = (Array.isArray(v.cosas) ? v.cosas : []).filter((x) => x?.bien).length;
        if (n !== 1) c.error(ruta, `tiene que haber una cosa con «bien: true», la que hay que tocar (hay ${n})`);
      }), 1, 12),
    }),
  },
  formulario: {
    juego: true,
    de: obj({ titulo: texto(100), "ficha?": lista(obj({ que: texto(60), dato: texto(120) }), 1, 10), campos: lista(obj({ etiqueta: texto(100), "ayuda?": texto(240), "vale?": lista(texto(100), 1, 6), "opciones?": lista(texto(100), 2, 8), "correcta?": numero(1, 8), "porque?": texto(260) }, (v, ruta, c) => {
      if (!v.vale === !v.opciones) c.error(ruta, "cada campo lleva «vale» (se escribe) u «opciones» con «correcta» (se elige)");
      if (v.opciones && !(v.correcta <= v.opciones.length)) c.error(ruta, "«correcta» es el número de la opción buena");
    }), 2, 10), "alAcabar?": texto(300) }),
  },
  sopa: { juego: true, de: obj({ "lado?": numero(6, 14), palabras: lista(texto(12), 3, 10) }) },
  codigo: {
    juego: true,
    de: obj({
      lenguaje: uno("html", "js", "python", "sql"), pide: texto(500), inicial: fijo(3000), solucion: fijo(3000), "pista?": texto(300),
      "salida?": fijo(600), "elementos?": lista(obj({ selector: fijo(80), "texto?": fijo(120), "estilo?": fijo(80) }), 1, 6), "lleva?": lista(fijo(80), 1, 8), "tablas?": fijo(4000),
    }, (v, ruta, c) => {
      if (v.lenguaje === "html" && !v.elementos && !v.lleva) c.error(ruta, "para comprobar HTML hace falta «elementos» o «lleva»");
      if (["js", "python"].includes(v.lenguaje) && !v.salida && !v.lleva) c.error(ruta, "hace falta «salida» (lo que tiene que escribir el programa) o «lleva»");
    }),
  },
  propio: { juego: true, de: obj({ "usa?": fijo(40), "html?": fijo(20000), "css?": fijo(30000), "js?": fijo(60000), "textos?": mapa(texto(600)), "datos?": cualquiera, "prueba?": fijo(6000) }) },
  // Enseñan, sin nada que resolver
  puntos: { de: lista(obj({ "icono?": icono, "titulo?": texto(80), texto: texto(260) }), 2, 7) },
  columnas: { de: lista(obj({ titulo: texto(80), "tono?": uno("bien", "mal", "mar", "sol"), "icono?": icono, puntos: lista(texto(180), 1, 7) }), 2, 3) },
  tabla: { de: obj({ cabecera: lista(texto(60), 2, 5), filas: lista(lista(texto(160), 2, 5), 1, 12) }, (v, ruta, c) => (v.filas ?? []).forEach((f, i) => f?.length !== v.cabecera?.length && c.error(`${ruta}.filas[${i + 1}]`, "no tiene las mismas columnas que la cabecera"))) },
  barras: { de: obj({ "unidad?": texto(20), datos: lista(obj({ nombre: texto(70), valor: numero(0), "icono?": icono, "color?": uno("mar", "sol", "rojo", "verde", "marino") }), 2, 8), "fuente?": texto(160) }) },
  telefonos: { de: lista(obj({ numero: fijo(20), nombre: texto(80), "texto?": texto(200), "icono?": icono, "urgente?": si }), 1, 6) },
  galeria: { de: lista(obj({ foto, "pie?": texto(160) }), 2, 6) },
};
function opcionesDialogo() {
  const una = obj({ texto: texto(260), "bien?": si, responde: texto(320), "animo?": uno(...ANIMOS), "porque?": texto(320) });
  return tipo((v, ruta, c) => {
    if (Array.isArray(v) && !v.some((o) => o?.bien)) c.error(ruta, "tiene que haber al menos una opción con «bien: true»");
    return lista(una, 2, 4).mira(v, ruta, c);
  }, "opciones");
}

const porPiezas = Object.fromEntries(Object.entries(PIEZAS).map(([k, p]) => [`${k}?`, p.de]));
export const PANTALLA = obj({
  "titulo?": texto(110), "texto?": texto(700), "fondo?": uno(...FONDOS), "portada?": si, "foto?": foto, "encuadre?": uno("arriba", "abajo", "izquierda", "derecha"), "icono?": icono, "personaje?": personaje, "animo?": uno(...ANIMOS), "bocadillo?": texto(260),
  "aviso?": obj({ tipo: uno("consejo", "ojo", "emergencia", "dato", "bien"), texto: texto(400) }), "resumen?": lista(texto(200), 1, 6),
  ...porPiezas,
}, (v, ruta, c) => {
  const suyas = Object.keys(PIEZAS).filter((k) => v[k] != null);
  if (suyas.length > 1) c.error(ruta, `lleva ${suyas.length} piezas (${suyas.join(", ")}): pon cada una en su pantalla`);
  if (!v.titulo && !v.texto && !v.foto) c.error(ruta, "necesita al menos «titulo» o «texto»");
  if (v.portada && !v.foto && !v.icono && !v.personaje) c.error(ruta, "una portada lleva «foto», «icono» o «personaje»");
  if (v.bocadillo && !v.personaje) c.error(ruta, "el bocadillo lo dice alguien: falta «personaje»");
});

/** Lo que hay que mirar para contestar: un albarán, una etiqueta, una hoja de registro. */
const papel = obj({ titulo: texto(120), "lineas?": lista(texto(200), 1, 12), "tabla?": lista(lista(tipo((v, ruta, c) => (v === "" ? "" : texto(80).mira(v, ruta, c)), "texto"), 2, 6), 2, 12) }, (v, ruta, c) => {
  if (!v.lineas && !v.tabla) c.error(ruta, "lleva «lineas», «tabla» o las dos");
  if (Array.isArray(v.tabla) && new Set(v.tabla.map((f) => f?.length)).size > 1) c.error(`${ruta}.tabla`, "todas las filas llevan las mismas columnas; si una casilla va vacía, \"\"");
});

const pregunta = { p: texto(500), "papel?": papel, si: texto(260), no: lista(texto(260), 1, 5), por: texto(500) };
export const CAPITULO = obj({
  titulo: texto(110), "descripcion?": texto(600),
  paginas: lista(obj({ titulo: texto(40), pantallas: lista(PANTALLA, 3, 14), "final?": obj({ "titulo?": texto(110), "texto?": texto(400), "resumen?": lista(texto(200), 1, 6) }) }), 1, 10),
  "muestra?": numero(1, 10),
  preguntas: lista(obj(pregunta), 3, 40),
});

/** examen.yaml: preguntas que solo salen en el examen final. `muestra` dice cuántas salen; las demás del examen son de los capítulos. */
export const EXAMEN = obj({ muestra: numero(1, 30), preguntas: lista(obj({ capitulo: fijo(60), ...pregunta }), 3, 120) });

export const CURSO = obj({
  id: fijo(40), "version?": numero(1, 9999), titulo: texto(110), resumen: texto(190), descripcion: texto(2500),
  tematicas: lista(fijo(40), 1, 5), acceso: uno("abierto", "cerrado"), "espacio?": uno("todos", "equipo", "premium"), "precio?": numero(0.5, 9999), horas: numero(0.1, 100), "salida_rapida?": si,
  "ensena?": uno("es", "en", "fr", "ar"), // la lengua que se aprende en el curso: lo que no se traduce lo lee una voz de esa lengua
  "borrador?": si, // a medias: en la web solo lo ve administración
  "materiales?": lista(obj({ archivo: fijo(200), titulo: texto(160), "capitulo?": fijo(60) }), 1, 60), // de la carpeta materiales/
  "tareas?": lista(obj({ titulo: texto(160), "texto?": texto(6000), "capitulo?": fijo(60), "correccion?": fijo(80) }), 1, 20),
  portada: obj({ "foto?": foto, "icono?": icono, "color?": uno("mar", "marino", "sol", "rojo", "verde", "arena") }),
  capitulos: lista(fijo(60), 1, 20), "examen?": numero(3, 30),
  fuentes: lista(obj({ titulo: fijo(200), "url?": fijo(400), "fecha?": fijo(40) }), 1, 80),
  "revisado?": fijo(40),
});
