/**
 * Fotos con licencia libre de Wikimedia Commons, con su autor y su licencia apuntados.
 *
 * Commons limita las peticiones por dirección, y a menudo hay varias personas o agentes
 * detrás de la misma. Por eso todas pasan por una cola (un fichero de turno), se espera lo que
 * pida el servidor y cada búsqueda se guarda: la segunda vez sale de aquí. Con `cosechar`
 * se llena esa biblioteca por adelantado, en segundo plano.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { vive } from "./hueco.mjs";
import { CACHE } from "./rutas.mjs";

/** Con CURSOS_CONTACTO (un correo o una web), Commons deja ir mucho más rápido: pide que los programas se identifiquen. */
const NAVEGADOR = `course-image-fetcher/1.0 (${process.env.CURSOS_CONTACTO ?? "offline course builder"})`;
const GUARDADAS = join(CACHE, "busquedas");
const FICHAS = join(CACHE, "fichas");
const LOTE = 200;
const LIBRES = /^(cc0|cc[- ]by(-sa)?[ -]\d|public domain|pd\b|no restrictions)/i;
const duerme = (ms) => new Promise((r) => setTimeout(r, ms));
const llano = (s) => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const nombreDe = (q) => llano(q).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

/** Con curl, que entiende el proxy y los certificados del equipo. */
const traer = (url) => new Promise((listo, mal) => execFile("curl", ["-sS", "-L", "--max-time", "30", "-A", NAVEGADOR, "-w", "\\n%{http_code} %header{retry-after}", url], { encoding: "buffer", maxBuffer: 60e6 }, (e, sale) => {
  if (e) return mal(e);
  const corte = sale.lastIndexOf(10);
  const [codigo, luego] = sale.subarray(corte + 1).toString().split(" ").map(Number);
  listo({ codigo, espera: luego || 0, cuerpo: sale.subarray(0, corte) });
}));

/** Un turno por servidor: nadie pide hasta que ha pasado `hueco` desde la petición anterior. */
async function turno(servidor, hueco) {
  mkdirSync(CACHE, { recursive: true });
  const [candado, marca] = [join(CACHE, `${servidor}.turno`), join(CACHE, `${servidor}.ultima`)];
  for (;;) {
    try {
      const f = openSync(candado, "wx");
      writeSync(f, String(process.pid));
      closeSync(f);
      break;
    } catch {
      // Quien lo tenía se ha cortado
      try {
        if (Date.now() - statSync(candado).mtimeMs > (vive(readFileSync(candado, "utf8")) ? 400_000 : 2_000)) rmSync(candado, { force: true });
      } catch { /* lo acaba de soltar */ }
      await duerme(250 + Math.random() * 500);
    }
  }
  if (!existsSync(marca)) writeFileSync(marca, "");
  const falta = statSync(marca).mtimeMs + hueco - Date.now();
  if (falta > 0) await duerme(Math.min(falta, 330_000));
  return (esperar = 0) => {
    const cuando = new Date(Date.now() + esperar);
    utimesSync(marca, cuando, cuando);
    rmSync(candado, { force: true });
  };
}

/** Pide con paciencia. `tope` es cuánto se está dispuesto a esperar, en milisegundos. */
async function pedir(url, { servidor, hueco, tope, vale = () => true }) {
  const limite = Date.now() + tope;
  let frenos = 0;
  for (let vez = 1; ; vez++) {
    const soltar = await turno(servidor, hueco);
    let espera = 0;
    try {
      const r = await traer(url);
      if (process.env.VER_COLA) console.error(new Date().toISOString().slice(14, 19), r.codigo, r.espera, r.cuerpo.subarray(0, 40).toString().replace(/\s+/g, " "));
      if (r.codigo === 200 && vale(r.cuerpo)) return r.cuerpo;
      if (![200, 429].includes(r.codigo) && r.codigo < 500) throw Object.assign(new Error(`${r.codigo} en ${url}`), { definitivo: true });
      // Si frena, se espera lo que pide y cada vez más: insistir solo lo empeora
      espera = r.codigo === 200 ? 15_000 : Math.max(r.espera * 1000, 20_000 * 2 ** Math.min(frenos++, 4));
    } catch (e) {
      if (e.definitivo) throw e;
    } finally {
      soltar(espera);
    }
    if (Date.now() > limite) throw new Error(`Commons no contesta después de ${vez} intentos. Prueba más tarde o con otra búsqueda ya guardada.`);
  }
}

const sinHtml = (s) => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** Las miniaturas, siempre desde upload.wikimedia.org, que es donde está el original. */
const enUpload = (u) => u.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/").replace(/\?.*$/, "");
const api = async (datos, tope) => JSON.parse(await pedir(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...datos })}`, { servidor: "commons", hueco: process.env.CURSOS_CONTACTO ? 1100 : 7000, tope, vale: (c) => !c.subarray(0, 12).toString().includes('"error"') }));

/**
 * Una búsqueda en Commons, guardada: solo títulos y un trozo de la descripción, de 200 en 200.
 * Así, con pocas búsquedas amplias, casi todo lo demás se encuentra sin volver a preguntar.
 */
async function preguntar(consulta, tope) {
  const donde = join(GUARDADAS, `${nombreDe(consulta)}.json`);
  if (existsSync(donde)) return JSON.parse(readFileSync(donde, "utf8"));
  const d = await api({ list: "search", srnamespace: "6", srlimit: String(LOTE), srprop: "snippet", srinfo: "", srsearch: `${consulta} filetype:bitmap` }, tope);
  const titulos = (d.query?.search ?? []).map((x) => [x.title.replace(/^File:/, ""), sinHtml(x.snippet)]);
  mkdirSync(GUARDADAS, { recursive: true });
  writeFileSync(donde, JSON.stringify({ consulta, titulos }));
  biblioteca = null;
  return { consulta, titulos };
}

let biblioteca = null;
/** Todo lo buscado hasta ahora: archivo → lo que se sabe de él, en llano. */
function todas() {
  if (biblioteca) return biblioteca;
  biblioteca = new Map();
  for (const f of existsSync(GUARDADAS) ? readdirSync(GUARDADAS) : []) {
    const { consulta, titulos = [] } = JSON.parse(readFileSync(join(GUARDADAS, f), "utf8"));
    titulos.forEach(([t, dice], i) => {
      const x = biblioteca.get(t) ?? { archivo: t, a: llano(t), c: llano(dice), b: "", puesto: i };
      x.b += ` ${llano(consulta)}`;
      x.puesto = Math.min(x.puesto, i);
      biblioteca.set(t, x);
    });
  }
  return biblioteca;
}
const RAIZ = (p) => p.replace(/(ies|es|s|ing|ed)$/, "");
function mirar(consulta) {
  const palabras = llano(consulta).split(/[^a-z0-9]+/).filter((p) => p.length > 2).map(RAIZ);
  return [...todas().values()].map((x) => {
    const tiene = palabras.filter((p) => x.a.includes(p) || x.b.includes(p) || x.c.includes(p));
    if (!tiene.length || tiene.length < Math.ceil(palabras.length * 0.67)) return [0, x];
    return [tiene.reduce((s, p) => s + (x.a.includes(p) ? 4 : 0) + (x.b.includes(p) ? 2 : 0) + (x.c.includes(p) ? 2 : 0), 0) * (tiene.length / palabras.length) - x.puesto / 250, x, tiene.length === palabras.length];
  }).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0]);
}

/** Autor, licencia, tamaño y miniatura, de 50 en 50 y también guardado. Solo pasan las que se pueden usar. */
export async function detalles(archivos, tope) {
  mkdirSync(FICHAS, { recursive: true });
  const ficha = (a) => join(FICHAS, `${nombreDe(a).slice(0, 70)}-${createHash("md5").update(a).digest("hex").slice(0, 8)}.json`);
  const faltan = archivos.filter((a) => !existsSync(ficha(a)));
  for (let i = 0; i < faltan.length; i += 50) {
    const tanda = faltan.slice(i, i + 50);
    const d = await api({ titles: tanda.map((a) => `File:${a}`).join("|"), prop: "imageinfo", iiprop: "url|extmetadata|size|mime", iiurlwidth: "960", iiextmetadatafilter: "LicenseShortName|Artist|ImageDescription|Restrictions", iiextmetadatalanguage: "en" }, tope);
    for (const x of d.query?.pages ?? []) {
      const j = x.imageinfo?.[0];
      const m = j?.extmetadata ?? {};
      const sirve = j?.thumburl && j.width >= 900 && /jpeg|png|webp/.test(j.mime) && LIBRES.test(m.LicenseShortName?.value ?? "");
      const a = x.title.replace(/^File:/, "");
      writeFileSync(ficha(a), JSON.stringify(!sirve ? null : {
        archivo: a, pagina: j.descriptionurl, ancho: j.width, alto: j.height, mini: enUpload(j.thumburl),
        autor: sinHtml(m.Artist?.value).slice(0, 90) || "Wikimedia Commons", licencia: m.LicenseShortName.value, dice: sinHtml(m.ImageDescription?.value).slice(0, 240),
      }));
    }
  }
  return archivos.map((a) => (existsSync(ficha(a)) ? JSON.parse(readFileSync(ficha(a), "utf8")) : null)).filter(Boolean);
}
/** Los archivos que mejor casan: primero en lo guardado; si hay poco, se pregunta a Commons. */
async function titulosPara(consulta, { cuantos, minutos, soloGuardadas }) {
  let hay = mirar(consulta);
  if (!soloGuardadas && !existsSync(join(GUARDADAS, `${nombreDe(consulta)}.json`)) && hay.filter((x) => x[2]).length < 12) {
    await preguntar(consulta, minutos * 60_000);
    hay = mirar(consulta);
  }
  return hay.slice(0, cuantos).map(([, x]) => x.archivo);
}
export async function buscarFotos(consulta, { tope = 8, minutos = 5, soloGuardadas = false } = {}) {
  return (await detalles(await titulosPara(consulta, { cuantos: tope * 3, minutos, soloGuardadas }), minutos * 60_000)).slice(0, tope);
}
/** Llena la biblioteca: una búsqueda por línea. Se puede cortar y volver a lanzar. */
export async function cosechar(consultas, alHacer = () => undefined) {
  for (const [i, q] of consultas.entries()) {
    try {
      const antes = existsSync(join(GUARDADAS, `${nombreDe(q)}.json`));
      const { titulos } = await preguntar(q, 15 * 60_000);
      if (!antes) alHacer(`${i + 1}/${consultas.length} ${q}: ${titulos.length}`);
    } catch (e) {
      alHacer(`${i + 1}/${consultas.length} ${q}: ${e.message}`);
    }
  }
}

const bajar = (url) => pedir(url, { servidor: "upload", hueco: process.env.CURSOS_CONTACTO ? 700 : 9000, tope: 3 * 60_000 });
/** Una hoja con las candidatas numeradas, para elegir mirando. */
export async function hoja(fotos, destino) {
  const [w, h, col] = [300, 200, 4];
  const trozos = (await Promise.all(fotos.map(async (f, i) => {
    const mini = join(CACHE, "minis", `${nombreDe(f.archivo)}.jpg`);
    mkdirSync(join(CACHE, "minis"), { recursive: true });
    if (!existsSync(mini)) writeFileSync(mini, await sharp(await bajar(f.mini.replace(/\/960px-/, "/500px-"))).resize(w, h, { fit: "contain", background: "#fff" }).jpeg({ quality: 70 }).toBuffer());
    const n = Buffer.from(`<svg width="44" height="34"><rect width="44" height="34" fill="#c8141e"/><text x="22" y="25" font-size="24" font-family="sans-serif" font-weight="bold" fill="#fff" text-anchor="middle">${i + 1}</text></svg>`);
    return [{ input: mini, left: (i % col) * (w + 6), top: Math.floor(i / col) * (h + 6) }, { input: n, left: (i % col) * (w + 6), top: Math.floor(i / col) * (h + 6) }];
  }).map((x) => x.catch(() => [])))); // Una que no se deja bajar no estropea la hoja
  await sharp({ create: { width: col * (w + 6), height: Math.ceil(fotos.length / col) * (h + 6), channels: 3, background: "#fff" } }).composite(trozos.flat()).jpeg({ quality: 75 }).toFile(destino);
}
/** Baja una foto a fotos/ del curso y apunta de quién es. `recorte`: arriba, centro o abajo. */
export async function coger(foto, carpeta, nombre) {
  mkdirSync(carpeta, { recursive: true });
  const grande = await bajar(foto.ancho > 1400 ? foto.mini.replace(/\/960px-/, "/1280px-") : foto.mini);
  await sharp(grande).rotate().resize({ width: 1100, height: 1100, fit: "inside", withoutEnlargement: true }).webp({ quality: 58, effort: 6 }).toFile(join(carpeta, `${nombre}.webp`));
  apuntar(carpeta, nombre, { texto: `${foto.autor}. ${foto.licencia}, Wikimedia Commons`, url: foto.pagina, dice: foto.dice });
}
export function apuntar(carpeta, nombre, credito) {
  const lista = join(carpeta, "creditos.json");
  const c = existsSync(lista) ? JSON.parse(readFileSync(lista, "utf8")) : {};
  c[nombre] = credito;
  writeFileSync(lista, `${JSON.stringify(c, null, 1)}\n`);
}
