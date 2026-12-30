/**
 * Las traducciones van en un fichero por idioma, con una línea por texto: su clave, un
 * tabulador y la traducción. La clave sale del texto en español, así que al cambiar una
 * frase solo hay que volver a traducir esa.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { OTROS, clave } from "./lee.mjs";

export const NOMBRES = { es: "español", fr: "francés", en: "inglés", ar: "árabe" };
const guarda = (t) => t.replace(/\n/g, "⏎");
const saca = (t) => t.replace(/ *⏎ */g, "\n").replace(/^[ \t]+|[ \t]+$/g, "").normalize("NFC");

export function leerTraduccion(carpeta, idioma) {
  const f = join(carpeta, `${idioma}.txt`);
  const m = new Map();
  if (!existsSync(f)) return m;
  for (const linea of readFileSync(f, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const x = /^([a-z0-9]{7})[\t ]+(.+)$/.exec(linea);
    if (x) m.set(x[1], saca(x[2]));
  }
  return m;
}
/** Todo lo que hay que traducir, o solo lo que falta en un idioma. */
export function porTraducir(textos, hechas = new Map()) {
  return [...textos.keys()].filter((t) => !hechas.has(clave(t))).map((t) => `${clave(t)}\t${guarda(t)}`);
}
export function escribirEspanol(carpeta, textos) {
  writeFileSync(join(carpeta, "es.txt"), `${porTraducir(textos).join("\n")}\n`);
}

const cuenta = (t, r) => (t.match(r) ?? []).length;
// «9 h», «9:00» y «9h00» son la misma hora
const ROMANOS = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const romano = (r) => [...r].reduce((s, c, i, l) => s + (ROMANOS[c] < (ROMANOS[l[i + 1]] ?? 0) ? -ROMANOS[c] : ROMANOS[c]), 0);
// «siglo XX», «XXe siècle» y «20th»; «años 50» y «1950s»; «24 horas» y «24 heures sur 24»
const parejo = (t) => t.replace(/\b(\d{1,2})(?:[:.](\d\d))? ?([ap])\.?m\b\.?/gi, (_, h, m, x) => `${(h % 12) + (/p/i.test(x) ? 12 : 0)}:${m ?? "00"}`).replace(/(\d)[.,]00(?!\d)/g, "$1").replace(/(?<!\d)0(?=\d[:h]\d)/g, "").replace(/(?<!\p{L})(siglos?|s\.)( [IVXLC]+(?:(?:,| y| al?| o) [IVXLC]+)*)(?![\p{L}])/gu, (x) => x.replace(/\b[IVXLC]+\b/g, romano)).replace(/(?<!\p{L})(?:([IVXLC]{2,})|([IVXLC])(?=(?:er|e|ème) siècle))(?:er|e|ème)(?!\p{L})/gu, (_, r, q) => romano(r ?? q))
  .replace(/\b(?:1[89]|20)(\d0)s\b/g, "$1").replace(/\b(\d+)( ?(?:heures|h|jours|j))?(?: ?\/ ?| sur )(24|7)\b/g, (x, n, _, m) => (n === m ? n : x));
const cifras = (t) => (parejo(t).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/(\d)[:h.]00(?!\d)/g, "$1").match(/\d+/g) ?? []).map(Number).sort().join(" ");
const CON_LETRA = /(?<!\p{L})(un[oa]?s?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci\p{L}+|veint\p{L}+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien\p{L}*|\p{L}+cientos|mil|primer\p{L}*|segund\p{L}+|tercer\p{L}*|cuart\p{L}+|quint\p{L}+|medi[oa]|doble|mitad|docena)(?!\p{L})/iu;
function mismas(t, d, idioma) {
  if (cifras(t) === cifras(d)) return true;
  if (idioma !== "ar") return false;
  // En árabe, «una hora» y «dos horas» no llevan número, y lo que en español va con letra puede ir en cifra
  const [es, ar] = [cifras(t), cifras(d)].map((x) => x.split(" ").filter(Boolean));
  for (const n of [...es]) if (ar.includes(n)) { es.splice(es.indexOf(n), 1); ar.splice(ar.indexOf(n), 1); }
  return es.every((n) => n === "1" || n === "2" || (Number(n) <= 21 && /القرن|قرن/.test(d))) && (!ar.length || CON_LETRA.test(t));
}
// Quien repasa a veces deja su comentario dentro («… → mejor: …»), unos puntos en lugar del texto o letras de otro alfabeto
const soloLetras = (t) => t.replace(/[^\p{L}\d]+/gu, "");
const AJENAS = /[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uFFFD]/, ARABES = /[\u0600-\u06FF]/;
function rota(t, d, idioma) {
  if (/→|=>/.test(d) && !/→|=>/.test(t)) return "lleva dentro una flecha, como de un comentario";
  if (/^[^\p{L}\d]*(\.\.\.|…)[^\p{L}\d]*$/u.test(d) && /\p{L}{2}/u.test(t)) return "solo tiene puntos suspensivos";
  if (AJENAS.test(d) && !AJENAS.test(t)) return "lleva letras de otro alfabeto";
  if (idioma !== "ar" && ARABES.test(d) && !ARABES.test(t)) return "lleva letras árabes";
  return null;
}
/** Lo que se nota sin saber el idioma: lo que falta, lo que sobra y las marcas que se han perdido. `otras` son las traducciones a los demás idiomas. */
export function revisarTraduccion(textos, idioma, hechas, otras = []) {
  const [errores, avisos, iguales, olvidos] = [[], [], [], []];
  const vienen = otras.filter((o) => o.size);
  const claves = new Map([...textos].map(([t, donde]) => [clave(t), { t, donde }]));
  const faltan = [...claves].filter(([k]) => !hechas.has(k));
  if (faltan.length) errores.push(`${NOMBRES[idioma]}: faltan ${faltan.length} de ${claves.size} textos (${faltan.slice(0, 3).map(([k, x]) => `${k} «${x.t.slice(0, 40)}»`).join(", ")}…)`);
  for (const [k, { t }] of claves) {
    const d = hechas.get(k);
    if (d == null) continue;
    const donde = `${NOMBRES[idioma]} ${k} («${t.slice(0, 40)}»)`;
    for (const [marca, r] of [["**", /\*\*/g], ["`", /`/g], ["[…](…)", /\]\(/g]]) if (cuenta(t, r) !== cuenta(d, r)) errores.push(`${donde}: tiene que llevar las mismas marcas ${marca} que el español: «${d.slice(0, 80)}»`);
    const mal = rota(t, d, idioma);
    if (mal) errores.push(`${donde}: ${mal}: «${d.slice(0, 80)}»`);
    // Si los demás idiomas sí lo traducen, no es un nombre ni un ejemplo de español: se ha olvidado
    const olvidado = cuenta(t, /\p{L}{2,}/gu) >= 3 && (d === t || (idioma === "ar" && !ARABES.test(d))) && vienen.length > 0 && vienen.every((o) => o.has(k) && soloLetras(o.get(k)) !== soloLetras(t));
    if (olvidado) olvidos.push(`${donde}`);
    if (!mismas(t, d, idioma)) avisos.push(`${donde}: las cifras no son las mismas: «${d.slice(0, 90)}»`);
    if (/[—–]/.test(d)) errores.push(`${donde}: lleva una raya larga: «${d.slice(0, 80)}»`);
    if (d.length > Math.max(30, t.length * 1.9)) avisos.push(`${donde}: es casi el doble de larga que en español: «${d.slice(0, 80)}»`);
    const letras = t.replace(/`[^`]*`|\([^)]*\)/g, "").split(/\s+/).filter((x) => /^[a-záéíóúñ]{3,}/i.test(x)).length;
    if (!olvidado) if (idioma === "ar" ? letras > 2 && !/[\u0600-\u06FF]/.test(d) : letras > 4 && d === t) iguales.push(donde);
  }
  if (olvidos.length) avisos.push(`${NOMBRES[idioma]}: ${olvidos.length} textos siguen en español y en los otros idiomas están traducidos: ${olvidos.slice(0, 8).join(", ")}${olvidos.length > 8 ? "…" : ""}`);
  // En un curso de inglés, lo que ya está en inglés se queda como está
  if (iguales.length > 12) avisos.push(`${NOMBRES[idioma]}: ${iguales.length} textos están igual que en el original. Si el curso enseña un idioma, es normal; si no, faltan por traducir. Los primeros: ${iguales.slice(0, 5).join(", ")}`);
  else avisos.push(...iguales.map((x) => `${x}: está sin traducir`));
  return { errores, avisos };
}
export const idiomasDe = (carpeta) => OTROS.filter((i) => existsSync(join(carpeta, `${i}.txt`)));
/** Cambia un texto por el suyo; el código, los nombres y lo que no está pasa igual. */
export const traductor = (hechas) => (t) => hechas.get(clave(t)) ?? t;
