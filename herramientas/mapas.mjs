/** Mapas dibujados con datos del IGN (es-atlas) y Natural Earth (world-atlas), y dónde cae cada sitio en ellos. */
import { createRequire } from "node:module";
import { geoMercator, geoEqualEarth, geoPath, geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
const pide = createRequire(import.meta.url);

const [ANCHO, ALTO] = [1000, 640];
/** Por dónde cae cada isla: [oeste, este, sur, norte]. */
const ISLAS = {
  tenerife: [-16.95, -16.05, 27.95, 28.62], "gran-canaria": [-15.88, -15.32, 27.7, 28.22], lanzarote: [-13.95, -13.3, 28.82, 29.45], fuerteventura: [-14.6, -13.75, 28, 28.78],
  "la-palma": [-18.05, -17.68, 28.4, 28.9], "la-gomera": [-17.4, -17.05, 27.98, 28.25], "el-hierro": [-18.2, -17.82, 27.6, 27.9],
};
const TROZOS = { europa: [[-12, 34], [34, 61]], africa: [[-19, -35], [52, 38]], america: [[-120, -56], [-32, 55]] };
/** Une dos anillos que comparten frontera: los tramos que van en un sentido y en el otro se anulan. */
function unir(a, b) {
  const k = (p) => p.join(), tramos = new Map();
  for (const r of [a, b]) for (let i = 1; i < r.length; i++) if (!tramos.delete(`${k(r[i])}|${k(r[i - 1])}`)) tramos.set(`${k(r[i - 1])}|${k(r[i])}`, [r[i - 1], r[i]]);
  const desde = new Map([...tramos.values()].map(([p, q]) => [k(p), q]));
  const inicio = [...tramos.values()][0][0], sale = [inicio];
  for (let p = desde.get(k(inicio)); p && k(p) !== k(inicio) && sale.length < 5000; p = desde.get(k(p))) sale.push(p);
  return [...sale, inicio];
}
/** Natural Earth dibuja lo que hay de hecho; aquí van las fronteras que reconoce Naciones Unidas: el Sáhara Occidental entero y Crimea en Ucrania. */
function arreglar(l) {
  const de = (id) => l.find((f) => f.id === id)?.geometry;
  const [mar, sah, rus, ucr] = ["504", "732", "643", "804"].map(de);
  const m = mar.coordinates[0], s = sah.coordinates[0];
  const [norte, costa, sur] = [m.findIndex(([x, y]) => x < -8.6 && x > -8.7 && y < 27.7), m.findIndex(([x, y]) => x < -13.1 && y > 27.6), m.findIndex(([x, y]) => x < -17.01 && y > 21.42)];
  const tope = s.findIndex(([x, y]) => x < -17.01 && y > 21.42);
  sah.coordinates = [[...s.slice(0, tope + 1), ...m.slice(sur + 1, costa + 1), s[0]]];
  mar.coordinates = [[...m.slice(0, norte + 1), ...m.slice(costa)]];
  const i = rus.coordinates.findIndex(([r]) => r.every(([x, y]) => x > 32 && x < 37 && y > 44 && y < 46.5));
  const [crimea] = rus.coordinates.splice(i, 1);
  ucr.coordinates = [unir(ucr.coordinates[0], crimea[0])];
}
/** Lo que enseña y cómo se proyecta. */
function preparar(nombre) {
  if (nombre in ISLAS || nombre === "canarias") {
    const t = pide("es-atlas/es/municipalities.json");
    const canarios = feature(t, t.objects.municipalities).features.filter((f) => /^(35|38)/.test(f.id));
    const caja = ISLAS[nombre];
    const mios = caja ? canarios.filter((f) => { const [x, y] = geoCentroid(f); return x > caja[0] && x < caja[1] && y > caja[2] && y < caja[3]; }) : canarios;
    const zona = { type: "FeatureCollection", features: mios };
    return { proyecta: geoMercator().fitExtent([[40, 40], [ANCHO - 40, ALTO - 40]], zona), fondo: [], frente: mios };
  }
  if (nombre === "espana") {
    const t = pide("es-atlas/es/autonomous_regions.json");
    const l = feature(t, t.objects.autonomous_regions).features;
    return { proyecta: geoMercator().fitExtent([[20, 20], [ANCHO - 20, ALTO - 20]], { type: "FeatureCollection", features: l }), fondo: [], frente: l };
  }
  const t = pide("world-atlas/countries-110m.json");
  const l = feature(t, t.objects.countries).features.filter((f) => f.id !== "010");
  arreglar(l);
  if (nombre === "mundo") return { proyecta: geoEqualEarth().fitExtent([[10, 10], [ANCHO - 10, ALTO - 10]], { type: "FeatureCollection", features: l }), fondo: [], frente: l };
  const [[o, s], [e, n]] = TROZOS[nombre];
  return { proyecta: geoMercator().fitExtent([[0, 0], [ANCHO, ALTO]], { type: "MultiPoint", coordinates: [[o, s], [e, n], [o, n], [e, s]] }), fondo: [], frente: l };
}
const guardados = new Map();
const mapa = (n) => guardados.get(n) ?? (guardados.set(n, preparar(n)), guardados.get(n));

export function svgDeMapa(nombre) {
  const { proyecta, frente } = mapa(nombre);
  const d = geoPath(proyecta.clipExtent([[0, 0], [ANCHO, ALTO]])).digits(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}"><rect width="${ANCHO}" height="${ALTO}" fill="#d6eef4"/><g fill="#f6e3a8" stroke="#b99a4a" stroke-width="${nombre === "canarias" ? 0.8 : 1.4}" stroke-linejoin="round">${frente.map((f) => d(f)).filter(Boolean).map((p) => `<path d="${p}"/>`).join("")}</g></svg>`;
}
/** Dónde cae, en tanto por ciento. null si queda fuera del mapa. */
export function sitio(nombre, lat, lon) {
  const p = mapa(nombre).proyecta.clipExtent(null)([lon, lat]);
  const [x, y] = [(100 * p[0]) / ANCHO, (100 * p[1]) / ALTO];
  return x < 0 || x > 100 || y < 0 || y > 100 ? null : { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}
/** Dos sitios muy juntos (La Laguna y Santa Cruz) se taparían: se apartan lo justo para poder tocar los dos. */
export function separar(puntos, cerca = 9, lejos = 5) {
  // Ningún punto se aleja de su sitio más de «lejos»: mejor un poco juntos que en el mar.
  const casa = puntos.map((p) => [p.x, p.y]);
  const forma = ALTO / ANCHO;
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    let movido = false;
    for (let i = 0; i < puntos.length; i++) for (let j = i + 1; j < puntos.length; j++) {
      const [a, b] = [puntos[i], puntos[j]];
      const [dx, dy] = [b.x - a.x || 0.1, (b.y - a.y) * forma];
      const d = Math.hypot(dx, dy);
      if (d >= cerca) continue;
      const k = (cerca - d) / 2 / d;
      for (const [q, s, [x, y]] of [[a, -1, casa[i]], [b, 1, casa[j]]]) {
        q.x = Math.round(Math.min(96, x + lejos, Math.max(4, x - lejos, q.x + s * dx * k)) * 10) / 10;
        q.y = Math.round(Math.min(94, y + lejos / forma, Math.max(6, y - lejos / forma, q.y + (s * dy * k) / forma)) * 10) / 10;
      }
      movido = true;
    }
    if (!movido) break;
  }
  return puntos;
}
