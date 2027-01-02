/**
 * Del curso escrito (curso.yaml, un fichero por capítulo y las traducciones) a lo que
 * publica la plataforma: páginas, ficha y preguntas. Deja el resultado en salida/.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { dump } from "js-yaml";
import sharp from "sharp";
import { MAPAS, PIEZAS } from "./esquema.mjs";
import { OTROS, clave, leerCurso, piezaDe, rutaDeFoto } from "./lee.mjs";
import { hayIcono, svgDeIcono } from "./iconos.mjs";
import { nombresDe } from "./nombres.mjs";
import { dibujar } from "./personajes.mjs";
import { svgDeMapa } from "./mapas.mjs";
import { HARNESS, PIEZAS as MOTOR } from "./rutas.mjs";
import { idiomasDe, leerTraduccion, revisarTraduccion, traductor } from "./traducciones.mjs";

/** En árabe, «922 28 29 24» saldría con los grupos al revés: se envuelve para que se lea igual que en español. */
const CIFRA = String.raw`\*{0,2}\d+(?:[.,]\d+)*(?:/\d+(?![\d/]))?\*{0,2}(?:[ \u00a0]?[%€])?\*{0,2}`;
const ENTRE = String.raw`(?: ?[+−×÷=] ?| / )`; // lo que va entre dos cifras de una cuenta
const PARTE = String.raw`(?:\(${CIFRA}(?:${ENTRE}${CIFRA})+\)|${CIFRA})`; // una cifra o un paréntesis con su cuenta
const POR = String.raw`(?:/[A-Za-z]{1,6}(?:[²³]|(?![A-Za-z\u00c0-\u024f])))`; // «km/h», «€/kg»
const MENOS = String.raw`(?<![\d)%€]\*{0,2}[ \u00a0]?)−`; // «−18 °C»: el signo es del número, no una resta
const DE_IZQUIERDA = new RegExp(String.raw`${PARTE}(?:${ENTRE}${PARTE})+(?: ?= ?[?؟]?)?|\d+\.?[ºª](?: (?:de )?[A-Za-zÁ-ú]+)*|\+?\d+(?:[ \u00a0]\d+)+|\d+(?:[-–]\d+)+|(?<![A-Za-z])${CIFRA}${POR}|(?:${MENOS})?${CIFRA}[ \u00a0]?(?:kg|mg|km|cm|mm|ml|cl|kWh|kW|GB|MB|TB|Mbps|ppm|px|°[CF]|º[CF]?|[glmWhVA]|m[²³23])(?:${POR}|(?![A-Za-z\u00c0-\u024f]))|${MENOS}\d+(?:[.,]\d+)?`, "g");
// Lo que va entre acentos graves es código: se copia tal cual y ya se pinta de izquierda a derecha con su CSS
export const numerosDeIzquierda = (t) => t?.split(/(`[^`]*`)/).map((x, i) => (i % 2 ? x : x.replace(DE_IZQUIERDA, (n) => `\u2066${n}\u2069`))).join("");

/** Un texto como se lee en la pantalla: sin negritas, enlaces ni marcas de dirección. */
const llano = (t) => String(t ?? "").replace(/[\u200e\u200f\u2066-\u2069]|\*\*|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();

export class CursoConErrores extends Error {
  constructor(errores) {
    super(`${errores.length} errores:\n${errores.map((e) => `  ✗ ${e}`).join("\n")}`);
    this.errores = errores;
  }
}
const AVISOS = { consejo: "light-bulb", ojo: "warning", emergencia: "sos-button", dato: "information", bien: "check-mark-button" };
const slug = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
const html = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const colores = { mar: "#007896", marino: "#2f3f63", sol: "#ffcf00", rojo: "#c8141e", verde: "#2c7a47", arena: "#fff6dc" };

/** Siempre el mismo orden para la misma pregunta, pero sin que la buena caiga siempre en la misma letra. */
function barajar(lista, semilla) {
  let n = parseInt(clave(semilla), 36);
  const azar = () => ((n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296);
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

export async function construir(carpeta, { soloEspanol = false } = {}) {
  const leido = leerCurso(carpeta);
  const { curso, capitulos, propias, textos, usa, creditos, errores, avisos } = leido;
  if (errores.length) throw new CursoConErrores(errores);
  const idiomas = soloEspanol ? [] : idiomasDe(carpeta);
  const traduce = { es: (t) => t };
  for (const i of idiomas) {
    const hechas = leerTraduccion(carpeta, i);
    const r = revisarTraduccion(textos, i, hechas);
    errores.push(...r.errores);
    avisos.push(...r.avisos);
    const tr = traductor(hechas);
    traduce[i] = i === "ar" ? (t) => numerosDeIzquierda(tr(t)) : tr;
  }
  if (errores.length) throw new CursoConErrores(errores);

  const salida = join(carpeta, "salida");
  rmSync(salida, { recursive: true, force: true });
  const comun = join(salida, "comun");
  for (const d of ["", "i", "p", "f", "m"]) mkdirSync(join(comun, d), { recursive: true });
  const poner = (ruta, dato) => writeFileSync(join(salida, ruta), dato);

  // ── Lo que comparten las páginas ──
  for (const f of ["curso.css", "curso.js", "textos.js"]) copyFileSync(join(MOTOR, f), join(comun, f));
  const letra = (de, a) => copyFileSync(join(HARNESS, "node_modules", "@fontsource-variable", de), join(comun, a));
  letra("nunito/files/nunito-latin-wght-normal.woff2", "nunito.woff2");
  if (idiomas.includes("ar") || JSON.stringify(capitulos).match(/[\u0600-\u06FF]/)) letra("cairo/files/cairo-arabic-wght-normal.woff2", "cairo.woff2");
  else poner("comun/curso.css", readFileSync(join(MOTOR, "curso.css"), "utf8").replace(/^@font-face \{ font-family: Cairo;.*\n/m, "")); // sin árabe, la web avisaría de que falta esa letra
  const puestos = new Set();
  const icono = (n) => {
    if (!puestos.has(n)) poner(`comun/i/${n}.svg`, svgDeIcono(n));
    puestos.add(n);
    return `../comun/i/${n}.svg`;
  };
  const foto = (f, tr) => ({ src: `../comun/f/${slug(f.nombre)}.webp`, alt: tr(f.alt) });
  for (const n of usa.fotos.keys()) {
    const de = rutaDeFoto(carpeta, n);
    const a = join(comun, "f", `${slug(n)}.webp`);
    // Muchos lo ven con pocos datos en el móvil: ninguna foto pasa de unos 150 KB
    const ligera = await sharp(de).rotate().resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true }).webp({ quality: 45, effort: 6 }).toBuffer();
    if (de.endsWith(".webp") && statSync(de).size <= ligera.length) copyFileSync(de, a);
    else writeFileSync(a, ligera);
  }

  // ── De los datos de una pantalla a los que usa la página: rutas en vez de nombres, y su idioma ──
  const caras = (p, animos, tr) => ({ nombre: textos.has(p.nombre) ? tr(p.nombre) : p.nombre, caras: Object.fromEntries([...animos].map((a) => {
    const f = `comun/p/${p.quien}-${a}.svg`;
    if (!puestos.has(f)) poner(f, dibujar(p.quien, a));
    puestos.add(f);
    return [a, `../${f}`];
  })) });
  const animosDe = (x) => [...JSON.stringify(x).matchAll(/"animo":"(\w+)"/g)].map((m) => m[1]);
  /** `libre`: los `datos` de una pieza propia, donde un «mapa» puede ser cualquier cosa y hay nombres que solo usa el código (nombres.mjs). */
  function pasar(v, tr, animos, libre = null) {
    if (typeof v === "string") {
      const t = v.trim();
      return textos.has(t) && !libre?.has(t) ? v.replace(t, () => tr(t)) : v;
    }
    if (Array.isArray(v)) return v.map((x) => pasar(x, tr, animos, libre));
    if (typeof v !== "object" || v === null) return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => {
      if (["icono", "logo"].includes(k) && typeof x === "string" && (!libre || hayIcono(x))) return [k, icono(x)];
      if (k === "foto" && x?.nombre) return [k, foto(x, tr)];
      if (["personaje", "con"].includes(k) && x?.quien) return [k, caras(x, animos, tr)];
      if (k === "mapa" && typeof x === "string" && (!libre || MAPAS.includes(x))) {
        if (!puestos.has(x)) poner(`comun/m/${x}.svg`, svgDeMapa(x));
        puestos.add(x);
        return [k, `../comun/m/${x}.svg`];
      }
      // Código y lo demás que no se traduce, aunque coincida con una frase
      // Los ajustes de una pieza tampoco: `formato: horas` no es la palabra «horas»
      if (!libre && ["encuadre", "formato", "color", "tipo", "forma", "fondo", "documento", "aparato", "final", "tono", "idioma", "animo", "escena", "entra", "hora"].includes(k) && typeof x === "string") return [k, x];
      if (["inicial", "solucion", "salida", "tablas", "vale", "escribe", "frase", "suena", "numero", "antes", "despues", "html", "css", "js", "id", "formula", "si", "va", "empieza", "lenguaje"].includes(k) && typeof x !== "object" && k !== "frase") return [k, x];
      return [k, pasar(x, tr, animos, libre ?? (k === "propio" && x.datos ? nombresDe(x) : null))];
    }));
  }
  const pantalla = (s, tr, arabe = false) => {
    const pieza = piezaDe(s);
    const animos = new Set(["normal", ...animosDe(s), ...(s.dialogo ? ["contento", "serio"] : [])]);
    // «vale» se traduce en los formularios, pero no en lo que se escribe tal cual
    const listo = pasar(s, tr, animos);
    if (s.formulario) listo.formulario.campos.forEach((c, i) => { const v = s.formulario.campos[i].vale; if (v) c.vale = [...new Set([...v, ...v.map(tr)])]; });
    if (s.escribir) listo.escribir.forEach((r, i) => (r.vale = s.escribir[i].vale));
    if (s.frases) listo.frases.frases.forEach((f, i) => (f.frase = s.frases.frases[i].frase));
    if (s.propio?.css) listo.propio.css = undefined;
    // Las cuentas escritas en el html de una pieza propia, igual que las de los textos: solo lo que va entre etiquetas
    if (arabe && s.propio?.html) listo.propio.html = s.propio.html.replace(/>([^<>{}]*\d[^<>{}]*)</g, (_, x) => `>${numerosDeIzquierda(x)}<`);
    if (s.propio?.textos) listo.propio.textos = Object.fromEntries(Object.entries(s.propio.textos).map(([k, t]) => [k, tr(t)]));
    // Los dibujos que una pieza propia nombra por su ruta también van con el curso
    for (const [, n] of `${s.propio?.html ?? ""}${s.propio?.js ?? ""}`.matchAll(/comun\/i\/([a-z0-9-]+)\.svg/g)) if (hayIcono(n)) icono(n);
    return { ...listo, pieza, juego: Boolean(pieza && PIEZAS[pieza].juego) };
  };

  // ── Las páginas ──
  const creditosUsados = [...new Set(usa.fotos.keys())].map((n) => (n.startsWith("fundacion/") ? { texto: "Fundación Canaria José Luis Montesinos" } : creditos[n])).filter(Boolean);
  const dibujos = [{ texto: "Fluent Emoji (Microsoft, MIT)" }, ...(usa.personajes.size ? [{ texto: "Avataaars (Pablo Stanley) + DiceBear" }] : []), ...(puestosDeMapa(capitulos) ? [{ texto: "Mapas: Instituto Geográfico Nacional y Natural Earth" }] : [])];
  const unicos = (l) => l.filter((x, i) => l.findIndex((y) => y.texto === x.texto && y.url === x.url) === i);
  const ficha = [];
  capitulos.forEach((c, ci) => {
    mkdirSync(join(salida, c.nombre), { recursive: true });
    const documentos = [];
    c.paginas.forEach((p, pi) => {
      const nombre = `${pi + 1}-${slug(p.titulo)}`;
      const ultima = ci === capitulos.length - 1 && pi === c.paginas.length - 1;
      const suyas = JSON.stringify(p.pantallas);
      const python = suyas.includes('"lenguaje":"python"');
      const sql = suyas.includes('"lenguaje":"sql"');
      const css = p.pantallas.map((s) => s.propio?.css).filter(Boolean).join("\n");
      if (python && !puestos.has("skulpt")) {
        puestos.add("skulpt");
        for (const f of ["skulpt.min.js", "skulpt-stdlib.js"]) copyFileSync(join(HARNESS, "node_modules/skulpt/dist", f), join(comun, f));
      }
      if (sql && !puestos.has("sql")) puestos.add("sql"), copyFileSync(join(HARNESS, "node_modules/sql.js/dist/sql-asm.js"), join(comun, "sql.js"));
      if (suyas.includes('"codigo"')) copyFileSync(join(MOTOR, "codigo.js"), join(comun, "codigo.js"));
      for (const i of ["es", ...idiomas]) {
        const suyos = new Set(); // en un curso de idiomas, lo que se queda igual en todas las traducciones es lo que se aprende
        const tr = !curso.ensena || curso.ensena === i ? traduce[i] : (t) => {
          if (/\p{L}/u.test(t ?? "") && idiomas.every((x) => llano(traduce[x](t)) === llano(t))) suyos.add(llano(t));
          return traduce[i](t);
        };
        const dato = {
          idioma: i,
          pantallas: p.pantallas.map((s) => pantalla(s, tr, i === "ar")),
          final: pasar(p.final ?? {}, tr, []),
          ...(suyos.size && idiomas.length && { lengua: { idioma: curso.ensena, textos: [...suyos] } }),
          avisos: Object.fromEntries([...new Set(p.pantallas.map((s) => s.aviso?.tipo).filter(Boolean))].map((t) => [AVISOS[t], icono(AVISOS[t])])),
          ...(ultima && { fuentes: { fecha: curso.revisado, fuentes: curso.fuentes, creditos: unicos([...creditosUsados, ...dibujos]).map(({ texto, url }) => ({ texto, url })) } }),
        };
        const guiones = ["textos.js", ...(python ? ["skulpt.min.js", "skulpt-stdlib.js"] : []), ...(sql ? ["sql.js"] : []), ...(suyas.includes('"codigo"') ? ["codigo.js"] : []), "curso.js"];
        poner(`${c.nombre}/${nombre}${i === "es" ? "" : `.${i}`}.html`, `<!doctype html>
<html lang="${i}"${i === "ar" ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(`${tr(p.titulo)} · ${tr(c.titulo)}`)}</title>
<link rel="stylesheet" href="../comun/curso.css">${css ? `\n<style>${css.replace(/<\/style/gi, "")}</style>` : ""}
<script type="application/json" id="pagina">${JSON.stringify(dato).replace(/</g, "\\u003c")}</script>
${guiones.map((g) => `<script src="../comun/${g}" defer></script>`).join("\n")}
</head>
<body></body>
</html>
`);
      }
      documentos.push({ archivo: `${nombre}.html`, titulo: p.titulo });
    });
    ficha.push({ titulo: c.titulo, ...(c.descripcion && { descripcion: c.descripcion }), carpeta: c.nombre, preguntas: c.muestra ?? 4, documentos });
  });

  // ── La portada ──
  const { portada } = curso;
  const fondo = colores[portada.color ?? "mar"];
  if (portada.foto) await sharp(rutaDeFoto(carpeta, portada.foto.nombre)).rotate().resize(1200, 675, { fit: "cover", position: "attention" }).webp({ quality: 60, effort: 6 }).toFile(join(salida, "portada.webp"));
  else {
    const arco = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"><rect width="1200" height="675" fill="${fondo}"/><g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="46" stroke-linecap="round" transform="translate(600 640) scale(2.6)"><path d="M-100 0C-96-66-52-101 2-100 58-99 97-60 100 0" stroke-width="24"/>${[-78, -46, -14, 18, 50, 82].map((g) => `<path d="M0-138C3-152 2-164 6-180" stroke-width="21" transform="rotate(${g})"/>`).join("")}</g></svg>`;
    const dib = await sharp(Buffer.from(svgDeIcono(portada.icono)), { density: 1200 }).resize(400, 400).png().toBuffer();
    await sharp(Buffer.from(arco)).composite([{ input: dib, gravity: "centre" }]).webp({ quality: 80 }).toFile(join(salida, "portada.webp"));
  }

  // ── Lo que se descarga y las tareas ──
  const { materiales = [], tareas = [] } = curso;
  /** «materiales/hoja.pdf» y, si están, hoja.fr.pdf y los demás. */
  const enIdioma = (f, i) => f.replace(/(\.\w+)$/, `.${i}$1`);
  for (const { archivo } of materiales) for (const f of [archivo, ...idiomas.map((i) => enIdioma(archivo, i))]) {
    if (!existsSync(join(carpeta, f))) { if (f !== archivo) avisos.push(`${f}: no está; en ese idioma se descargará en español`); continue; }
    mkdirSync(dirname(join(salida, f)), { recursive: true });
    cpSync(join(carpeta, f), join(salida, f));
  }
  for (const { correccion } of tareas) if (correccion) copyFileSync(join(carpeta, correccion), join(salida, correccion));

  // ── La ficha y las preguntas ──
  const deIdioma = (tr) => ({
    titulo: tr(curso.titulo), resumen: tr(curso.resumen), descripcion: tr(curso.descripcion),
    capitulos: capitulos.map((c) => ({ titulo: tr(c.titulo), descripcion: c.descripcion ? tr(c.descripcion) : "", documentos: c.paginas.map((p) => tr(p.titulo)) })),
    ...(tareas.length && { tareas: tareas.map((x) => ({ titulo: tr(x.titulo), texto: x.texto ? tr(x.texto) : "" })) }),
    ...(materiales.length && { materiales: materiales.map((m) => tr(m.titulo)) }),
  });
  const banco = [...capitulos.flatMap((c) => c.preguntas.map((q) => ({ ...q, capitulo: c.nombre }))), ...(propias?.preguntas ?? []).map((q) => ({ ...q, solo_examen: true }))];
  poner("curso.yaml", dump({
    id: curso.id, version: curso.version ?? 1, titulo: curso.titulo, tematicas: curso.tematicas, resumen: curso.resumen, descripcion: curso.descripcion, acceso: curso.acceso, ...(curso.espacio && { espacio: curso.espacio }), ...(curso.precio && { precio: curso.precio }), ...(curso.borrador && { borrador: true }), horas: curso.horas,
    portada: "portada.webp", ...(curso.salida_rapida && { salida_rapida: true }), capitulos: ficha, examen_final: { preguntas: curso.borrador ? Math.min(curso.examen ?? 10, banco.length) : (curso.examen ?? 10), ...(propias && { propias: propias.muestra }) },
    ...(materiales.length && { materiales }), ...(tareas.length && { tareas }),
    ...(idiomas.length && { traducciones: Object.fromEntries(idiomas.map((i) => [i, deIdioma(traduce[i])])) }),
  }, { lineWidth: -1 }));
  poner("preguntas.json", JSON.stringify(banco.map((q) => {
    const orden = barajar([q.si, ...q.no], q.p);
    const letras = (tr) => Object.fromEntries(orden.map((o, i) => ["abcdefgh"[i], tr(o)]));
    return {
      capitulo: q.capitulo, ...(q.solo_examen && { solo_examen: true }), pregunta: q.p, ...(q.papel && { papel: q.papel }), opciones: letras((t) => t), correcta: "abcdefgh"[orden.indexOf(q.si)], explicacion: q.por,
      ...(idiomas.length && { traducciones: Object.fromEntries(idiomas.map((i) => [i, { pregunta: traduce[i](q.p), ...(q.papel && { papel: papelEn(q.papel, traduce[i]) }), opciones: letras(traduce[i]), explicacion: traduce[i](q.por) }])) }),
    };
  }), null, 1));
  return { ...leido, idiomas, salida, faltan: OTROS.filter((i) => !idiomas.includes(i)) };
}
const papelEn = ({ titulo, lineas, tabla }, tr) => ({ titulo: tr(titulo), ...(lineas && { lineas: lineas.map(tr) }), ...(tabla && { tabla: tabla.map((f) => f.map((x) => x && tr(x))) }) });
const puestosDeMapa = (capitulos) => /"mapa":"/.test(JSON.stringify(capitulos));
export const haySalida = (carpeta) => existsSync(join(carpeta, "salida", "curso.yaml"));
