/**
 * En los `datos` de una pieza propia hay frases, que se traducen, y nombres para el código
 * (`que: pimienta`), que no: si cambiaran, el código dejaría de encontrarlos.
 */
const SIN_TRADUCIR = ["inicial", "solucion", "salida", "tablas", "vale", "escribe", "suena", "numero", "antes", "despues", "html", "css", "js", "id", "formula", "si", "va", "empieza", "lenguaje", "icono", "logo"];
const DE_CODIGO = ["clave", "modo", "tipo", "grupo", "clase", "estado", "foto", "imagen", "dibujo", "forma", "color", "zona"];
export function nombresDe({ datos, textos = {}, js = "", html = "", css = "" }) {
  const claves = new Set(Object.keys(textos)), fijos = new Set(), donde = new Map();
  (function anda(x, k) {
    if (Array.isArray(x)) return x.forEach((y) => anda(y, k));
    if (x && typeof x === "object") return Object.entries(x).forEach(([c, y]) => (claves.add(c), anda(y, c)));
    if (typeof x !== "string") return;
    if (SIN_TRADUCIR.includes(k)) fijos.add(x);
    donde.set(x, (donde.get(x) ?? new Set()).add(k));
  })(datos);
  const codigo = `${js}\n${html}`;
  return new Set([...donde].filter(([t, ks]) => {
    const suelta = /^[\p{Ll}\d_-]+$/u.test(t), r = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return claves.has(t) || (suelta && fijos.has(t)) || (suelta && [...ks].some((k) => DE_CODIGO.includes(k)))
      || new RegExp(`(["'\`])${r}\\1`).test(codigo) || (suelta && (new RegExp(`(?<![\\p{L}\\d_])${r}\\s*:`, "u").test(js) || new RegExp(`[.#]${r}(?![\\p{L}\\d_-])`, "u").test(`${js}\n${css}`)));
  }).map(([t]) => t));
}
