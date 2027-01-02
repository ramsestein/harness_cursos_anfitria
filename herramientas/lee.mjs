/** Lee un curso (curso.yaml y un fichero por capítulo) y dice todo lo que está mal, de una vez. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { load } from "js-yaml";
import { CAPITULO, CURSO, EXAMEN, PIEZAS } from "./esquema.mjs";
import { hayIcono, parecidos, usarDibujos } from "./iconos.mjs";
import { PERSONAJES, partes } from "./personajes.mjs";
import { separar, sitio } from "./mapas.mjs";
import { FOTOS_FUNDACION, FOTOTECA } from "./rutas.mjs";
import { revisarEstilo } from "./estilo.mjs";

export const OTROS = ["fr", "en", "ar"];
export const TEMATICAS = ["Alimentación", "AnfitrIA", "Arte y aficiones", "Asociaciones y proyectos", "Autonomía personal", "Ayudas técnicas", "Banco de alimentos", "Bienestar", "Cooperación y derechos humanos", "Cuidados y cáncer", "Cultura y estudios", "Discapacidad", "Duelo y final de la vida", "Economía y derechos", "Empieza aquí", "Empleo", "Familia y convivencia", "Hecho a mano", "Huerto y sostenibilidad", "Idiomas", "Igualdad y diversidad", "Imagen y sonido", "Inteligencia artificial", "Jóvenes", "La Fundación", "Mayores y memoria", "Mundo digital", "Naturaleza y animales", "Oficios", "Ofimática", "Programación y web", "Recién llegados", "Salud", "Vida cotidiana", "Voluntariado"];

/** Un número corto y siempre igual para cada texto: sirve de clave en las traducciones. */
export function clave(t) {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < t.length; i++) {
    a = Math.imul(a ^ t.charCodeAt(i), 2654435761);
    b = Math.imul(b ^ t.charCodeAt(i), 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(7, "0").slice(-7);
}

/** Dónde está una foto: en fotos/ del curso, en la fototeca («fototeca/…») o entre las de la Fundación («fundacion/…»). */
export function rutaDeFoto(carpeta, nombre) {
  const [, de, n = nombre] = /^(fundacion|fototeca)\/(.+)$/.exec(nombre) ?? [];
  const donde = { fundacion: FOTOS_FUNDACION, fototeca: FOTOTECA }[de] ?? join(carpeta, "fotos");
  return ["webp", "jpg", "jpeg", "png"].map((e) => join(donde, `${n}.${e}`)).find(existsSync) ?? null;
}
const lista = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
/** De quién es cada foto: las del curso y las de la fototeca. */
export const creditosDe = (carpeta) => ({ ...lista(join(carpeta, "fotos", "creditos.json")), ...Object.fromEntries(Object.entries(lista(join(FOTOTECA, "creditos.json"))).map(([n, c]) => [`fototeca/${n}`, c])) });

export function leerCurso(carpeta) {
  const [errores, avisos] = [usarDibujos(carpeta), []];
  /** Cada texto en español y dónde sale. */
  const textos = new Map();
  const usa = { iconos: new Set(), fotos: new Map(), personajes: new Set() };
  const creditos = creditosDe(carpeta);
  const contexto = (donde) => ({
    marcas: 0,
    error: (ruta, m) => void errores.push(`${donde}${ruta ? ` → ${ruta}` : ""}: ${m}`),
    texto(t, ruta) {
      t = t.normalize("NFC");
      if (!textos.has(t)) textos.set(t, `${donde} → ${ruta}`);
      return t;
    },
    icono(v, ruta) {
      if (!hayIcono(v)) return this.error(ruta, `no hay ningún icono «${v}». Se parecen: ${parecidos(v).join(", ")}`);
      usa.iconos.add(v);
      return v;
    },
    foto(v, ruta) {
      const [nombre, ...alt] = String(v).split("|").map((x) => x.trim());
      if (!alt.join("|")) return this.error(ruta, `la foto lleva detrás lo que se ve, para quien no puede verla: «${nombre || "nombre"} | Una mujer mayor camina por la playa»`);
      if (!rutaDeFoto(carpeta, nombre)) return this.error(ruta, `no encuentro la foto «${nombre}» en fotos/. Con «fototeca/nombre» se usan las del harness y con «fundacion/nombre», las de la Fundación`);
      if (!nombre.startsWith("fundacion/") && !creditos[nombre]) this.error(ruta, `la foto «${nombre}» no tiene autor ni licencia en fotos/creditos.json`);
      const texto = this.texto(alt.join("|"), `${ruta} (lo que se ve)`);
      usa.fotos.set(nombre, texto);
      return { nombre, alt: texto };
    },
    personaje(v, ruta) {
      const { quien, nombre } = partes(v);
      if (!PERSONAJES[quien]) return this.error(ruta, `no hay ningún personaje «${quien}». Los que hay: ${Object.keys(PERSONAJES).join(", ")}`);
      usa.personajes.add(quien);
      // «Lola» y «Doña Pino» se llaman igual en todos los idiomas; «La oficina» se traduce
      return { quien, nombre: /\s/.test(nombre) && !/^(Don|Doña)\s+\p{Lu}/u.test(nombre) ? this.texto(nombre, ruta) : nombre };
    },
    formula(v, ruta) {
      if (!/^[-+*/%()<>=!&|?:,.\d\sa-z]+$/.test(String(v))) this.error(ruta, `la fórmula «${v}» solo puede llevar números, nombres de campos, + - * / % ( ) comparaciones, && || y «si ? a : b»`);
      return String(v);
    },
  });
  const yaml = (f) => {
    try {
      return load(readFileSync(join(carpeta, f), "utf8")) ?? {};
    } catch (e) {
      errores.push(`${f}: ${e.code === "ENOENT" ? "no existe" : `no se puede leer. ${e.message.split("\n").slice(0, 6).join("\n    ")}`}`);
      return null;
    }
  };

  const crudo = yaml("curso.yaml");
  if (!crudo) return { errores, avisos };
  const curso = CURSO.mira(crudo, "", contexto("curso.yaml"));
  for (const t of curso?.tematicas ?? []) if (!TEMATICAS.includes(t)) errores.push(`curso.yaml → tematicas: «${t}» no está en la lista: ${TEMATICAS.join(", ")}`);
  if (curso?.precio && curso.espacio !== "premium") errores.push("curso.yaml → precio: solo lo llevan los cursos con «espacio: premium»");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(curso?.id ?? "")) errores.push("curso.yaml → id: solo minúsculas sin tildes, números y guiones");
  const nombres = (Array.isArray(crudo.capitulos) ? crudo.capitulos : []).map(String);
  const capitulos = nombres.flatMap((n) => {
    const f = `${n}.yaml`;
    if (!/^\d\d-[a-z0-9-]+$/.test(n)) errores.push(`curso.yaml → capitulos: «${n}» tiene que ser como 01-la-primera-idea`);
    const dato = yaml(f);
    if (!dato) return [];
    const c = contexto(f);
    // Una pieza propia que se repite: propio: { usa: simulador } trae propias/simulador.js y .css
    for (const s of (Array.isArray(dato.paginas) ? dato.paginas : []).flatMap((p) => p?.pantallas ?? [])) {
      const n = s?.propio?.usa;
      if (!n) continue;
      const trae = (e) => { const r = join(carpeta, "propias", `${basename(String(n))}.${e}`); return existsSync(r) ? readFileSync(r, "utf8") : ""; };
      if (!trae("js") && !trae("css")) errores.push(`${f}: no encuentro propias/${n}.js ni propias/${n}.css`);
      s.propio.js = `${trae("js")}\n${s.propio.js ?? ""}`;
      if (trae("css")) s.propio.css = `${trae("css")}\n${s.propio.css ?? ""}`;
    }
    const cap = CAPITULO.mira(dato, "", c);
    // En los mapas, de latitud y longitud a un sitio del dibujo
    cap?.paginas?.forEach((p, i) => p?.pantallas?.forEach((s, j) => {
      const e = s?.explorar;
      if (e?.mapa) e.puntos?.forEach((x, k) => { const d = x && sitio(e.mapa, x.lat, x.lon); if (d) Object.assign(x, d); else c.error(`paginas[${i + 1}].pantallas[${j + 1}].explorar.puntos[${k + 1}]`, `cae fuera del mapa de ${e.mapa}`); });
      if (e?.mapa) separar((e.puntos ?? []).filter((x) => x?.x != null));
      const enDatos = (x, r) => { if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) k === "icono" && typeof y === "string" && !hayIcono(y) ? c.error(`${r}.${k}`, `no existe el dibujo «${y}». Parecidos: ${parecidos(y).join(", ")}`) : enDatos(y, `${r}.${k}`); };
      if (s?.propio?.datos) enDatos(s.propio.datos, `paginas[${i + 1}].pantallas[${j + 1}].propio.datos`);
      if (/^\p{Lu}\p{Ll}+ |[.:]$/u.test(s?.encuentra?.que ?? "")) c.error(`paginas[${i + 1}].pantallas[${j + 1}].encuentra.que`, `va detrás de «Busca»: en minúscula y sin punto, como «tres señales de estafa», y no «${s.encuentra.que}»`);
      if (s?.encuentra && !s.encuentra.parrafos?.flat().some((t) => t?.porque)) c.error(`paginas[${i + 1}].pantallas[${j + 1}].encuentra`, "no hay nada marcado con [[…||por qué]]");
    }));
    return cap ? [{ ...cap, nombre: n }] : [];
  });
  for (const f of readdirSync(carpeta)) if (/^\d\d-.*\.yaml$/.test(f) && !nombres.includes(basename(f, ".yaml"))) avisos.push(`${f} no está en «capitulos» de curso.yaml: no saldrá`);
  capitulos.forEach((c) => {
    const muestra = c.muestra ?? 4;
    if ((c.preguntas?.length ?? 0) < muestra * 3) errores.push(`${c.nombre}.yaml → preguntas: hay ${c.preguntas?.length ?? 0} y el test enseña ${muestra}: hacen falta ${muestra * 3}, el triple`);
    if (!c.muestra && c.preguntas?.length >= 24) avisos.push(`${c.nombre}.yaml: hay ${c.preguntas.length} preguntas y el test enseña 4. Para que salgan más, pon «muestra»`);
  });
  for (const [que, l] of [["materiales", curso?.materiales], ["tareas", curso?.tareas]]) for (const x of l ?? []) {
    if (x?.capitulo && !nombres.includes(x.capitulo)) errores.push(`curso.yaml → ${que}: «${x.capitulo}» no es ningún capítulo`);
    const f = x?.archivo ?? x?.correccion;
    if (f && !existsSync(join(carpeta, f))) errores.push(`curso.yaml → ${que}: no encuentro «${f}»`);
    if (x?.archivo && !/^materiales\/[^/.][^/]*\.\w+$/.test(x.archivo)) errores.push(`curso.yaml → materiales: «${x.archivo}» tiene que estar en la carpeta materiales/`);
  }
  // examen.yaml: las preguntas que no salen en ningún test de capítulo
  const propias = existsSync(join(carpeta, "examen.yaml")) ? EXAMEN.mira(yaml("examen.yaml") ?? {}, "", contexto("examen.yaml")) : null;
  const suyas = (propias?.preguntas ?? []).filter(Boolean);
  const examen = curso?.examen ?? 10;
  if (propias) {
    if (propias.muestra > examen) errores.push(`examen.yaml → muestra: salen ${propias.muestra} y el examen enseña ${examen}`);
    if (suyas.length < propias.muestra * 3) errores.push(`examen.yaml → preguntas: hay ${suyas.length} y en el examen salen ${propias.muestra}: hacen falta ${propias.muestra * 3}, el triple`);
    suyas.forEach((q, i) => { if (!nombres.includes(q.capitulo)) errores.push(`examen.yaml → preguntas[${i + 1}].capitulo: «${q.capitulo}» no es ningún capítulo`); });
  }
  const total = capitulos.reduce((s, c) => s + (c.preguntas?.length ?? 0), 0) + suyas.length;
  const vistas = new Map();
  for (const c of [...capitulos, { nombre: "examen", preguntas: suyas }]) for (const q of c.preguntas ?? []) {
    if (vistas.has(q.p)) errores.push(`${c.nombre}.yaml → preguntas: «${q.p}» ya está en ${vistas.get(q.p)}.yaml. En el examen pueden salir juntas: que cada una se pregunte de otra manera`);
    vistas.set(q.p, c.nombre);
  }
  // Un curso en preparación crece módulo a módulo: el examen se completa al final
  if (!curso?.borrador && total < examen * 3) errores.push(`curso.yaml → examen: el examen enseña ${examen} preguntas y en el curso hay ${total}: hacen falta ${examen * 3}`);
  if (!errores.length) revisarEstilo({ curso, capitulos, propias, textos, usa }, avisos, errores);
  return { curso, capitulos, propias, textos, usa, creditos, errores, avisos };
}

/** Qué pieza lleva una pantalla. */
export const piezaDe = (s) => Object.keys(PIEZAS).find((k) => s[k] != null);
