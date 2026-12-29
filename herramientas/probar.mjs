/**
 * Abre el curso en un navegador, como lo verá la gente: en un móvil y en un ordenador, y en
 * todos sus idiomas. Mira que nada se salga, que no falte nada y que no haya errores, y
 * deja hojas con las pantallas para revisarlas de un vistazo.
 */
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { navegador, servir } from "./navegador.mjs";
import { conHueco } from "./hueco.mjs";
import { jugar } from "./jugar.mjs";

const MOVIL = { width: 390, height: 780 };
const ORDENADOR = { width: 1180, height: 760 };

export const probar = (carpeta, opciones) => conHueco("probar", () => probarla(carpeta, opciones));
async function probarla(carpeta, { idiomas, hojas = true, jugando = true, solo } = {}) {
  const salida = join(carpeta, "salida");
  const donde = join(carpeta, "vistas");
  if (hojas) rmSync(donde, { recursive: true, force: true }), mkdirSync(donde, { recursive: true });
  const capitulos = readdirSync(salida, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d\d-/.test(d.name) && (!solo || d.name.startsWith(solo))).map((d) => d.name).sort();
  const paginas = capitulos.flatMap((c) => readdirSync(join(salida, c)).filter((f) => f.endsWith(".html")).sort().map((f) => ({ c, f, idioma: /\.(fr|en|ar)\.html$/.exec(f)?.[1] ?? "es" }))).filter((p) => !idiomas || idiomas.includes(p.idioma));
  const servidor = await servir(salida);
  const nav = await navegador();
  const fallos = [];
  const fotos = {};
  const cola = paginas.flatMap((p) => (p.idioma === "es" ? [{ ...p, ancho: "movil" }, { ...p, ancho: "ordenador" }] : [{ ...p, ancho: "movil" }]));
  async function una({ c, f, idioma, ancho }) {
    const ventana = await nav.newContext({ viewport: ancho === "movil" ? MOVIL : ORDENADOR, reducedMotion: "reduce", locale: idioma, hasTouch: ancho === "movil" });
    const pag = await ventana.newPage();
    const donde2 = `${c}/${f} (${ancho})`;
    const mal = (m) => void fallos.push(`${donde2}: ${m}`);
    pag.on("pageerror", (e) => mal(`error de JavaScript: ${e.message.split("\n")[0]}`));
    pag.on("console", (m) => m.type() === "error" && !/script-src' was not explicitly/.test(m.text()) && !/favicon/.test(m.location().url ?? "") && mal(`consola: ${m.text().slice(0, 200)}`));
    pag.on("response", (r) => r.status() >= 400 && !/favicon/.test(r.url()) && mal(`no se encuentra ${new URL(r.url()).pathname}`));
    await pag.goto(`${servidor.url}/${c}/${f}`);
    try {
      await pag.waitForFunction(() => document.documentElement.dataset.lista === "si", null, { timeout: 15_000 });
    } catch {
      mal("la página no llega a arrancar");
      return ventana.close();
    }
    const total = await pag.locator(".pantalla").count();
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
        return { pasa: [...new Set(pasa)].slice(0, 4), alto: p.scrollHeight / caja.clientHeight, titulo: p.querySelector("h1, h2")?.innerText ?? "", fuentes: p.classList.contains("fuentes") };
      }, i);
      for (const x of visto.pasa) mal(`pantalla ${i} («${visto.titulo.slice(0, 40)}»): ${x}`);
      if (visto.alto > 2.6 && !visto.fuentes) mal(`pantalla ${i} («${visto.titulo.slice(0, 40)}»): demasiado larga, hay que bajar ${visto.alto.toFixed(1)} veces. Repártela en dos`);
      if (hojas && (idioma === "es" || (idioma === "ar" && i <= 3))) (fotos[`${idioma}-${ancho}-${c}`] ??= {})[`${f}-${String(i).padStart(2, "0")}`] = await pag.screenshot({ type: "jpeg", quality: 72 });
    }
    // Se juega entera una vez, para saber que todo se puede acabar
    if (jugando && idioma === "es" && ancho === "movil") for (const m of await jugar(pag)) mal(m);
    await ventana.close();
  }
  await Promise.all(Array.from({ length: 4 }, async () => { while (cola.length) await una(cola.shift()); }));
  await nav.close();
  servidor.cerrar();
  // ── Las hojas: un capítulo por hoja, en móvil y en ordenador ──
  const hechas = [];
  for (const [nombre, l] of Object.entries(fotos)) {
    const movil = nombre.includes("-movil-");
    const [w, h, col] = movil ? [234, 468, 7] : [472, 304, 4];
    const suyas = Object.keys(l).sort().map((k) => l[k]);
    const f = join(donde, `${nombre}.jpg`);
    const comp = await Promise.all(suyas.map(async (b, i) => ({ input: await sharp(b).resize(w, h).toBuffer(), left: (i % col) * (w + 8), top: Math.floor(i / col) * (h + 8) })));
    await sharp({ create: { width: Math.min(col, suyas.length) * (w + 8), height: Math.ceil(suyas.length / col) * (h + 8), channels: 3, background: "#8a94a8" } }).composite(comp).jpeg({ quality: 78 }).toFile(f);
    hechas.push(f);
  }
  return { fallos: [...new Set(fallos)], hojas: hechas.sort(), paginas: paginas.length };
}
