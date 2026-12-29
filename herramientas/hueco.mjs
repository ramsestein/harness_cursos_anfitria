/** Para que varios agentes a la vez no ahoguen el equipo: cada uno espera su hueco, por orden de llegada. */
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { CACHE } from "./rutas.mjs";

export const vive = (pid) => {
  try {
    return Number(pid) > 0 && process.kill(Number(pid), 0);
  } catch {
    return false;
  }
};
let turnos = 0;
/** ¿Es el primero de la cola? De paso se quita a quien se fue sin avisar. */
function meToca(que, mio) {
  for (const f of readdirSync(CACHE).filter((f) => f.startsWith(`${que}-turno-`)).sort()) {
    if (f === mio) return true;
    if (vive(f.split("-").at(-2))) return false;
    rmSync(join(CACHE, f), { force: true });
  }
  return true;
}
export async function conHueco(que, hacer, cuantos = Math.max(1, Math.floor(availableParallelism() / 2) + 1)) {
  mkdirSync(CACHE, { recursive: true });
  const mio = `${que}-turno-${String(Date.now()).padStart(15, "0")}-${process.pid}-${turnos++}`;
  writeFileSync(join(CACHE, mio), "");
  try {
    for (;;) {
      const f = meToca(que, mio) && coger(que, cuantos);
      if (f) {
        rmSync(join(CACHE, mio), { force: true });
        try {
          return await hacer();
        } finally {
          rmSync(f, { force: true });
        }
      }
      await new Promise((r) => setTimeout(r, 300 + Math.random() * 200));
    }
  } finally {
    rmSync(join(CACHE, mio), { force: true });
  }
}
function coger(que, cuantos) {
  for (let i = 0; i < cuantos; i++) {
    const f = join(CACHE, `${que}-${i}.hueco`);
    try {
      const d = openSync(f, "wx");
      writeSync(d, String(process.pid));
      closeSync(d);
      return f;
    } catch {
      try {
        const de = readFileSync(f, "utf8");
        if (de && !vive(de)) rmSync(f, { force: true });
      } catch { /* lo acaban de soltar */ }
    }
  }
  return null;
}
