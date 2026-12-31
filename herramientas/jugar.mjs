/**
 * Juega sola una página entera con las respuestas buenas, y dice qué actividades no se
 * pueden terminar. Se ejecuta con la página ya abierta (ver probar.mjs).
 */
/** `solo`: una pieza nada más, para mirarla también en los otros idiomas. */
export async function jugar(pag, solo = null) {
  return pag.evaluate(async (solo) => {
    const { Curso } = window;
    const mal = [];
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const ver = (t) => Curso.texto(String(t), document.createElement("span")).textContent.replace(/\s+/g, " ").trim();
    const hasta = async (f, ms = 4000) => { const fin = performance.timeOrigin + performance.now() + ms; for (;;) { const x = f(); if (x) return x; if (Date.now() > fin) return null; await espera(15); } };
    /** El botón que dice eso y se puede tocar. */
    const toca = async (caja, t, donde = "button") => {
      const b = await hasta(() => [...caja.querySelectorAll(donde)].find((x) => !x.disabled && [...x.querySelectorAll(".lee"), x].some((y) => y.textContent.replace(/\s+/g, " ").trim() === ver(t))));
      if (!b) throw new Error(`no aparece «${ver(t).slice(0, 50)}»`);
      b.click();
      await espera(5);
      return b;
    };
    const sigue = async (caja) => { const b = await hasta(() => caja.querySelector(".principal:not(:disabled)")); if (!b) throw new Error("no sale el botón de seguir"); b.click(); await espera(5); };
    // Poner el valor por código no dice si una persona podría teclearlo
    const teclea = (h) => { if (!h.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true }))) throw new Error("la casilla no deja escribir con el teclado"); };
    const escribe = (h, v) => { if (h.tagName !== "SELECT") teclea(h); h.value = v; h.dispatchEvent(new Event("input")); h.dispatchEvent(new Event("change")); };

    const resuelve = {
      girar: (c) => c.querySelectorAll("button").forEach((b) => b.click()),
      elegir: (c, d) => toca(c, d.find((o) => o.bien).texto),
      async ronda(c, d) { for (const q of d) { await hasta(() => c.textContent.includes(ver(q.pregunta))); await toca(c, q.opciones.find((o) => o.bien).texto, ".opcion"); await sigue(c); } },
      async verdad(c, d) { for (let i = 0; i < d.frases.length; i++) { const f = await hasta(() => { const t = c.querySelector("figcaption")?.textContent.replace(/\s+/g, " ").trim(); return d.frases.find((x) => ver(x.frase) === t); }); await hasta(() => !c.querySelector(".va-si").disabled); c.querySelector(f.es ? ".va-si" : ".va-no").click(); await sigue(c); } },
      async clasificar(c, d) { for (let i = 0; i < d.cosas.length; i++) { const x = await hasta(() => { const f = c.querySelector("figure:not(.vuela) figcaption"); return f && d.cosas.find((y) => ver(y.texto) === f.textContent.replace(/\s+/g, " ").trim()); }); c.querySelectorAll(".zonas button")[x.va - 1].click(); await hasta(() => !c.querySelector(".vuela")); } },
      async ordenar(c, d) { for (const p of d.pasos) await toca(c, p.texto); },
      async emparejar(c, d) { const [a, b] = c.querySelectorAll(".emparejar > div"); for (const p of d) { await toca(a, p.a); await toca(b, p.b); } },
      async memoria(c, d) { for (const p of d) { const l = [...c.querySelectorAll(".naipe")].filter((n) => n.querySelector("small").textContent === p.texto && !n.classList.contains("vista")); l[0].click(); l[1].click(); await hasta(() => l[1].classList.contains("bien")); } },
      async recuerda(c, d) { c.querySelector(".principal").click(); await espera(20); for (const x of d.cosas) await toca(c, x.texto, ".cosa"); await sigue(c); },
      explorar: (c) => c.querySelectorAll(".plano button").forEach((b) => b.click()),
      async dialogo(c, d) { for (const t of d.turnos) { if (t.elige) { await toca(c, t.elige.find((o) => o.bien).texto, ".opcion"); await sigue(c); } else if (c.querySelector(".pie-charla .principal")) await sigue(c); } },
      async historia(c, d) {
        // El camino más corto a un buen final
        const cola = [[d.empieza, []]]; const vistas = new Set(); let camino;
        while (cola.length) { const [n, p] = cola.shift(); if (vistas.has(n)) continue; vistas.add(n); const e = d.escenas[n]; if (e.final === "bien") { camino = p; break; } for (const o of e.opciones ?? []) cola.push([o.va, [...p, o.texto]]); }
        if (!camino) throw new Error("no hay camino a un buen final");
        for (const t of camino) await toca(c, t, ".opcion");
      },
      encuentra: (c) => c.querySelectorAll(".marca").forEach((b) => b.click()),
      calcular: (c) => c.querySelectorAll("input").forEach((h) => { h.value = h.max; h.dispatchEvent(new Event("input")); }),
      async linea(c, d) { for (let i = 1; i < d.length; i++) await sigue(c); },
      async pasos(c, d) { for (let i = 1; i < d.length; i++) await sigue(c); },
      lista: (c) => c.querySelectorAll(".marcar").forEach((b) => b.click()),
      async plan(c, d) { c.querySelectorAll("input, textarea").forEach((h) => escribe(h, "Prueba de texto")); c.querySelectorAll(".chapa").forEach((b) => b.click()); await sigue(c); if (!c.querySelector(".hoja")?.textContent.includes(ver(d.titulo))) throw new Error("no sale el plan"); },
      ritmo(c, d) { const ya = performance.now.bind(performance); let t = ya(); performance.now = () => (t += 120000 / (d.min + d.max)); const b = c.querySelector(".pecho"); for (let i = 0; i < (d.golpes ?? 20) + 6; i++) b.click(); performance.now = ya; },
      async escribir(c, d) { for (const r of d) { await hasta(() => c.textContent.includes(ver(r.pregunta))); escribe(await hasta(() => c.querySelector("input:not(:disabled)")), r.vale[0]); await sigue(c); await sigue(c); } },
      frases: (c) => c.querySelectorAll(".altavoz").forEach((b) => b.click()),
      adivina: (c) => sigue(c),
      termometro: (c) => c.querySelectorAll(".nivel").forEach((b) => b.click()),
      async dinero(c, d) { for (const r of d) { let falta = Math.round((r.paga ? r.paga - r.precio : r.precio) * 100); await hasta(() => c.querySelector(".cajon")); for (const b of [...c.querySelectorAll(".cajon button")]) { const v = Number(/ v(\d+)/.exec(b.className)[1]); while (falta >= v) { b.click(); falta -= v; } } if (falta) throw new Error(`con las monedas que hay no se puede dar ${r.precio}`); await sigue(c); } },
      async movil(c, d) { for (const p of d.pasos) { await hasta(() => c.querySelector(".mision")?.textContent.includes(ver(p.pide))); const i = p.cosas.findIndex((x) => x.bien); const e = c.querySelectorAll(".contenido-app > *")[i]; if (p.cosas[i].tipo === "campo" && p.cosas[i].escribe) { escribe(e.querySelector("input"), p.cosas[i].escribe); e.querySelector(".ok").click(); } else e.click(); await sigue(c); } },
      async formulario(c, d) { const h = c.querySelectorAll(".campo :is(input, select)"); d.campos.forEach((x, i) => escribe(h[i], x.opciones ? String(x.correcta) : ver(x.vale[0]))); await sigue(c); },
      async sopa(c) { const l = Math.round(Math.sqrt(c.querySelectorAll(".sopa button").length)); if (l < 6) throw new Error("la sopa no se ha formado"); return "a mano"; },
      async codigo(c) { const r = await c.comprobarSolucion(); if (!r.solucion.bien) throw new Error(`la solución no pasa la comprobación. ${r.solucion.error ?? `Escribe: ${JSON.stringify(r.solucion.salida).slice(0, 200)}`}`); if (r.inicial.bien) throw new Error("el código de partida ya está bien: no hay nada que hacer"); return "a mano"; },
      async pelicula(c, d) {
        c.querySelector(".cartel").click();
        for (const [i, t] of d.tomas.entries()) {
          if (c.querySelector(".cuenta-toma").textContent.replace(/\s+/g, " ").trim() !== ver(t.dice)) throw new Error(`en la toma ${i + 1} no sale lo que se cuenta`);
          await espera(15);
          if (i < d.tomas.length - 1) c.querySelector(".mandos-cine > :nth-child(3)").click();
        }
        c.querySelector(".mandos-cine .principal").click();
      },
      async respirar(c) { c.querySelector(".principal").click(); await espera(30); if (!c.querySelector(".bola span").textContent) throw new Error("no empieza"); c.querySelector(".principal").click(); return "a mano"; },
      async propio(c, d) {
        await espera(150);
        if (c.innerHTML.length <= 20) throw new Error("está vacía");
        c.querySelectorAll("input:not([type=range], [type=checkbox], [type=radio], [readonly], :disabled), textarea:not([readonly], :disabled)").forEach(teclea);
        if (!d.prueba) return "a mano";
        // Va en un guion de la página, como el resto de su código
        const mio = { caja: c, textos: d.textos ?? {}, datos: d.datos, Curso, espera, toca: (t) => toca(c, t) };
        window.jugada = new Promise((listo, no) => { mio.listo = listo; mio.no = no; });
        window.conQue = mio;
        const g = document.createElement("script");
        g.textContent = `(({ caja, textos, datos, Curso, espera, toca, listo, no }) => { (async () => {${d.prueba}\n})().then(listo, no); })(window.conQue);`;
        document.head.append(g);
        await Promise.race([window.jugada, espera(8000).then(() => { throw new Error("su «prueba» no acaba"); })]);
      },
    };
    const pantallas = [...document.querySelectorAll(".pantalla")];
    for (const [i, p] of pantallas.entries()) {
      const c = p.querySelector(".pieza");
      if (!c?.datos || !resuelve[c.datos.pieza] || (solo && c.datos.pieza !== solo)) continue;
      window.irA(i);
      await espera(20);
      const [antes] = window.hechasDe();
      try {
        const como = await resuelve[c.datos.pieza](c, c.datos.dato);
        if (como === "a mano") continue;
        if (!(await hasta(() => window.hechasDe()[0] > antes, 5000))) throw new Error("se juega bien y no se da por hecha");
      } catch (e) {
        mal.push(`pantalla ${i + 1}, ${c.datos.pieza}: ${e.message}`);
      }
    }
    return mal;
  }, solo);
}
