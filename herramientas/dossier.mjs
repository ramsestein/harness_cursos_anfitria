/** El documento de un curso: de dossier.md a un PDF para leer o imprimir, con su índice y sus fuentes. */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { navegador } from "./navegador.mjs";

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const linea = (t) => esc(t)
  .replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^\s*][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;])/g, '$1<a href="$2">$2</a>');

/** Lo justo de Markdown: títulos, listas (también dentro de otras), tablas, citas, código y párrafos. */
export function aHtml(md) {
  const sale = [];
  const l = md.replace(/\r/g, "").split("\n");
  const esLista = (t) => /^\s*([-*]|\d+[.)])\s+/.test(t ?? "");
  for (let i = 0; i < l.length; i++) {
    const t = l[i];
    let m;
    if (!t.trim()) continue;
    if (/^```/.test(t)) {
      const c = [];
      while (++i < l.length && !/^```/.test(l[i])) c.push(l[i]);
      sale.push(`<pre>${esc(c.join("\n"))}</pre>`);
    } else if ((m = /^(#{1,4})\s+(.+)/.exec(t))) sale.push(`<h${m[1].length}>${linea(m[2])}</h${m[1].length}>`);
    else if (/^\s*(---+|\*\*\*+)\s*$/.test(t)) sale.push("<hr>");
    else if (/^\s*\|/.test(t) && /^\s*\|?\s*:?-{2,}/.test(l[i + 1] ?? "")) {
      const celdas = (x) => x.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => linea(c.trim()));
      const cab = celdas(t);
      i++;
      const filas = [];
      while (/^\s*\|/.test(l[i + 1] ?? "")) filas.push(celdas(l[++i]));
      sale.push(`<table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    } else if (/^>/.test(t)) {
      const c = [t];
      while (/^>/.test(l[i + 1] ?? "")) c.push(l[++i]);
      sale.push(`<blockquote>${aHtml(c.map((x) => x.replace(/^>\s?/, "")).join("\n"))}</blockquote>`);
    } else if (esLista(t)) {
      const filas = [t];
      while (esLista(l[i + 1]) || /^\s{2,}\S/.test(l[i + 1] ?? "")) filas.push(l[++i]);
      const montar = (k, nivel) => {
        const orden = /^\s*\d/.test(filas[k]);
        let html = orden ? "<ol>" : "<ul>";
        while (k < filas.length) {
          const sangria = /^\s*/.exec(filas[k])[0].length;
          if (sangria < nivel) break;
          if (!esLista(filas[k])) { html = html.replace(/<\/li>$/, ` ${linea(filas[k].trim())}</li>`); k++; continue; }
          if (sangria > nivel) { const [h, n] = montar(k, sangria); html = html.replace(/<\/li>$/, `${h}</li>`); k = n; continue; }
          html += `<li>${linea(filas[k].replace(/^\s*([-*]|\d+[.)])\s+/, ""))}</li>`;
          k++;
        }
        return [html + (orden ? "</ol>" : "</ul>"), k];
      };
      sale.push(montar(0, /^\s*/.exec(t)[0].length)[0]);
    } else {
      const c = [t];
      while (l[i + 1]?.trim() && !/^(#{1,4}\s|>|```|\s*\|)/.test(l[i + 1]) && !esLista(l[i + 1])) c.push(l[++i]);
      sale.push(`<p>${linea(c.join(" "))}</p>`);
    }
  }
  return sale.join("\n");
}

/** Lo que tiene que llevar para poder hacer el curso con él. */
export function revisarDossier(carpeta) {
  const f = join(carpeta, "dossier.md");
  if (!existsSync(f)) return { errores: ["no existe dossier.md"], palabras: 0 };
  const md = readFileSync(f, "utf8");
  const errores = [];
  const titulos = [...md.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].toLowerCase());
  for (const [que, r] of [["Para quién es y qué se lleva", /para quién/], ["Capítulo por capítulo («Capítulo 1: …»)", /cap[ií]tulo 1/], ["Errores y mitos frecuentes", /errores|mitos/], ["Ideas para hacerlo interactivo", /ideas/], ["Fuentes", /fuentes/]]) if (!titulos.some((t) => r.test(t))) errores.push(`falta el apartado «${que}»`);
  const palabras = md.split(/\s+/).length;
  if (palabras < 2500) errores.push(`tiene ${palabras} palabras: se queda corto para hacer un curso (3.000 como poco)`);
  const enlaces = new Set([...md.matchAll(/https?:\/\/[^\s)>\]]+/g)].map((m) => m[0]));
  if (enlaces.size < 4 && !/conocimiento general/i.test(md)) errores.push(`solo cita ${enlaces.size} direcciones: cada dato importante lleva su fuente (4 como poco). Si el tema es de los de siempre y no hace falta buscar, dilo en «Fuentes» con las palabras «conocimiento general»`);
  const avisos = palabras > 5500 ? [`tiene ${palabras} palabras y lo que mejor funciona son de 3.000 a 5.500: mira si sobra algo o si son dos cursos`] : [];
  return { errores, avisos, palabras, enlaces: enlaces.size };
}

export async function hacerPdf(carpeta) {
  const md = readFileSync(join(carpeta, "dossier.md"), "utf8");
  const titulo = /^#\s+(.+)$/m.exec(md)?.[1] ?? "Documento del curso";
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><base href="${pathToFileURL(resolve(carpeta))}/"><style>
    @page { size: A4; margin: 2cm 2cm 2.2cm; }
    body { font: 10.5pt/1.5 Nunito, "Noto Sans", Arial, sans-serif; color: #1c2438; }
    h1 { font-size: 24pt; line-height: 1.1; color: #2f3f63; border-bottom: 5px solid #ffcf00; padding-bottom: .4cm; } h2 { font-size: 16pt; color: #007896; margin: 1cm 0 .2cm; break-after: avoid; } h3 { font-size: 12.5pt; margin: .6cm 0 .1cm; break-after: avoid; } h4 { margin: .4cm 0 0; break-after: avoid; }
    p, ul, ol { margin: .2cm 0; } li { margin: .05cm 0; } a { color: #007896; overflow-wrap: anywhere; } img { max-width: 100%; }
    table { border-collapse: collapse; width: 100%; font-size: 9.5pt; margin: .3cm 0; } th, td { border: 1px solid #c9d1df; padding: .12cm .2cm; text-align: left; vertical-align: top; } th { background: #e0f3f7; } tr { break-inside: avoid; }
    blockquote { margin: .3cm 0; padding: .1cm .5cm; border-left: 4px solid #ffcf00; background: #fff9e3; } pre { background: #f1f4f8; padding: .3cm; white-space: pre-wrap; font-size: 9pt; } code { background: #f1f4f8; padding: 0 .1cm; }
  </style><body>${aHtml(md)}</body></html>`;
  const nav = await navegador();
  const pag = await nav.newPage();
  await pag.setContent(html, { waitUntil: "load" });
  const pie = `<div style="font-size:7pt;color:#5a6378;width:100%;padding:0 2cm;display:flex;justify-content:space-between"><span>${esc(titulo)}</span><span class="pageNumber"></span></div>`;
  await pag.pdf({ path: join(carpeta, "dossier.pdf"), format: "A4", displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: pie, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  await nav.close();
  return join(carpeta, "dossier.pdf");
}
