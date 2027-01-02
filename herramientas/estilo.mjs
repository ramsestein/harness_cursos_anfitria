/**
 * Lo que no rompe el curso, pero lo hace peor. Los avisos se miran uno a uno: o se
 * arreglan, o hay una razón para dejarlos.
 */
import { PIEZAS } from "./esquema.mjs";

/** Lo que delata un texto escrito sin pensar en quien lo lee. */
const MULETILLAS = [
  [/—|–/, "lleva una raya larga: usa coma, dos puntos o punto"],
  [/\b(sumérgete|adéntrate|embárcate|descubre el (fascinante|apasionante)|en el corazón de|viaje (apasionante|fascinante)|sin duda alguna|cabe (destacar|mencionar|señalar)|es importante (destacar|recordar|señalar) que|en conclusión|en definitiva|hoy en día|a lo largo de este (curso|capítulo)|en este (curso|capítulo) (aprenderemos|veremos|exploraremos)|no solo .{3,60}, sino( también)?|marca la diferencia|potencia(r|rá)? tu|empodera)\b/i, "suena a texto de relleno"],
  [/\b(recuerda que es fundamental|resulta (fundamental|esencial|crucial|imprescindible)|de vital importancia)\b/i, "suena a texto de relleno"],
  [/\b(usted|ustedes les|su domicilio social)\b/i, "el curso habla de tú"],
  [/\b(etc\.?|y\/o|\p{Ll}{3,}\/as?\b|\w+@s\b|\w+xs\b)/iu, "sin «etc.», «y/o», «/a» ni «@»: di la cosa o usa una palabra que valga para todos"],
];

export function revisarEstilo({ curso, capitulos, propias, textos, usa }, avisos, errores) {
  const aviso = (m) => void avisos.push(m);
  for (const [t, donde] of textos) {
    if (/^https?:/.test(t)) continue;
    const llano = t.replace(/`[^`]*`/g, "");
    for (const [mal, porque] of MULETILLAS) {
      const m = mal.exec(llano);
      if (m) (/—|–/.test(m[0]) ? errores : avisos).push(`${donde}: «${m[0]}» ${porque}`);
    }
    const larga = t.replace(/\*\*/g, "").split(/(?<=[.!?:])\s+|\n/).find((f) => f.split(/\s+/).length > 32);
    if (larga) aviso(`${donde}: una frase de ${larga.split(/\s+/).length} palabras. Pártela: «${larga.slice(0, 60)}…»`);
  }

  const cuenta = {};
  let pantallas = 0;
  for (const c of capitulos) {
    const suyas = c.paginas.flatMap((p) => p.pantallas);
    pantallas += suyas.length;
    const juegos = suyas.flatMap((s) => Object.keys(PIEZAS).filter((k) => s[k] != null && PIEZAS[k].juego));
    // Las piezas propias son cada una de su padre, salvo las que comparten guion con «usa»
    suyas.forEach((s, i) => { for (const j of Object.keys(PIEZAS).filter((k) => s[k] != null && PIEZAS[k].juego)) { const n = j === "propio" ? `propio ${s.propio.usa ?? `${c.nombre} ${i + 1}`}` : j; cuenta[n] = (cuenta[n] ?? 0) + 1; } });
    const donde = `${c.nombre}.yaml`;
    c.paginas.forEach((p, i) => p.pantallas.forEach((s, j) => s.propio && !s.propio.prueba && aviso(`${donde}: la pieza propia de paginas[${i + 1}].pantallas[${j + 1}] no lleva «prueba», y «probar» no puede jugarla. Ponla o juégala tú`)));
    if (new Set(juegos).size < 3) aviso(`${donde}: solo hay ${new Set(juegos).size} tipos de actividad distintos. Pon tres o más`);
    if (juegos.length < suyas.length * 0.35) aviso(`${donde}: ${juegos.length} actividades en ${suyas.length} pantallas. Demasiado leer: que lo haga la persona`);
    if (suyas.length < 9) aviso(`${donde}: solo tiene ${suyas.length} pantallas. Se queda corto`);
    c.paginas.forEach((p, i) => {
      let seguidas = 0;
      p.pantallas.forEach((s, j) => {
        const juego = Object.keys(PIEZAS).some((k) => s[k] != null && PIEZAS[k].juego);
        seguidas = juego ? 0 : seguidas + 1;
        if (seguidas === 4) aviso(`${donde} → paginas[${i + 1}].pantallas[${j + 1}]: cuatro pantallas seguidas sin nada que hacer`);
        const loose = `${s.titulo ?? ""} ${s.texto ?? ""}`.split(/\s+/).length;
        if (loose > 75 && !s.historia && !s.dialogo) aviso(`${donde} → paginas[${i + 1}].pantallas[${j + 1}]: ${loose} palabras de golpe. En una pantalla se leen 50`);
      });
    });
    const decide = [];
    const busca = (x) => {
      if (Array.isArray(x) && x.length > 1 && x.every((o) => typeof o?.texto === "string") && x.filter((o) => o.bien === true).length === 1) decide.push(x);
      if (x && typeof x === "object") Object.values(x).forEach(busca);
    };
    suyas.forEach((s) => [s.elegir, s.ronda, s.dialogo].forEach(busca));
    const cantan = decide.filter((o) => { const b = o.find((y) => y.bien === true).texto.length; return o.every((y) => y.bien === true || b > y.texto.length * 1.15); });
    if (cantan.length > Math.max(1, decide.length * 0.5)) aviso(`${donde}: en ${cantan.length} de ${decide.length} decisiones de pantalla la buena es la más larga. Iguala las opciones: «${cantan[0].find((y) => y.bien === true).texto.slice(0, 50)}»`);
    c.paginas.forEach((p, i) => p.pantallas.forEach((s, j) => {
      const a = s.adivina;
      if (!a) return;
      const paso = a.paso ?? 1, centro = a.min + Math.round((a.max - a.min) / 2 / paso) * paso;
      if (Math.abs(centro - a.valor) <= (a.margen ?? (a.max - a.min) * 0.08)) aviso(`${donde} → paginas[${i + 1}].pantallas[${j + 1}].adivina: el mando empieza en ${centro}, casi en la respuesta: se acierta sin moverlo. Cambia el máximo o el mínimo`);
    }));
  }
  for (const c of [...capitulos, ...(propias ? [{ nombre: "examen", preguntas: propias.preguntas }] : [])]) {
    const donde = `${c.nombre}.yaml`;
    // La respuesta buena no puede ser siempre la más larga
    const largas = c.preguntas.filter((q) => q.no.every((n) => q.si.length > n.length * 1.15)).length;
    const algo = c.preguntas.filter((q) => q.no.every((n) => q.si.length > n.length)).length;
    if (largas <= c.preguntas.length * 0.5 && algo > c.preguntas.length * 0.6) aviso(`${donde}: en ${algo} de ${c.preguntas.length} preguntas la buena es la más larga, aunque sea por poco. Alarga alguna mala`);
    // Cada test saca cuatro al azar: ninguna puede apoyarse en otra
    for (const q of c.preguntas) if (/^¿?(y|pero) (?!si\b)|^¿?(en|y en) ese caso|has dicho|la pregunta (de antes|anterior)|como (antes|en la anterior)/iu.test(q.p)) aviso(`${donde}: «${q.p.slice(0, 60)}» parece seguir a otra pregunta. Salen sueltas y al azar: cada una se tiene que entender sola`);
    if (largas > c.preguntas.length * 0.5) aviso(`${donde}: en ${largas} de ${c.preguntas.length} preguntas la buena es la más larga: se acierta sin saber. Iguala las opciones`);
    // Las respuestas de los tests se guardan: nadie tiene que contestar sobre su salud, su dinero o sus papeles
    const deTu = c.preguntas.filter((q) => /(?<!\p{L})(te|ti|tu|tus|contigo|tienes|estás|eres|quieres|puedes|haces|harías|ves|vas|debes|notas|recibes)(?!\p{L})/iu.test(q.p)).length;
    if (deTu > c.preguntas.length * 0.4) aviso(`${donde}: ${deTu} de ${c.preguntas.length} preguntas del test hablan de «tú», y sus respuestas se guardan. Si tocan salud, dinero, papeles, familia o miedo, que le pasen a un personaje`);
    const repetidas = c.preguntas.filter((q, i) => c.preguntas.findIndex((x) => x.p === q.p) !== i);
    if (repetidas.length) errores.push(`${donde}: pregunta repetida: «${repetidas[0].p}»`);
    for (const q of c.preguntas) if (new Set([q.si, ...q.no]).size !== q.no.length + 1) errores.push(`${donde}: opciones repetidas en «${q.p}»`);
    for (const q of c.preguntas) if (/todas las (anteriores|respuestas)|ninguna de las (anteriores|respuestas)|\ba y b\b/i.test([q.si, ...q.no].join("|"))) errores.push(`${donde}: «${q.p}» usa «todas/ninguna de las anteriores», y las opciones salen barajadas`);
  }
  // [Una carta mía, que queda mejor] son dos respuestas, no una: falta poner comillas
  const partidas = (x, donde) => {
    if (Array.isArray(x) && x.every((y) => typeof y === "string")) x.forEach((y, i) => i && /^\p{Ll}/u.test(y) && /^[¿¡«]?\p{Lu}\D*$/u.test(x[i - 1]) && !/^i\p{Lu}|^\S*[_\d]\S*$/u.test(y) && !/^\S*\p{Ll}\p{Lu}/u.test(x[i - 1]) && aviso(`${donde}: «${x[i - 1]}» y «${y}» son dos elementos de la lista. Si es una sola frase con coma, va entre comillas: "${x[i - 1]}, ${y}"`));
    else if (x && typeof x === "object") Object.values(x).forEach((y) => partidas(y, donde));
  };
  for (const c of capitulos) partidas([c.paginas, c.preguntas], `${c.nombre}.yaml`);
  if (propias) partidas(propias.preguntas, "examen.yaml");
  const juegos = Object.values(cuenta).reduce((a, b) => a + b, 0);
  for (const [k, n] of Object.entries(cuenta)) if (juegos > 12 && n > juegos * 0.3) aviso(`${n} de las ${juegos} actividades del curso son «${k}»: varía`);
  if (Object.keys(cuenta).length < 6 && capitulos.length > 2) aviso(`en todo el curso solo hay ${Object.keys(cuenta).length} tipos de actividad: ${Object.keys(cuenta).join(", ")}`);
  if (usa.fotos.size < capitulos.length) aviso(`${usa.fotos.size} fotos para ${capitulos.length} capítulos: mira si alguna de la fototeca viene a cuento`);
  if (!curso.portada.foto && !curso.portada.icono) errores.push("curso.yaml → portada: lleva «foto» o «icono»");
  if (!curso.fuentes.some((f) => f.url)) aviso("curso.yaml → fuentes: ninguna lleva dirección");
  return { cuenta, pantallas };
}
