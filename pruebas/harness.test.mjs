import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { load } from "js-yaml";
import { PIEZAS } from "../herramientas/esquema.mjs";
import { clave, leerCurso } from "../herramientas/lee.mjs";
import { construir, numerosDeIzquierda } from "../herramientas/construir.mjs";
import { aHtml } from "../herramientas/dossier.mjs";
import { hayIcono, parecidos } from "../herramientas/iconos.mjs";
import { sitio } from "../herramientas/mapas.mjs";
import { probar } from "../herramientas/probar.mjs";
import { publicar } from "../herramientas/publicar.mjs";
import { HARNESS } from "../herramientas/rutas.mjs";
import { escribirEspanol, leerTraduccion, revisarTraduccion } from "../herramientas/traducciones.mjs";

const base = mkdtempSync(join(tmpdir(), "harness-"));
after(() => rmSync(base, { recursive: true, force: true }));
let n = 0;
/** Una copia del muestrario para estropearla a gusto. */
function copia() {
  const c = join(base, `c${n++}`);
  cpSync(join(HARNESS, "muestrario"), c, { recursive: true, filter: (f) => !/salida|vistas/.test(f) });
  return c;
}
const cambia = (c, f, a, b) => {
  const t = readFileSync(join(c, f), "utf8");
  assert.ok(t.includes(a), `en ${f} no está «${a}»`);
  writeFileSync(join(c, f), t.replace(a, () => b));
};

test("el muestrario está bien y lleva todas las piezas", () => {
  const r = leerCurso(join(HARNESS, "muestrario"));
  assert.deepEqual(r.errores, []);
  const usadas = new Set(r.capitulos.flatMap((c) => c.paginas.flatMap((p) => p.pantallas.flatMap((s) => Object.keys(s)))));
  assert.deepEqual(Object.keys(PIEZAS).filter((p) => !usadas.has(p)), []);
});

test("los errores dicen qué pasa y dónde", () => {
  const casos = [
    ["01-antes-de-salir.yaml", "icono: billed-cap, cara", "icono: gorrita, cara", /girar\[1\]\.icono: no hay ningún icono «gorrita»/],
    ["01-antes-de-salir.yaml", "va: 2, porque: \"En la arena", "va: 5, porque: \"En la arena", /clasificar\.cosas\[2\].*(solo hay 2 zonas|entre 1 y 4)/],
    ["01-antes-de-salir.yaml", "va: llega }", "va: nada }", /«va: nada» no es ninguna escena/],
    ["01-antes-de-salir.yaml", "lat: 28.508", "lat: 40", /cae fuera del mapa de canarias/],
    ["01-antes-de-salir.yaml", "personas * (billete", "gente * (billete", /usa «gente», que no es ningún campo/],
    ["01-antes-de-salir.yaml", "personaje: carmen", "personaje: carmencita", /no hay ningún personaje «carmencita»/],
    ["02-en-la-playa.yaml", "bien: true, responde", "responde", /al menos una opción con «bien: true»/],
    ["02-en-la-playa.yaml", "Haces bien. Qué", "Haces bien — qué", /raya larga/],
    ["03-para-programar.yaml", "lenguaje: js", "lenguaje: cobol", /«cobol» no vale/],
    ["02-en-la-playa.yaml", "que: las señales de estafa", "que: Toca las señales de estafa.", /va detrás de «Busca»/],
    ["curso.yaml", "tematicas: [Salud]", "tematicas: [Playa]", /«Playa» no está en la lista/],
    ["curso.yaml", "examen: 3", "examen: 9", /hacen falta 27/],
    ["02-en-la-playa.yaml", "{ icono: ring-buoy, x: 70", "{ icono: ring-buoy, globo: Hola, x: 70", /pelicula\.tomas\[3\]\.sale\[2\].*globo/],
    ["02-en-la-playa.yaml", "[Duchas, \"8:00 a 21:00\"]", "[Duchas]", /papel/],
    ["curso.yaml", "horas: 0.5", "horas: 0.5\nmateriales: [{ archivo: materiales/no.pdf, titulo: Nada }]", /no encuentro «materiales\/no\.pdf»/],
  ];
  for (const [f, a, b, espera] of casos) {
    const c = copia();
    cambia(c, f, a, b);
    assert.match(leerCurso(c).errores.join("\n"), espera, `${a} → ${b}`);
  }
});

test("la clave de un texto no cambia nunca", () => {
  assert.equal(clave("Una fruta blanda no está mala."), clave("Una fruta blanda no está mala."));
  assert.match(clave("a"), /^[a-z0-9]{7}$/);
  const muchas = new Set(Array.from({ length: 20000 }, (_, i) => clave(`texto ${i}`)));
  assert.equal(muchas.size, 20000);
});

/** Una traducción de mentira: el mismo texto con algo delante. */
function traducir(c, idioma, f) {
  const { textos } = leerCurso(c);
  escribirEspanol(c, textos);
  writeFileSync(join(c, `${idioma}.txt`), readFileSync(join(c, "es.txt"), "utf8").split("\n").map((l) => l.replace(/\t(.+)/, (_, t) => `\t${f(t)}`)).join("\n"));
  return textos;
}

test("una traducción a medias no se publica", async () => {
  const c = copia();
  const textos = traducir(c, "fr", (t) => `FR ${t}`);
  assert.deepEqual(revisarTraduccion(textos, "fr", leerTraduccion(c, "fr")).errores, []);
  const l = readFileSync(join(c, "fr.txt"), "utf8").split("\n");
  writeFileSync(join(c, "fr.txt"), l.slice(3).join("\n"));
  await assert.rejects(construir(c), /francés: faltan 3 de/);
});

test("en árabe, los teléfonos y las cuentas se leen de izquierda a derecha", () => {
  const ve = (t) => numerosDeIzquierda(t).replaceAll("\u2066", "[").replaceAll("\u2069", "]");
  assert.equal(ve("اتصل على 900 10 50 90 مجانا"), "اتصل على [900 10 50 90] مجانا");
  assert.equal(ve("100 − 40 = 60"), "[100 − 40 = 60]");
  assert.equal(ve("و4 × 2,50 € = **10 €**."), "و[4 × 2,50 € = **10 €**].");
  assert.equal(ve("من 9:00 إلى 14:00، 20 €"), "من 9:00 إلى 14:00، 20 €");
  assert.equal(ve("العام الدراسي 2026-2027. من 0-3"), "العام الدراسي [2026-2027]. من [0-3]");
  assert.equal(ve("المقام: 1/4 + 2/4 = 3/4."), "المقام: [1/4 + 2/4 = 3/4].");
  assert.equal(ve("180 + (18 × 24) = 612 €"), "[180 + (18 × 24) = 612 €]");
  assert.equal(ve("بسرعة 80 km/h، 3 €/kg"), "بسرعة [80 km/h]، [3 €/kg]");
  assert.equal(ve("اكتب `=A1/B1` أو `print(4 / 2)`"), "اكتب `=A1/B1` أو `print(4 / 2)`");
  assert.equal(ve("مجمّد عند **−18 °C**، من −20 إلى 4 °C"), "مجمّد عند **[−18 °C]**، من [−20] إلى [4 °C]");
  assert.equal(ve("تركت المدرسة في 3.º de ESO. هل"), "تركت المدرسة في [3.º de ESO]. هل");
});

test("el curso sale en los cuatro idiomas y se puede jugar entero", { timeout: 120_000 }, async () => {
  const c = copia();
  // Un texto que se llama como una escena no cambia la escena, y en los datos de una pieza propia «mapa» puede ser cualquier cosa
  const propia = join(c, "03-para-programar.yaml");
  writeFileSync(propia, readFileSync(propia, "utf8").replace("textos: { pulsa:", "datos: { mapa: patio }\n          textos: { parada: parada, pulsa:"));
  traducir(c, "fr", (t) => `F ${t}`);
  traducir(c, "en", (t) => `E ${t}`);
  traducir(c, "ar", (t) => `م ${t}`);
  const r = await construir(c);
  assert.deepEqual(r.idiomas, ["fr", "en", "ar"]);
  const ficha = load(readFileSync(join(r.salida, "curso.yaml"), "utf8"));
  assert.equal(ficha.traducciones.fr.titulo, "F Un día de playa sin sustos");
  assert.equal(ficha.traducciones.ar.capitulos.length, 3);
  const preguntas = JSON.parse(readFileSync(join(r.salida, "preguntas.json"), "utf8"));
  assert.equal(preguntas.length, 10);
  for (const q of preguntas) assert.equal(`F ${q.opciones[q.correcta]}`, q.traducciones.fr.opciones[q.correcta]);
  const ar = readFileSync(join(r.salida, "01-antes-de-salir", "1-la-bolsa.ar.html"), "utf8");
  assert.match(ar, /<html lang="ar" dir="rtl">/);
  assert.ok(existsSync(join(r.salida, "comun", "cairo.woff2")));
  const v = await probar(c);
  assert.deepEqual(v.fallos, []);
  assert.equal(v.sinCambios, 0);
  // La segunda vez solo se abre el capítulo que ha cambiado, y los demás conservan su hoja
  const cambia = join(r.salida, readdirSync(r.salida).find((d) => d.startsWith("02-")));
  const suyas = readdirSync(cambia).filter((n) => n.endsWith(".fr.html"));
  writeFileSync(join(cambia, suyas[0]), `${readFileSync(join(cambia, suyas[0]), "utf8")}\n`);
  const otra = await probar(c);
  assert.deepEqual(otra.hojas, v.hojas);
  assert.deepEqual(otra.fallos, []);
  assert.equal(otra.paginas - otra.sinCambios, suyas.length);
});

test("en árabe, una frase que se queda en español va entera de izquierda a derecha", { timeout: 60_000 }, async () => {
  const c = copia(), { navegador, servir } = await import("../herramientas/navegador.mjs");
  for (const i of ["fr", "en"]) rmSync(join(c, `${i}.txt`), { force: true });
  traducir(c, "ar", (t) => (t.length % 2 ? t : `م ${t}`)); // la mitad, sin traducir
  const { salida } = await construir(c), casa = await servir(salida), nav = await navegador();
  try {
    const pag = await nav.newPage();
    await pag.goto(`${casa.url}/01-antes-de-salir/1-la-bolsa.ar.html`);
    const x = await pag.$$eval(".lee", (l) => l.filter((e) => /\p{L}{2}/u.test(e.textContent) && !e.querySelector("ul, br")).map((e) => [/\p{Script=Arabic}/u.test(e.textContent), !!e.querySelector("bdi[dir=ltr]")]));
    assert.ok(x.some(([ar]) => ar) && x.some(([ar]) => !ar));
    for (const [ar, izquierda] of x) assert.equal(izquierda, !ar);
  } finally { await nav.close(); casa.cerrar?.(); }
});

test("en un curso de idiomas, lo que se aprende lo lee una voz de esa lengua", { timeout: 60_000 }, async () => {
  const c = copia(), { navegador, servir } = await import("../herramientas/navegador.mjs");
  cambia(c, "curso.yaml", "acceso: abierto", "acceso: abierto\nensena: es");
  for (const i of ["fr", "en", "ar"]) traducir(c, i, (t) => (t.length % 2 ? t : `${{ fr: "F", en: "E", ar: "م" }[i]} ${t}`)); // la mitad es lo que se aprende
  const { salida } = await construir(c), casa = await servir(salida), nav = await navegador();
  try {
    const pag = await nav.newPage();
    await pag.addInitScript(() => {
      window.dicho = [];
      Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => ["es-ES", "fr-FR"].map((lang) => ({ lang, name: lang })), cancel() {}, speak: (u) => (window.dicho.push([u.lang, u.text]), setTimeout(() => u.onend(), 1)) } });
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    });
    await pag.goto(`${casa.url}/01-antes-de-salir/1-la-bolsa.fr.html`);
    await pag.locator(".mando-voz[aria-pressed]").click();
    await pag.waitForFunction(() => window.dicho.length > 1);
    await pag.waitForTimeout(200);
    const dicho = await pag.evaluate(() => window.dicho);
    assert.ok(dicho.some(([v]) => v === "es-ES") || dicho.some(([v]) => v === "fr-FR"));
    for (const [voz, t] of dicho) assert.equal(voz, t.startsWith("F ") ? "fr-FR" : "es-ES", t);
  } finally { await nav.close(); casa.cerrar?.(); }
});

test("avisa de los rótulos de un dibujo que no se leen o que en árabe se montan", { timeout: 60_000 }, async () => {
  const c = copia(), rotulo = (mas, clave) => `<text x='160' y='40' font-size='16' ${mas}>{{${clave}}}</text>`;
  const f = join(c, "03-para-programar.yaml");
  const dibujo = `<svg viewBox='0 0 320 100' width='100%'>${rotulo("text-anchor='middle'", "bien")}${rotulo("text-anchor='middle' style='font-size:8px'", "chico")}${rotulo("", "suelto")}${rotulo("style='font-size:4px' aria-hidden='true'", "adorno")}</svg>`;
  writeFileSync(f, readFileSync(f, "utf8").replace("textos: { pulsa:", "textos: { bien: Se lee, chico: Letra chica, suelto: Sin ancla, adorno: Marca, pulsa:").replace('html: "<button', `html: "${dibujo}<button`));
  for (const i of ["fr", "en", "ar"]) rmSync(join(c, `${i}.txt`)); // en español basta para saberlo
  await construir(c);
  const { fallos } = await probar(c);
  assert.equal(fallos.length, 2, fallos.join("\n"));
  assert.match(fallos[0], /no se leen estos rótulos del dibujo: «Letra chica» \(\d px\)\./);
  assert.match(fallos[1], /en árabe, estos rótulos .*: «Sin ancla»\./);
});

test("un curso en preparación se publica a medias, con sus materiales y su tarea", async () => {
  const c = copia();
  cambia(c, "curso.yaml", "examen: 3", 'examen: 30\nborrador: true\nmateriales: [{ archivo: materiales/guia.pdf, titulo: Bandera verde, capitulo: 02-en-la-playa }]\ntareas: [{ titulo: Bandera verde, correccion: tarea.yaml }]');
  mkdirSync(join(c, "materiales"));
  writeFileSync(join(c, "materiales/guia.pdf"), "%PDF-1.4");
  writeFileSync(join(c, "tarea.yaml"), "minimo: 10\n");
  assert.deepEqual(leerCurso(c).errores, []);
  await construir(c);
  const y = load(readFileSync(join(c, "salida/curso.yaml"), "utf8"));
  assert.equal(y.borrador, true);
  assert.equal(y.examen_final.preguntas, 10); // las que hay
  assert.equal(y.materiales[0].capitulo, "02-en-la-playa");
  assert.ok(existsSync(join(c, "salida/materiales/guia.pdf")) && existsSync(join(c, "salida/tarea.yaml")));
  assert.match(readFileSync(join(c, "salida/comun/curso.css"), "utf8"), /cairo\.woff2/);
  const conPapel = JSON.parse(readFileSync(join(c, "salida/preguntas.json"), "utf8")).find((q) => q.papel);
  assert.equal(conPapel.papel.tabla.length, 3);
  assert.equal(conPapel.traducciones.en.papel.tabla[1][0], "Lifeguard");
  for (const i of ["fr", "en", "ar"]) rmSync(join(c, `${i}.txt`));
  writeFileSync(join(c, "03-para-programar.yaml"), readFileSync(join(c, "03-para-programar.yaml"), "utf8").replace(/[\u0600-\u06FF]+/g, "x"));
  await construir(c);
  assert.doesNotMatch(readFileSync(join(c, "salida/comun/curso.css"), "utf8"), /cairo\.woff2/); // solo en español, la letra árabe no va
  // Sin «borrador», el examen vuelve a pedir su triple
  cambia(c, "curso.yaml", "borrador: true\n", "");
  assert.match(leerCurso(c).errores.join("\n"), /hacen falta 90/);
});

test("el examen puede llevar preguntas suyas, que no salen en los tests", async () => {
  const c = copia();
  const q = (n, mas = "") => `  - { capitulo: 02-en-la-playa, p: "¿Qué dice el papel ${n}?", si: Uno, no: [Dos, Tres], por: Lo pone arriba.${mas} }\n`;
  const pon = (muestra, ...suyas) => writeFileSync(join(c, "examen.yaml"), `muestra: ${muestra}\npreguntas:\n${suyas.join("")}`);
  for (const i of ["fr", "en", "ar"]) rmSync(join(c, `${i}.txt`));
  pon(1, q(1), q(2), q(3, ', papel: { titulo: Aviso, lineas: [Uno] }'));
  assert.deepEqual(leerCurso(c).errores, []);
  await construir(c);
  assert.equal(load(readFileSync(join(c, "salida/curso.yaml"), "utf8")).examen_final.propias, 1);
  const suyas = JSON.parse(readFileSync(join(c, "salida/preguntas.json"), "utf8")).filter((x) => x.solo_examen);
  assert.deepEqual([suyas.length, suyas[0].capitulo, suyas[2].papel.titulo], [3, "02-en-la-playa", "Aviso"]);
  pon(2, q(1), q(1), q(3).replace("02-en-la-playa", "09-otro"));
  const errores = leerCurso(c).errores.join("\n");
  for (const m of [/hacen falta 6/, /«09-otro» no es ningún capítulo/, /«¿Qué dice el papel 1\?» ya está en examen\.yaml/]) assert.match(errores, m);
});

test("se publica con sus fuentes, y una versión publicada no se pisa", async () => {
  const c = copia();
  await construir(c);
  const web = join(base, "web");
  mkdirSync(join(web, "cursos"), { recursive: true });
  const r = publicar(c, web);
  assert.equal(r.id, "muestrario");
  assert.ok(existsSync(join(web, "cursos/muestrario/_fuente/01-antes-de-salir.yaml")));
  publicar(c, web); // Lo mismo otra vez no pasa nada
  cambia(c, "curso.yaml", "horas: 0.5", "horas: 1");
  assert.throws(() => publicar(c, web), /curso\.yaml después de construir/); // Sin construir otra vez, el cambio se quedaría fuera
  await construir(c);
  assert.throws(() => publicar(c, web), /ya está en la versión 1/);
  cambia(c, "curso.yaml", "version: 1", "version: 2");
  await construir(c);
  assert.equal(publicar(c, web).version, 2);
});

test("iconos, mapas y documento", () => {
  assert.ok(hayIcono("delivery-truck") && hayIcono("bandera-es") && !hayIcono("bandera-zz"));
  assert.ok(parecidos("camion").includes("delivery-truck"));
  const teide = sitio("tenerife", 28.272, -16.642);
  assert.ok(teide.x > 30 && teide.x < 60 && teide.y > 40 && teide.y < 75, JSON.stringify(teide));
  assert.equal(sitio("tenerife", 40.4, -3.7), null);
  assert.equal(aHtml("# A\n\n- uno\n  - dos\n- **tres**\n\n| a | b |\n|---|---|\n| 1 | 2 |"), "<h1>A</h1>\n<ul><li>uno<ul><li>dos</li></ul></li><li><strong>tres</strong></li></ul>\n<table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>");
});

test("un curso puede traer sus dibujos y moverlos en una película", async () => {
  const c = copia();
  mkdirSync(join(c, "dibujos"), { recursive: true });
  const svg = (dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${dentro}</svg>`;
  writeFileSync(join(c, "dibujos/pala.svg"), svg('<circle cx="5" cy="5" r="4"/>'));
  cambia(c, "02-en-la-playa.yaml", "{ icono: ring-buoy, x: 70", "{ icono: mi-pala, mueve: lados, x: 70");
  assert.deepEqual(leerCurso(c).errores, []);
  await construir(c, { soloEspanol: true });
  const hecho = readdirSync(join(c, "salida"), { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => readFileSync(join(c, "salida", f), "utf8")).join("");
  assert.match(hecho, /mueve-lados|"mueve":"lados"/);
  cambia(c, "02-en-la-playa.yaml", "mueve: lados", "mueve: baila");
  assert.match(leerCurso(c).errores.join("\n"), /mueve/);
  writeFileSync(join(c, "dibujos/mala.svg"), svg("<script>1</script>"));
  assert.match(leerCurso(c).errores.join("\n"), /mala/);
});

test("avisa de una traducción con comentarios dentro, rota o que se ha quedado en español", async () => {
  const { revisarTraduccion } = await import("../herramientas/traducciones.mjs");
  const { clave } = await import("../herramientas/lee.mjs");
  const mira = (idioma, es, t, otras = []) => revisarTraduccion(new Map([[es, "x"]]), idioma, new Map([[clave(es), t]]), otras.map((o) => new Map([[clave(es), o]])));
  const rota = (...a) => mira(...a).errores.length > 0, olvidada = (...a) => mira(...a).avisos.some((x) => x.includes("siguen en español"));
  assert.ok(rota("en", "Listos para subir", "Ready to go up → Ready to upload"));
  assert.ok(rota("fr", "Busca las parejas.", "..."));
  assert.ok(rota("en", "Se guarda en la nevera", "Keep it in the 冰箱"));
  assert.ok(rota("fr", "Se guarda en la nevera", "Se garde au ثلاجة"));
  assert.ok(!rota("en", "Ajustes → Pantalla", "Settings → Display"));
  assert.ok(!rota("ar", "Se guarda en la nevera", "يُحفظ في الثلاجة"));
  assert.ok(olvidada("en", "«Buenas tardes, ¿cuántos son?»", "«Buenas tardes, ¿cuántos son?»", ["« Bonjour, vous êtes combien ? »", "«مساء الخير، كم عددكم؟»"]));
  // Si los otros idiomas también lo dejan en español, es un nombre o lo que se aprende
  assert.ok(!olvidada("en", "«Pregúntele a mi jefe.»", "«Pregúntele a mi jefe.»", ["« Pregúntele a mi jefe. »", "«أسأل مديري»"]));
});
test("las cifras de una traducción se comparan sin avisos falsos", async () => {
  const { revisarTraduccion } = await import("../herramientas/traducciones.mjs");
  const { clave } = await import("../herramientas/lee.mjs");
  const avisa = (idioma, es, t) => revisarTraduccion(new Map([[es, "x"]]), idioma, new Map([[clave(es), t]])).avisos.some((a) => a.includes("cifras"));
  assert.ok(!avisa("en", "En el siglo XIX", "In the 19th century"));
  assert.ok(!avisa("fr", "Abre las 24 horas", "Ouvert 24 heures sur 24"));
  assert.ok(!avisa("fr", "Le dan la baja. Con 3 días", "On le lui donne. Avec 3 jours, le médecin"));
  assert.ok(!avisa("ar", "Espera 2 horas", "انتظر ساعتين"));
  for (const [es, en] of [["A las 20:30", "At 8:30 pm"], ["A las 9:00", "At 9 am"], ["Cuesta 2,00 €", "It costs €2.00"], ["A las 12:15", "At 12:15 pm"], ["De 9:00 a 13:00", "From 9 am to 1 pm"], ["1.000 personas", "1,000 people"]]) assert.ok(!avisa("en", es, en), en);
  assert.ok(avisa("en", "A las 20:30", "At 7:30 pm"));
  assert.ok(avisa("en", "Son 2,50 €", "It’s €3.50"));
  assert.ok(avisa("en", "Tienes 15 días", "You have 10 days"));
  assert.ok(avisa("ar", "Tienes 15 días", "لديك 10 أيام"));
});

test("en los datos de una pieza propia no se traducen los nombres que usa el código", async () => {
  const { nombresDe } = await import("../herramientas/nombres.mjs");
  const n = nombresDe({ datos: { cosas: [{ clave: "pan", dice: "Pan de millo", que: "comida" }], pide: "pan", unidad: "gramos" }, textos: { comida: "Comida" }, js: `if (x.que === "agua") textos[x.que]` });
  assert.ok(n.has("pan") && n.has("comida"));
  assert.ok(!n.has("Pan de millo") && !n.has("gramos"));
});
