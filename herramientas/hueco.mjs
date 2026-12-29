/** Para que varios agentes a la vez no ahoguen el equipo: cada uno espera su hueco. */
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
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
export async function conHueco(que, hacer, cuantos = Math.max(1, Math.floor(availableParallelism() / 2) + 1)) {
  mkdirSync(CACHE, { recursive: true });
  for (;;) {
    for (let i = 0; i < cuantos; i++) {
      const f = join(CACHE, `${que}-${i}.hueco`);
      try {
        const d = openSync(f, "wx");
        writeSync(d, String(process.pid));
        closeSync(d);
      } catch {
        try {
          const de = readFileSync(f, "utf8");
          if (de && !vive(de)) rmSync(f, { force: true });
        } catch { /* lo acaban de soltar */ }
        continue;
      }
      try {
        return await hacer();
      } finally {
        rmSync(f, { force: true });
      }
    }
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 400));
  }
}
