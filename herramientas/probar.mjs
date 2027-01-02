/**
 * Abre el curso en un navegador, como lo verá la gente: en un móvil y en un ordenador, y en
 * todos sus idiomas. Mira que nada se salga, que no falte nada y que no haya errores, y
 * deja hojas con las pantallas para revisarlas de un vistazo.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { navegador, servir } from "./navegador.mjs";
import { conHueco } from "./hueco.mjs";
import { jugar } from "./jugar.mjs";

const MOVIL = { width: 390, height: 780 };
const ORDENADOR = { width: 1180, height: 760 };
const MINIATURA = { movil: [234, 468], ordenador: [472, 304] };

const grupo = ({ c, idioma, ancho }) => `${idioma}-${ancho}-${c}`;
/** Súbelo cuando la prueba mire algo nuevo: así se repite en los cursos que ya habían salido bien. */
const VERSION = "6";
/** Los rótulos de los dibujos de una pieza propia: que se lean en un móvil y que en árabe no se escriban hacia el otro lado. */
const rotulos = (n) => {
  const chicos = [], alReves = [], html = document.documentElement, antes = html.dir;
  for (const e of document.querySelectorAll(".pantalla")[n].querySelectorAll('.propio svg text:not([aria-hidden="true"])')) {
    const dice = e.textContent.trim().slice(0, 30);
    if (!/[\p{L}\d]/u.test(dice)) continue;
    // El tamaño con que se ve, no el que pone: el dibujo se encoge o se agranda con su caja
    const m = e.getScreenCTM(), t = m ? parseFloat(getComputedStyle(e).fontSize) * Math.hypot(m.a, m.b) : 0;
    if (t > 0 && t < 10.9) chicos.push(`«${dice}» (${t.toFixed(0)} px)`);
    html.dir = "rtl"; // como estará en árabe
    const s = getComputedStyle(e);
    if (s.direction === "rtl" && s.textAnchor !== "middle") alReves.push(`«${dice}»`);
    html.dir = antes;
  }
  const lista = (l) => [...new Set(l)].slice(0, 6).join(", ");
  return [
    chicos.length && `no se leen estos rótulos del dibujo: ${lista(chicos)}. Que se vean a 13 px o más: letra mayor, palabra más corta o el rótulo fuera del dibujo. Si es un adorno que no hace falta leer, ponle aria-hidden="true" a su <text>`,
    alReves.length && `en árabe, estos rótulos del dibujo se escribirán hacia el otro lado y se montarán en lo que tengan delante: ${lista(alReves)}. Pon text-anchor="middle" en su <text> y la x en el centro de su hueco`,
  ].filter(Boolean);
};
/** Un resumen de las páginas de un capítulo y de todo lo que usan: si cambia una letra o un dibujo, cambia. */
function huella(salida, paginas) {
  const h = createHash("sha1").update(VERSION);
  const usa = new Set(["curso.css", "curso.js", "textos.js"]);
  for (const { c, f } of paginas) {
    const html = readFileSync(join(salida, c, f), "utf8");
    h.update(f).update(html);
    for (const [, u] of html.matchAll(/\.\.\/comun\/([\w./-]+)/g)) usa.add(u);
  }
  for (const u of [...usa].sort()) if (statSync(join(salida, "comun", u), { throwIfNoEntry: false })?.isFile()) h.update(u).update(readFileSync(join(salida, "comun", u)));
  return h.digest("hex");
}

export const probar = (carpeta, opciones) => conHueco("probar", () => probarla(carpeta, opciones));
async function probarla(carpeta, { idiomas, hojas = true, jugando = true, solo, entero = !hojas } = {}) {
  const salida = join(carpeta, "salida");
  const donde = join(carpeta, "vistas");
  const capitulos = readdirSync(salida, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d\d-/.test(d.name)).map((d) => d.name).sort();
  const paginas = capitulos.flatMap((c) => readdirSync(join(salida, c)).filter((f) => f.endsWith(".html")).sort().map((f) => ({ c, f, idioma: /\.(fr|en|ar)\.html$/.exec(f)?.[1] ?? "es" })));
  const servidor = await servir(salida);
  const nav = await navegador();
  const fallos = [];
  const fotos = {};
  const todas = paginas.flatMap((p) => (p.idioma === "es" ? [{ ...p, ancho: "movil" }, { ...p, ancho: "ordenador" }] : [{ ...p, ancho: "movil" }]));
  // Lo que ya salió bien con estos mismos ficheros, hasta el último dibujo, no se vuelve a abrir
  const memoria = join(donde, "_probado.json");
  const antes = existsSync(memoria) && !entero ? JSON.parse(readFileSync(memoria, "utf8")) : {};
  const ahora = {};
  for (const g of new Set(todas.map(grupo))) ahora[g] = huella(salida, todas.filter((p) => grupo(p) === g));
  const igual = (g) => antes[g] === ahora[g] && (/^(fr|en)-/.test(g) || existsSync(join(donde, `${g}.jpg`)));
  if (hojas) {
    mkdirSync(donde, { recursive: true });
    for (const f of readdirSync(donde)) if (f.endsWith(".jpg") && !igual(f.slice(0, -4))) rmSync(join(donde, f), { force: true });
  }
  const pedidas = todas.filter((p) => (!solo || p.c.startsWith(solo)) && (!idiomas || idiomas.includes(p.idioma)));
  const cola = pedidas.filter((p) => !igual(grupo(p))).sort((a, b) => `${a.idioma}-${a.ancho}`.localeCompare(`${b.idioma}-${b.ancho}`));
  const abiertas = new Set(cola.map(grupo));
  const conFallos = new Set();
  /** Una pestaña para todas las páginas del mismo idioma y ancho: abrir una para cada página gasta un cuarto más. */
  async function abrir({ idioma, ancho }) {
    const ventana = await nav.newContext({ viewport: ancho === "movil" ? MOVIL : ORDENADOR, reducedMotion: "reduce", locale: idioma, hasTouch: ancho === "movil" });
    const pag = await ventana.newPage();
    const t = { de: `${idioma}-${ancho}`, ventana, pag, cdp: await ventana.newCDPSession(pag), mal: () => {} };
    pag.on("pageerror", (e) => t.mal(`error de JavaScript: ${e.message.split("\n")[0]}`));
    pag.on("console", (m) => m.type() === "error" && !/script-src' was not explicitly/.test(m.text()) && !/favicon/.test(m.location().url ?? "") && t.mal(`consola: ${m.text().slice(0, 200)}`));
    pag.on("response", (r) => r.status() >= 400 && !/favicon/.test(r.url()) && t.mal(`no se encuentra ${new URL(r.url()).pathname}`));
    return t;
  }
  async function una({ c, f, idioma, ancho }, pestaña) {
    const { pag, cdp } = pestaña;
    const donde2 = `${c}/${f} (${ancho})`;
    const mal = (m) => (conFallos.add(grupo({ c, idioma, ancho })), void fallos.push(`${donde2}: ${m}`));
    pestaña.mal = mal;
    await pag.goto(`${servidor.url}/${c}/${f}`);
    try {
      await pag.waitForFunction(() => document.documentElement.dataset.lista === "si", null, { timeout: 15_000 });
    } catch {
      return mal("la página no llega a arrancar");
    }
    const total = await pag.locator(".pantalla").count();
    // La captura sale ya al tamaño de la hoja: reducirla después costaba más que todo lo demás
    const [w, h] = MINIATURA[ancho], { width, height } = ancho === "movil" ? MOVIL : ORDENADOR;
    const reducida = async () => Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 82, clip: { x: 0, y: 0, width, height, scale: w / width } })).data, "base64");
    for (let i = 1; i <= total; i++) {
      const visto = await pag.evaluate(async (n) => {
        location.hash = `#p${n}`;
        window.irA(n - 1);
        const p = document.querySelectorAll(".pantalla")[n - 1];
        await Promise.all([...p.querySelectorAll("img")].map((x) => (x.complete ? 0 : new Promise((r) => { x.onload = x.onerror = r; setTimeout(r, 3000); }))));
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
        const caja = document.querySelector(".pantallas");
        const pasa = [];
        if (caja.scrollWidth > caja.clientWidth + 1) pasa.push("se sale por un lado");
        const [izq, der] = [caja.getBoundingClientRect().left - 1, caja.getBoundingClientRect().right + 1];
        const fuera = [...p.querySelectorAll("*")].find((e) => { if (e.closest("svg, .solo-lector, .via, .tabla, .tabla-sql, .editor, .conversacion, .carril, .escena, .con-foto") || !e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.width && (r.left < izq || r.right > der); });
        if (fuera) pasa.push(`se sale «${(fuera.innerText || fuera.className || fuera.tagName).slice(0, 40)}»`);
        for (const x of p.querySelectorAll("img")) if (!x.naturalWidth) pasa.push(`no se ve la imagen ${x.getAttribute("src")}`);
        // Texto cortado dentro de su caja
        for (const e of p.querySelectorAll("button, figcaption, .cosa, .bocadillo, td, th, .dicho, .significa, .telefonos span, .monton figure")) if (e.offsetParent && !e.closest(".via, .girar, .naipe") && (e.scrollWidth > e.clientWidth + 2) && getComputedStyle(e).overflow !== "auto") pasa.push(`texto cortado: «${e.innerText.slice(0, 40)}»`);
        // Texto que casi no se distingue del fondo. Las piezas propias no cuentan: algunas enseñan un cartel mal hecho a propósito
        const nums = (c) => (c.match(/[\d.]+/g) ?? []).map(Number);
        const luz = (c) => { const [r, g, b] = c.map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        for (const e of p.querySelectorAll("*")) {
          if (e.closest("svg, .propio, .solo-lector, .con-foto, [disabled]") || !e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
          let f = null;
          for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x), c = nums(s.backgroundColor); if (s.backgroundImage !== "none") break; if (c.length === 3 || c[3] > 0.9) { f = c; break; } }
          if (!f) continue;
          const [a, b] = [luz(nums(getComputedStyle(e).color).slice(0, 3)), luz(f.slice(0, 3))].sort((x, y) => y - x);
          if ((a + 0.05) / (b + 0.05) < 2) pasa.push(`casi no se lee sobre su fondo: «${e.textContent.trim().slice(0, 40)}»`);
        }
        return { pasa: [...new Set(pasa)].slice(0, 4), alto: p.scrollHeight / caja.clientHeight, titulo: p.querySelector("h1, h2")?.innerText ?? "", fuentes: p.classList.contains("fuentes") };
      }, i);
      for (const x of visto.pasa) mal(`pantalla ${i} («${visto.titulo.slice(0, 40)}»): ${x}`);
      if (visto.alto > 2.6 && !visto.fuentes) mal(`pantalla ${i} («${visto.titulo.slice(0, 40)}»): demasiado larga, hay que bajar ${visto.alto.toFixed(1)} veces. Repártela en dos`);
      if (hojas && (idioma === "es" || (idioma === "ar" && i <= 3))) (fotos[`${idioma}-${ancho}-${c}`] ??= {})[`${f}-${String(i).padStart(2, "0")}`] = await reducida();
    }
    // Se juega entera una vez, para saber que todo se puede acabar
    // En los otros idiomas, solo las piezas hechas para este curso: son las que se pueden romper al traducir
    if (jugando && ancho === "movil") {
      for (const m of await jugar(pag, idioma === "es" ? null : "propio")) mal(m);
      // Las piezas hechas para este curso se ven también ya jugadas, detrás de la que está sin tocar.
      // Se pide por CDP y no con evaluate: los ejercicios de Python cambian el eval de la página
      const pide = async (expression) => (await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
      const propias = hojas || idioma !== "es" ? await pide(`[...document.querySelectorAll(".pantalla")].flatMap((p, i) => (p.querySelector(".propio") ? [i + 1] : []))`) : [];
      for (const i of propias) {
        await pide(`window.irA(${i - 1}); new Promise((r) => setTimeout(r, 80)).then(() => 1)`);
        // Pulsa los botones por código, así que hay que mirar que también se vean, y que no salga un hueco sin rellenar
        const raro = await pide(`(() => { const c = document.querySelectorAll(".pantalla")[${i - 1}].querySelector(".propio"); const r = c.getBoundingClientRect(); if (r.height < 30 || r.width < 30) return "la pieza propia no ocupa sitio: no se ve"; const b = [...c.querySelectorAll("button, svg, canvas")].find((x) => { const s = getComputedStyle(x); if (x.closest("svg, button") !== x && x.parentElement.closest("svg, button")) return false; if (x.hidden || x.closest("[hidden]") || s.display === "none" || !x.isConnected || !c.checkVisibility() || (x.checkVisibility && !x.checkVisibility())) return false; const q = x.getBoundingClientRect(); return q.width < 2 || q.height < 2; }); if (b) return "en la pieza propia hay un " + b.tagName.toLowerCase() + " sin tamaño: no se ve"; const t = /\\b(undefined|NaN)\\b|\\[object Object\\]/.exec(c.innerText); return t ? "la pieza propia enseña «" + t[0] + "»" : ""; })()`);
        if (raro) mal(`pantalla ${i}: ${raro}`);
        if (idioma === "es") for (const x of await pide(`(${rotulos})(${i - 1})`)) mal(`pantalla ${i}: ${x}`);
        if (idioma === "es") fotos[`${idioma}-${ancho}-${c}`][`${f}-${String(i).padStart(2, "0")}-jugada`] = await reducida();
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: 4 }, async () => {
      let t;
      while (cola.length) {
        const p = cola.shift();
        if (t?.de !== `${p.idioma}-${p.ancho}`) await t?.ventana.close(), (t = await abrir(p));
        await una(p, t);
      }
    }));
  } finally {
    // Aunque algo falle: con el navegador abierto, la orden no acabaría nunca
    await nav.close();
    servidor.cerrar();
  }
  // ── Las hojas: un capítulo por hoja, en móvil y en ordenador ──
  for (const [nombre, l] of Object.entries(fotos)) {
    const movil = /^[a-z]+-movil-/.test(nombre);
    const [w, h] = MINIATURA[movil ? "movil" : "ordenador"], col = movil ? 7 : 4;
    const suyas = Object.keys(l).sort().map((k) => l[k]);
    const f = join(donde, `${nombre}.jpg`);
    const comp = suyas.map((b, i) => ({ input: b, left: (i % col) * (w + 8), top: Math.floor(i / col) * (h + 8) }));
    await sharp({ create: { width: Math.min(col, suyas.length) * (w + 8), height: Math.ceil(suyas.length / col) * (h + 8), channels: 3, background: "#8a94a8" } }).composite(comp).jpeg({ quality: 78 }).toFile(f);
  }
  if (hojas) {
    const bien = Object.fromEntries(Object.entries(ahora).filter(([g]) => (abiertas.has(g) ? !conFallos.has(g) : igual(g))));
    writeFileSync(memoria, JSON.stringify(bien, null, 1));
  }
  const cuantas = (l) => new Set(l.map((p) => `${p.c}/${p.f}`)).size;
  const mias = new Set(pedidas.map(grupo));
  const vistas = hojas ? readdirSync(donde).filter((f) => f.endsWith(".jpg") && mias.has(f.slice(0, -4))).sort().map((f) => join(donde, f)) : [];
  return { fallos: [...new Set(fallos)], hojas: vistas, paginas: cuantas(pedidas), sinCambios: cuantas(pedidas) - cuantas(pedidas.filter((p) => abiertas.has(grupo(p)))) };
}
