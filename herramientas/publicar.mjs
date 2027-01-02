/** Del taller a la plataforma: copia lo que se publica y guarda al lado cómo se hizo. O hace un zip. */
import { cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { load } from "js-yaml";
import yazl from "yazl";
import { PLATAFORMA } from "./rutas.mjs";

export function ficheros(raiz, de = raiz) {
  return readdirSync(de, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ficheros(raiz, join(de, f.name)) : [relative(raiz, join(de, f.name))])).sort();
}
export async function hacerZip(carpeta, destino) {
  const salida = join(carpeta, "salida");
  alDia(carpeta);
  const { id, version } = load(readFileSync(join(salida, "curso.yaml"), "utf8"));
  const f = destino ?? join(carpeta, `${id}-v${version}.zip`);
  const z = new yazl.ZipFile();
  for (const x of ficheros(salida)) z.addFile(join(salida, x), x.replace(/\\/g, "/"));
  z.end();
  await new Promise((listo, mal) => z.outputStream.pipe(createWriteStream(f)).on("close", listo).on("error", mal));
  return { fichero: f, bytes: statSync(f).size };
}
/** Lo que ha cambiado en el taller después de construir: publicarlo así dejaría fuera esos cambios. */
export function sinConstruir(carpeta) {
  const hecho = statSync(join(carpeta, "salida", "curso.yaml")).mtimeMs;
  const fuentes = readdirSync(carpeta).flatMap((f) => (/\.yaml$/.test(f) ? [f] : ["propias", "dibujos", "fotos", "materiales"].includes(f) ? ficheros(join(carpeta, f)).map((x) => join(f, x)) : []));
  return fuentes.filter((f) => statSync(join(carpeta, f)).mtimeMs > hecho);
}
const alDia = (carpeta) => {
  const f = sinConstruir(carpeta);
  if (f.length) throw new Error(`Has cambiado ${f.slice(0, 3).join(", ")}${f.length > 3 ? ` y ${f.length - 3} más` : ""} después de construir. Haz antes «construir».`);
};
/**
 * Deja el curso en `cursos/<id>` de la plataforma, y sus fuentes en `cursos/<id>/_fuente`
 * (lo que empieza por «_» no se publica; el PDF del dossier no se guarda: se vuelve a hacer con `dossier`). Si ya hay uno con esa versión y es distinto,
 * hay que subir la versión: una versión publicada no se puede cambiar.
 */
export function publicar(carpeta, plataforma = PLATAFORMA, { forzar = false } = {}) {
  const salida = join(carpeta, "salida");
  alDia(carpeta);
  const { id, version, tareas: t = [] } = load(readFileSync(join(salida, "curso.yaml"), "utf8"));
  const tareas = t.map((x) => x.correccion); // ya van con el curso
  const destino = join(plataforma, "cursos", id);
  if (!existsSync(join(plataforma, "cursos"))) throw new Error(`No encuentro la carpeta «cursos» en ${plataforma}. Di dónde está con --en o con ANFITRIA_CURSOS.`);
  if (existsSync(join(destino, "curso.yaml")) && !forzar) {
    const ya = load(readFileSync(join(destino, "curso.yaml"), "utf8")).version ?? 1;
    const igual = ficheros(salida).every((f) => existsSync(join(destino, f)) && readFileSync(join(destino, f)).equals(readFileSync(join(salida, f))));
    if (ya >= version && !igual) throw new Error(`«${id}» ya está en la versión ${ya}. Para cambiarlo, sube «version» en curso.yaml y constrúyelo otra vez.`);
  }
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  cpSync(salida, destino, { recursive: true });
  const fuente = join(destino, "_fuente");
  mkdirSync(fuente);
  for (const f of readdirSync(carpeta)) if (/\.(yaml|md|txt)$/.test(f) && !tareas.includes(f) && f !== "es.txt" || ["fotos", "propias", "dibujos"].includes(f)) cpSync(join(carpeta, f), join(fuente, f), { recursive: true });
  return { destino, id, version, ficheros: ficheros(destino).length };
}
