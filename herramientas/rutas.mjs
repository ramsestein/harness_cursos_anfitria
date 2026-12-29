/** Dónde está cada cosa. Se puede cambiar con variables de entorno. */
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const HARNESS = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PIEZAS = join(HARNESS, "piezas");
/** Lo bajado de internet, que comparten todos los cursos. */
export const CACHE = process.env.CURSOS_CACHE ?? join(homedir(), ".cache", "harness-cursos");
/** El repositorio de la plataforma, donde se publican los cursos y están las fotos de la Fundación. */
export const PLATAFORMA = process.env.ANFITRIA_CURSOS ?? resolve(HARNESS, "..", "anfitria_cursos");
export const FOTOS_FUNDACION = join(PLATAFORMA, "cursos", "_fotos");
/** Fotos libres que valen para muchos cursos, con sus créditos. */
export const FOTOTECA = join(HARNESS, "fototeca");
