/** Lee una página web o un PDF y lo deja en texto llano, con sus enlaces. Para investigar en las fuentes, no en resúmenes. */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conHueco } from "./hueco.mjs";
import { CACHE } from "./rutas.mjs";

const corre = (orden, args) => new Promise((listo) => execFile(orden, args, { encoding: "buffer", maxBuffer: 80e6 }, (e, sale, err) => listo({ e, sale, err: String(err ?? "") })));
const LETRAS = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", euro: "€", ordf: "ª", ordm: "º", laquo: "«", raquo: "»", iexcl: "¡", iquest: "¿", ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", middot: "·", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", deg: "°", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú" };
const letras = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(\w+);/g, (t, n) => LETRAS[n] ?? t);

function deHtml(h, base) {
  const titulo = letras(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1] ?? "").trim();
  const enlaces = new Map();
  const cuerpo = h
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<a\b[^>]*?href="([^"#]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, (_, u, t) => {
      const dice = letras(t.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
      try { if (dice && !/^(mailto|javascript|data):/i.test(u)) enlaces.set(new URL(letras(u), base).href, dice); } catch { /* no es una dirección */ }
      return ` ${/^tel:/i.test(u) && !dice.match(/\d/) ? u.slice(4) : ""} ${t} `;
    })
    .replace(/<h([1-6])[^>]*>/gi, (_, n) => `\n\n${"#".repeat(Number(n))} `)
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/(td|th)>/gi, " | ")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/section|\/dt|\/dd|p|tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const texto = letras(cuerpo).replace(/[ \t\r\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/\n(- )?\n+/g, "\n\n").replace(/\n{3,}/g, "\n\n").trim();
  return { titulo, texto, enlaces: [...enlaces].map(([url, dice]) => ({ url, dice })) };
}

export async function leer(url) {
  const { host } = new URL(url);
  const donde = join(CACHE, "paginas", `${createHash("md5").update(url).digest("hex")}.json`);
  if (existsSync(donde)) return JSON.parse(readFileSync(donde, "utf8"));
  mkdirSync(join(CACHE, "paginas"), { recursive: true });
  const f = join(tmpdir(), `leer-${process.pid}`);
  // Dos peticiones a la vez por servidor como mucho, y con un respiro. Quien esperaba lo que otro ya ha bajado, no lo pide
  const r = await conHueco(`leer-${host}`, async () => {
    if (existsSync(donde)) return null;
    const x = await corre("curl", ["-sSL", "--max-time", "40", "--compressed", "-A", "course-research/1.0 (reads a few public pages)", "-H", "Accept-Language: es", "-o", f, "-w", "%{http_code} %{content_type} %{url_effective}", url]);
    await new Promise((s) => setTimeout(s, 1200));
    return x;
  }, 2);
  if (!r) return JSON.parse(readFileSync(donde, "utf8"));
  const [codigo, ...resto] = r.sale.toString().split(" ");
  const paro = resto.at(-1), otro = URL.canParse(paro) && new URL(paro).host !== host ? new URL(paro).host : "";
  if (otro && (r.e || codigo !== "200")) throw new Error(`${host} lleva esa página a ${otro}, que no se puede leer desde aquí (${codigo === "000" ? "no contesta" : codigo}). El resto de ${host} sí se puede. No insistas con ${otro}: busca otra fuente.`);
  if (r.e || codigo !== "200") throw new Error(`${host} no deja leer esa página (${codigo === "000" ? r.err.trim().slice(0, 120) || "no contesta" : codigo}). No insistas: busca otra fuente.`);
  const final = resto.at(-1);
  const datos = readFileSync(f);
  let sale;
  if (datos.subarray(0, 5).toString() === "%PDF-") {
    const t = await corre("pdftotext", ["-layout", f, "-"]);
    if (t.e) throw new Error("es un PDF y falta «pdftotext» (paquete poppler-utils)");
    if (t.sale.toString().replace(/\s/g, "").length < 40) throw new Error("ese PDF es una imagen, sin texto que leer. Busca otra fuente.");
    sale = { titulo: final.split("/").at(-1), texto: t.sale.toString().replace(/\n{3,}/g, "\n\n"), enlaces: [] };
  } else {
    const juego = /charset=["']?([\w-]+)/i.exec(`${resto.join(" ")} ${datos.subarray(0, 3000).toString("latin1")}`)?.[1] ?? "utf-8";
    sale = deHtml(new TextDecoder(juego.toLowerCase(), { fatal: false }).decode(datos), final);
  }
  rmSync(f, { force: true });
  if (new URL(url).pathname.length > 4 && new URL(final).pathname.length < 4) throw new Error(`esa página ya no está: ${host} lleva a su portada. Busca otra.`);
  sale = { url: final, leida: new Date().toISOString().slice(0, 10), ...sale };
  writeFileSync(donde, JSON.stringify(sale));
  return sale;
}
/** Los trozos donde sale alguna de las palabras, con algo de alrededor. */
export function trozos(texto, palabras, alrededor = 3) {
  const llano = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const l = texto.split("\n").filter((x) => x.trim());
  const pide = palabras.map(llano);
  const van = new Set();
  l.forEach((x, i) => pide.some((p) => llano(x).includes(p)) && Array.from({ length: 2 * alrededor + 1 }, (_, k) => i - alrededor + k).forEach((k) => k >= 0 && k < l.length && van.add(k)));
  return [...van].sort((a, b) => a - b).map((k, i, t) => (i && t[i - 1] !== k - 1 ? "  […]\n" : "") + l[k]).join("\n");
}
