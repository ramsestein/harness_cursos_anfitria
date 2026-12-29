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
const saca = (t) => t.replace(/\s*⏎\s*/g, "\n").trim().normalize("NFC");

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
const cifras = (t) => (t.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/(\d)[:h.]00(?!\d)/g, "$1").match(/\d+/g) ?? []).map(Number).sort().join(" ");
/** Lo que se nota sin saber el idioma: lo que falta, lo que sobra y las marcas que se han perdido. */
export function revisarTraduccion(textos, idioma, hechas) {
  const [errores, avisos] = [[], []];
  const claves = new Map([...textos].map(([t, donde]) => [clave(t), { t, donde }]));
  const faltan = [...claves].filter(([k]) => !hechas.has(k));
  if (faltan.length) errores.push(`${NOMBRES[idioma]}: faltan ${faltan.length} de ${claves.size} textos (${faltan.slice(0, 3).map(([k, x]) => `${k} «${x.t.slice(0, 40)}»`).join(", ")}…)`);
  for (const [k, { t }] of claves) {
    const d = hechas.get(k);
    if (d == null) continue;
    const donde = `${NOMBRES[idioma]} ${k} («${t.slice(0, 40)}»)`;
    for (const [marca, r] of [["**", /\*\*/g], ["`", /`/g], ["[…](…)", /\]\(/g]]) if (cuenta(t, r) !== cuenta(d, r)) errores.push(`${donde}: tiene que llevar las mismas marcas ${marca} que el español: «${d.slice(0, 80)}»`);
    if (cifras(t) !== cifras(d)) avisos.push(`${donde}: las cifras no son las mismas: «${d.slice(0, 90)}»`);
    if (/[—–]/.test(d)) errores.push(`${donde}: lleva una raya larga: «${d.slice(0, 80)}»`);
    if (d.length > Math.max(30, t.length * 1.9)) avisos.push(`${donde}: es casi el doble de larga que en español: «${d.slice(0, 80)}»`);
    const letras = t.replace(/`[^`]*`|\([^)]*\)/g, "").split(/\s+/).filter((x) => /^[a-záéíóúñ]{3,}/i.test(x)).length;
    if (idioma === "ar" ? letras > 2 && !/[\u0600-\u06FF]/.test(d) : letras > 4 && d === t) avisos.push(`${donde}: está sin traducir`);
  }
  return { errores, avisos };
}
export const idiomasDe = (carpeta) => OTROS.filter((i) => existsSync(join(carpeta, `${i}.txt`)));
/** Cambia un texto por el suyo; el código, los nombres y lo que no está pasa igual. */
export const traductor = (hechas) => (t) => hechas.get(clave(t)) ?? t;
