/** Un servidor como el de la Fundación, con sus mismas normas para las páginas, y un Chromium para verlas. */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" };
export const NORMAS = "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads; default-src 'self' data: blob: 'unsafe-inline'";

export function servir(raiz) {
  const s = createServer((q, r) => {
    const f = join(raiz, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    if (!f.startsWith(raiz) || !existsSync(f) || !statSync(f).isFile()) return void r.writeHead(404).end();
    r.writeHead(200, { "Content-Type": TIPOS[extname(f)] ?? "application/octet-stream", "Content-Security-Policy": NORMAS, "Access-Control-Allow-Origin": "*" });
    createReadStream(f).pipe(r);
  });
  return new Promise((listo) => s.listen(0, "127.0.0.1", () => listo({ url: `http://127.0.0.1:${s.address().port}`, cerrar: () => s.close() })));
}
export async function navegador() {
  const pide = createRequire(import.meta.url);
  let playwright;
  for (const n of ["playwright", "playwright-core", "@playwright/test", "/opt/node22/lib/node_modules/playwright"]) {
    try { playwright = pide(n); break; } catch { /* se prueba el siguiente */ }
  }
  if (!playwright) throw new Error("Hace falta Playwright para probar los cursos: npm i playwright && npx playwright install chromium");
  return playwright.chromium.launch();
}
