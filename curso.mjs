#!/usr/bin/env node
/** Las órdenes del harness. Sin nada, las lista. */
import { rmSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const AYUDA = `node curso.mjs <orden> <carpeta del curso> [opciones]

  nuevo <carpeta> --id <id> --titulo "…"   empieza un curso con la plantilla
  leer <dirección> [palabras]              una página o un PDF en texto; con palabras, solo esos trozos
  leer <dirección> --parte 2               lo que sigue, si es muy largo
  leer <dirección> --enlaces [palabras]    adónde lleva esa página
  dossier <carpeta>                        revisa dossier.md y hace el PDF
  iconos <palabras…>                       busca dibujos (en español o inglés)
  personajes                               la gente que puede salir en un curso
  fototeca [palabras]                      las fotos que ya hay, para cualquier curso
  fotos <carpeta> "<búsqueda en inglés>"   busca otras en Commons: fotos/_candidatas.jpg
  fotos <carpeta> --coger 3 --nombre playa guarda la número 3 de la última búsqueda
  fotos --cosechar <lista.txt>             llena la biblioteca de fotos, una búsqueda por línea
  revisar <carpeta>                        errores y avisos de lo que está escrito
  textos <carpeta>                         escribe es.txt, lo que hay que traducir
  textos <carpeta> --idioma fr             revisa fr.txt; lo que falta queda en fr.falta.txt
  construir <carpeta>                      hace salida/, lo que se publica
  probar <carpeta> [--capitulo 01]         lo abre en un navegador y deja vistas/*.jpg; con --entero, también lo que no ha cambiado
  todo <carpeta>                           revisar, construir y probar
  zip <carpeta>                            el zip para subirlo a mano en Administración
  publicar <carpeta> [--en <plataforma>]   lo deja en cursos/<id> del repositorio de la plataforma
`;
const { values: op, positionals: [orden, ...resto] } = parseArgs({ allowPositionals: true, options: { id: { type: "string" }, parte: { type: "string" }, titulo: { type: "string" }, idioma: { type: "string" }, coger: { type: "string" }, nombre: { type: "string" }, cosechar: { type: "string" }, capitulo: { type: "string" }, en: { type: "string" }, es: { type: "boolean" }, enlaces: { type: "boolean" }, forzar: { type: "boolean" }, entero: { type: "boolean" } } });
const di = (...x) => console.log(...x);
const lista = (titulo, l, signo) => l.length && di(`${titulo} (${l.length}):\n${l.map((x) => `  ${signo} ${x}`).join("\n")}`);
const carpeta = resolve(resto[0] ?? ".");
const falla = (m) => { di(m); process.exitCode = 1; };

const ordenes = {
  async nuevo() {
    const { HARNESS } = await import("./herramientas/rutas.mjs");
    if (existsSync(join(carpeta, "curso.yaml"))) return falla(`Ya hay un curso en ${carpeta}`);
    mkdirSync(join(carpeta, "fotos"), { recursive: true });
    const id = op.id ?? basename(carpeta);
    for (const f of ["curso.yaml", "01-capitulo.yaml", "dossier.md"]) if (!existsSync(join(carpeta, f))) writeFileSync(join(carpeta, f), readFileSync(join(HARNESS, "plantillas", f), "utf8").replaceAll("{{id}}", id).replaceAll("{{titulo}}", op.titulo ?? id));
    di(`Listo: ${carpeta}. Empieza por dossier.md`);
  },
  async leer() {
    const { leer, trozos } = await import("./herramientas/leer.mjs");
    const [url, ...palabras] = resto;
    let p;
    try { p = await leer(url); } catch (e) { return falla(`✗ ${e.message}`); }
    const llano = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    di(`# ${p.titulo}\n${p.url} · leída el ${p.leida} · ${p.texto.length} letras\n`);
    if (op.enlaces) return di(p.enlaces.filter((e) => !palabras.length || palabras.some((x) => llano(`${e.dice} ${e.url}`).includes(llano(x)))).slice(0, 150).map((e) => `- ${e.dice.slice(0, 90)}: ${e.url}`).join("\n"));
    const t = palabras.length ? trozos(p.texto, palabras) : p.texto;
    const TROZO = 24_000, n = Math.max(1, Number(op.parte ?? 1)), de = Math.ceil(t.length / TROZO);
    di(t.length > TROZO ? `${t.slice((n - 1) * TROZO, n * TROZO)}\n\n[parte ${n} de ${de}. ${n < de ? `La siguiente: --parte ${n + 1}. ` : ""}Con palabras salen solo los trozos que buscas]` : t || "No salen esas palabras.");
  },
  async dossier() {
    const { hacerPdf, revisarDossier } = await import("./herramientas/dossier.mjs");
    const r = revisarDossier(carpeta);
    if (r.errores.length) return falla(r.errores.map((e) => `✗ ${e}`).join("\n"));
    lista("Avisos", r.avisos, "·");
    di(`${await hacerPdf(carpeta)}: ${r.palabras} palabras y ${r.enlaces} direcciones`);
  },
  async iconos() {
    const { buscarIconos } = await import("./herramientas/iconos.mjs");
    for (const p of resto) di(`${p}: ${buscarIconos([p]).join(" ") || "nada"}`);
  },
  async personajes() {
    const { PERSONAJES } = await import("./herramientas/personajes.mjs");
    const { ANIMOS } = await import("./herramientas/esquema.mjs");
    for (const [k, [n, que]] of Object.entries(PERSONAJES)) di(`${k}: ${n}, ${que}`);
    di(`Ánimos: ${ANIMOS.join(", ")}`);
  },
  async fototeca() {
    const { FOTOS_FUNDACION, FOTOTECA } = await import("./herramientas/rutas.mjs");
    const llano = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const suyas = existsSync(join(FOTOS_FUNDACION, "LEEME.md")) ? [...readFileSync(join(FOTOS_FUNDACION, "LEEME.md"), "utf8").matchAll(/^\| \[([\w-]+)\.webp\][^|]*\| ([^|]+) \|/gm)].map((m) => [`fundacion/${m[1]}`, m[2]]) : [];
    const todas = [...Object.entries(JSON.parse(readFileSync(join(FOTOTECA, "creditos.json"), "utf8"))).map(([n, c]) => [`fototeca/${n}`, c.dice]), ...suyas];
    const salen = resto.length ? todas.filter(([n, d]) => resto.some((p) => llano(`${n} ${d}`).includes(llano(p).replace(/(es|s)$/, "")))) : todas;
    di(salen.map(([n, d]) => `${n} | ${d}`).join("\n") || "Ninguna. Prueba con otra palabra o usa un dibujo");
  },
  async fotos() {
    const f = await import("./herramientas/fotos.mjs");
    if (op.cosechar) return f.cosechar(readFileSync(op.cosechar, "utf8").split("\n").map((x) => x.trim()).filter(Boolean), di);
    const donde = join(carpeta, "fotos");
    const memo = join(donde, "_busqueda.json");
    mkdirSync(donde, { recursive: true });
    if (op.coger) {
      if (!/^[a-z0-9-]+$/.test(op.nombre ?? "")) return falla("Ponle un --nombre en minúsculas, con números y guiones");
      const x = JSON.parse(readFileSync(memo, "utf8"))[Number(op.coger) - 1];
      if (!x) return falla("Ese número no está en la última búsqueda");
      await f.coger(x, donde, op.nombre);
      return di(`fotos/${op.nombre}.webp · ${x.dice || x.archivo} · ${x.autor}, ${x.licencia}`);
    }
    const hay = await f.buscarFotos(resto.slice(1).join(" "), { tope: 8 });
    if (!hay.length) return falla("No sale nada. Prueba con otras palabras, en inglés y más generales");
    writeFileSync(memo, JSON.stringify(hay));
    hay.forEach((x, i) => di(`${i + 1}. ${x.archivo} (${x.ancho}×${x.alto}): ${x.dice.slice(0, 120)}`));
    await f.hoja(hay, join(donde, "_candidatas.jpg"));
    di(`Míralas en ${join(donde, "_candidatas.jpg")}`);
  },
  async revisar() {
    const { leerCurso } = await import("./herramientas/lee.mjs");
    const r = leerCurso(carpeta);
    lista("Errores", r.errores, "✗");
    lista("Avisos", r.avisos, "·");
    if (r.errores.length) return falla("");
    di(`Bien: ${r.capitulos.length} capítulos, ${r.capitulos.reduce((s, c) => s + c.paginas.reduce((a, p) => a + p.pantallas.length, 0), 0)} pantallas, ${r.capitulos.reduce((s, c) => s + c.preguntas.length, r.propias?.preguntas.length ?? 0)} preguntas y ${r.textos.size} textos`);
  },
  async textos() {
    const { leerCurso } = await import("./herramientas/lee.mjs");
    const t = await import("./herramientas/traducciones.mjs");
    const r = leerCurso(carpeta);
    if (r.errores.length) return falla(r.errores.join("\n"));
    if (!op.idioma) return t.escribirEspanol(carpeta, r.textos), di(`${join(carpeta, "es.txt")}: ${r.textos.size} textos`);
    const hechas = t.leerTraduccion(carpeta, op.idioma);
    const x = t.revisarTraduccion(r.textos, op.idioma, hechas, t.idiomasDe(carpeta).filter((i) => i !== op.idioma).map((i) => t.leerTraduccion(carpeta, i)));
    lista("Errores", x.errores, "✗");
    lista("Avisos", x.avisos, "·");
    const falta = t.porTraducir(r.textos, hechas);
    rmSync(join(carpeta, `${op.idioma}.falta.txt`), { force: true });
    if (falta.length) writeFileSync(join(carpeta, `${op.idioma}.falta.txt`), `${falta.join("\n")}\n`), di(`Lo que falta está en ${op.idioma}.falta.txt: tradúcelo y añádelo a ${op.idioma}.txt`);
    if (x.errores.length) return falla("");
    di(`Bien: ${hechas.size} textos en ${t.NOMBRES[op.idioma]}`);
  },
  async construir() {
    const { construir } = await import("./herramientas/construir.mjs");
    const r = await construir(carpeta, { soloEspanol: op.es });
    lista("Avisos", r.avisos, "·");
    di(`Hecho: ${r.salida} en es${r.idiomas.map((i) => `, ${i}`).join("")}`);
  },
  async probar() {
    const { probar } = await import("./herramientas/probar.mjs");
    const r = await probar(carpeta, { solo: op.capitulo, idiomas: op.es ? ["es"] : undefined, entero: op.entero });
    lista("Fallos", r.fallos, "✗");
    di(`${r.paginas} páginas probadas${r.sinCambios ? ` (${r.sinCambios} no han cambiado desde la última prueba, que salió bien; con --entero se repiten todas)` : ""}. Míralo en:\n${r.hojas.map((h) => `  ${h}`).join("\n")}`);
    if (r.fallos.length) process.exitCode = 1;
  },
  async todo() {
    await ordenes.revisar();
    if (process.exitCode) return;
    await ordenes.construir();
    await ordenes.probar();
  },
  async zip() {
    const { hacerZip } = await import("./herramientas/publicar.mjs");
    const r = await hacerZip(carpeta);
    di(`${r.fichero} (${(r.bytes / 1e6).toFixed(1)} MB)`);
  },
  async publicar() {
    const { publicar } = await import("./herramientas/publicar.mjs");
    const r = publicar(carpeta, op.en && resolve(op.en), { forzar: op.forzar });
    di(`${r.id} v${r.version}: ${r.ficheros} ficheros en ${r.destino}`);
  },
};
if (!ordenes[orden]) di(AYUDA);
else await ordenes[orden]().catch((e) => falla(e.errores ? e.message : e.code || !e.message ? e.stack : `✗ ${e.message}`));
