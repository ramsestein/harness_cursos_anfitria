/* Motor de las páginas de un curso. Cada página trae sus datos en
   <script type="application/json" id="pagina"> (los pone herramientas/construir.mjs) y aquí
   se convierten en pantallas. Los textos fijos están en textos.js; el código, en codigo.js. */
(() => {
  "use strict";
  const P = JSON.parse(document.getElementById("pagina").textContent);
  const L = window.TEXTOS_CURSO[P.idioma];
  const RTL = document.documentElement.dir === "rtl";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const azar = (l) => l[Math.floor(Math.random() * l.length)];
  const espera = (ms) => new Promise((r) => setTimeout(r, quieto ? Math.min(ms, 60) : ms));

  // `x.onkeydown = (e) => e.key === "Enter" && …` devuelve false con las demás teclas, y el navegador
  // entiende que no quiere que se escriban. Aquí, para que una tecla no haga nada, hay que decirlo: e.preventDefault()
  for (const P of [HTMLElement.prototype, SVGElement.prototype]) for (const k of ["onkeydown", "onkeypress"]) {
    const de = Object.getOwnPropertyDescriptor(P, k);
    if (de?.set) Object.defineProperty(P, k, { ...de, set(f) { de.set.call(this, typeof f === "function" ? function (e) { f.call(this, e); } : f); } });
  }

  // ── Utilidades ──
  function crear(etiqueta, datos = {}, ...dentro) {
    const e = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(datos)) {
      if (v == null || v === false) continue;
      if (k in e && typeof v !== "string") e[k] = v;
      else if (k === "class") e.className = v;
      else if (["textContent", "innerHTML", "value", "className", "type"].includes(k)) e[k] = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...dentro.flat(Infinity).filter((x) => x != null && x !== false));
    return e;
  }
  const boton = (clase, al, ...dentro) => crear("button", { type: "button", class: clase, onclick: al }, ...dentro);
  function barajar(lista) {
    const l = [...lista];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }
  function barajarDistinto(lista) {
    let l = barajar(lista);
    for (let i = 0; i < 5 && l.every((x, k) => x === lista[k]); i++) l = barajar(lista);
    return l;
  }
  /** Repite la animación aunque ya se esté viendo. */
  function animar(e, clase) {
    e.classList.remove(clase);
    void e.offsetWidth;
    e.classList.add(clase);
  }
  const trazo = (d, clase = "") => {
    const c = crear("span", { class: `trazo ${clase}`, "aria-hidden": "true" });
    c.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    return c;
  };
  const TRAZOS = { bien: "M5 13l5 5L19 7", mal: "M6 6l12 12M18 6L6 18", voz: "M4 9v6h4l5 4V5L8 9H4M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12", callada: "M4 9v6h4l5 4V5L8 9H4M17 9.5l5 5M22 9.5l-5 5", ver: "M7 4.5v15l12-7.5z", pausa: "M8 5v14M16 5v14", antes: "M15 5l-7 7 7 7", luego: "M9 5l7 7-7 7", otra: "M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 9M4.5 4v5h5" };

  /** Una cifra con lo suyo («20 €», «9 %», «922 595 134») va entera en la misma línea. */
  const JUNTO = /(?<![\p{L}\d.,])(?:\+?\d{2,3}(?: \d{2,3}){1,4}|\d+(?:[.,]\d+)* (?:€|%|km|kg|cm|mm|ml|mg|g|m|l|h|min))(?![\p{L}\d])/gu;
  function llana(s, e) {
    let i = 0;
    for (const m of s.matchAll(JUNTO)) { e.append(s.slice(i, m.index), crear("span", { class: "junto" }, m[0])); i = m.index + m[0].length; }
    e.append(s.slice(i));
  }
  /** Texto con **negrita**, *cursiva*, `código`, [enlace](https://…) y líneas que empiezan por «- ». */
  function texto(t, donde = crear("p")) {
    const trozo = (s, e) => {
      let resto = s;
      while (resto) {
        const m = /\*\*(.+?)\*\*|\*([^\s*][^*]*?)\*|`([^`]+)`|\[([^\]]+)\]\(((?:https?:|tel:|mailto:)[^)\s]+)\)/.exec(resto);
        if (!m) return void llana(resto, e);
        llana(resto.slice(0, m.index), e);
        if (m[1]) trozo(m[1], e.appendChild(crear("strong")));
        else if (m[2]) trozo(m[2], e.appendChild(crear("em")));
        else if (m[3]) e.append(crear("code", { dir: "ltr" }, m[3]));
        else e.append(crear("a", { href: m[5], target: m[5].startsWith("http") ? "_blank" : null, rel: "noopener noreferrer" }, m[4]));
        resto = resto.slice(m.index + m[0].length);
      }
    };
    // En árabe, una frase que se queda en español va entera de izquierda a derecha: si no, el punto y las cifras saltan al otro lado
    const lado = (s, e) => (RTL && /\p{Script=Latin}{2}/u.test(s) && !/\p{Script=Arabic}/u.test(s) ? e.appendChild(crear("bdi", { dir: "ltr" })) : e);
    let lista = null;
    String(t).split("\n").forEach((linea, i, todas) => {
      if (/^\s*[-•] /.test(linea)) {
        lista ??= donde.appendChild(crear("ul", { class: "lista" }));
        return trozo(linea.replace(/^\s*[-•] /, ""), lado(linea, lista.appendChild(crear("li"))));
      }
      lista = null;
      if (i && !/^\s*[-•] /.test(todas[i - 1])) donde.append(crear("br"));
      trozo(linea, lado(linea, donde));
    });
    return donde;
  }
  const parrafo = (t, clase = "") => texto(t, crear(/(^|\n)\s*[-•] /.test(t) ? "div" : "p", { class: `lee ${clase}` }));
  const en = (t, etiqueta = "span", clase = "lee") => texto(t, crear(etiqueta, { class: clase }));
  const sinMarcas = (t) => String(t).replace(/\*\*|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/(^|\s)\*(\S[^*]*)\*/g, "$1$2");
  const icono = (src, clase = "") => (src ? crear("img", { src, alt: "", class: `icono ${clase}`, draggable: "false" }) : null);
  const imagen = (f, clase = "") => (f ? crear("img", { src: f.src, alt: f.alt ?? "", class: clase, draggable: "false" }) : null);
  const dibujo = (d, clase = "") => (d.foto ? imagen(d.foto, `fotito ${clase}`) : icono(d.icono, clase));
  const cara = (p, animo = "normal") => p.caras[animo] ?? p.caras.normal;
  // Como en los textos traducidos: en árabe, 1.500 y 64,20, que es lo de Marruecos y Argelia
  const CIFRAS = P.idioma === "ar" ? "ar-MA-u-nu-latn" : P.idioma;
  const num = (n, dec = 2) => new Intl.NumberFormat(CIFRAS, { maximumFractionDigits: dec, useGrouping: "always" }).format(n);
  const euros = (n) => new Intl.NumberFormat(CIFRAS, { useGrouping: "always", style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
  // «−20 °C» se lee de izquierda a derecha también en árabe; «16 ساعة», no
  const conUnidad = (n, unidad, texto) => {
    if (unidad === "€" && !texto) return euros(n);
    const t = `${texto ?? num(n)}${unidad ? ` ${unidad}` : ""}`;
    return RTL && !/\p{Script=Arabic}/u.test(t) ? `\u2066${t}\u2069` : t;
  };
  const llano = (s) => String(s).normalize("NFD").replace(/[\p{M}\p{Cf}]/gu, "").toLowerCase().replace(/[.,;:¿?¡!«»"'’]/g, "").replace(/\s+/g, " ").trim();

  // ── Voz: la del propio aparato. Apagada hasta que se enciende ──
  const Voz = {
    encendida: false,
    hay: "speechSynthesis" in window,
    turno: 0,
    para(idioma) {
      const voces = Voz.hay ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(idioma)) : [];
      const gusta = (v) => (/natural|neural|premium|enhanced|google|siri/i.test(v.name) ? 2 : 0) + (v.lang.replace("_", "-") === L.idiomaVoz ? 1 : 0) + (v.localService ? 0.5 : 0);
      return voces.sort((a, b) => gusta(b) - gusta(a))[0];
    },
    async lista() {
      if (!Voz.hay) return;
      for (let i = 0; i < 12 && !speechSynthesis.getVoices().length; i++) await new Promise((r) => setTimeout(r, 120));
    },
    callar() {
      Voz.turno++;
      if (Voz.hay) speechSynthesis.cancel();
      for (const e of document.querySelectorAll(".leyendo")) e.classList.remove("leyendo");
    },
    /** En un curso de idiomas, lo que se aprende lo lee una voz de esa lengua y el resto, la de la página. */
    porVoces(x) {
      const sale = [], suyo = new Set(P.lengua.textos), limpio = (t) => t.replace(/[\u200e\u200f\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
      const mete = (t, idioma) => {
        const u = sale.at(-1);
        if (!/[\p{L}\d]/u.test(t)) return u && (u.t += t.trim());
        if (u?.idioma === idioma) u.t += ` ${t.trim()}`;
        else sale.push({ t: t.trim(), idioma });
      };
      const frase = (t) => {
        if (suyo.has(limpio(t))) return mete(t, P.lengua.idioma);
        const latin = P.idioma === "ar" ? /([\p{Script=Latin}¿¡][\p{Script=Latin}\d\s,.;:¿?¡!'’-]*)/u : /(«[^»]*»)/;
        t.split(latin).forEach((p, i) => p && mete(p, i % 2 && (P.idioma === "ar" || suyo.has(limpio(p.slice(1, -1)))) ? P.lengua.idioma : P.idioma));
      };
      const anda = (n) => {
        if (n.nodeType === 3) return frase(n.data);
        if (n.nodeType !== 1 || n.getAttribute("aria-hidden") === "true" || getComputedStyle(n).display === "none") return;
        const t = n.innerText ?? n.textContent;
        if (n.dataset?.idioma) mete(t, n.dataset.idioma);
        else if (suyo.has(limpio(t))) mete(t, P.lengua.idioma);
        else n.childNodes.forEach(anda);
      };
      if (typeof x === "string") frase(sinMarcas(x));
      else if (x.dataset.dice) frase(x.dataset.dice);
      else anda(x);
      return sale;
    },
    /** Lee cada trozo y lo va marcando. Los trozos son textos o elementos. */
    decir(trozos, { idioma: pedido, lento = false, alAcabar } = {}) {
      const idioma = pedido ?? P.idioma;
      Voz.callar();
      const mio = Voz.turno;
      const cola = trozos.flatMap((x) => (P.lengua && !pedido ? Voz.porVoces(x).map((y) => ({ ...y, e: typeof x === "string" ? null : x })) : typeof x === "string" ? { t: sinMarcas(x), idioma } : { t: (x.dataset.dice ?? x.innerText ?? x.textContent).trim(), e: x, idioma: x.closest("[data-idioma]")?.dataset.idioma ?? idioma })).filter((x) => x.t);
      (function sigue() {
        const x = cola.shift();
        if (mio !== Voz.turno) return;
        if (!x) return alAcabar?.();
        const u = new SpeechSynthesisUtterance(x.t);
        const v = Voz.para(x.idioma);
        if (v) u.voice = v;
        u.lang = v?.lang ?? { es: "es-ES", en: "en-GB", fr: "fr-FR", ar: "ar-SA", de: "de-DE", it: "it-IT" }[x.idioma];
        u.rate = lento ? 0.55 : 0.95;
        u.onstart = () => x.e?.classList.add("leyendo");
        u.onend = u.onerror = () => {
          x.e?.classList.remove("leyendo");
          sigue();
        };
        speechSynthesis.speak(u);
      })();
    },
    leerPantalla() {
      if (!Voz.encendida) return;
      const p = pantallas[actual];
      Voz.decir([...p.querySelectorAll("h1, h2, h3, .lee")].filter((e) => e.offsetParent !== null && !e.closest("[aria-hidden=true]") && !e.parentElement.closest(".lee")));
    },
  };
  /** Lo que se contesta tras cada jugada: se ve, lo dice el lector de pantalla y, con la voz encendida, se oye. */
  function decir(donde, ...trozos) {
    donde.replaceChildren(...trozos.filter((t) => t !== "").flatMap((t, i, todos) => (typeof t !== "string" ? [t] : [...(typeof todos[i - 1] === "string" ? [" "] : []), texto(t, crear("span"))])));
    if (Voz.encendida) Voz.decir([donde]);
    requestAnimationFrame(() => {
      const r = donde.getBoundingClientRect();
      const caja = donde.closest(".pantallas")?.getBoundingClientRect();
      if (caja && r.bottom > caja.bottom) donde.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
    });
  }
  const respuesta = () => crear("p", { class: "respuesta", role: "status" });
  const fuerte = (t, clase = "") => crear("b", { class: clase }, `${t} `);
  const siNo = (bien) => fuerte(azar(bien ? L.bien : L.mal), bien ? "si" : "no");

  // ── El sol ──
  const GIROS = [-78, -46, -14, 18, 50, 82];
  function dibujarSol(clase) {
    const rayos = GIROS.map((g) => `<path class="rayo" d="M0 -138 C3 -152 2 -164 6 -180" stroke-width="21" transform="rotate(${g})"/>`);
    const caja = crear("div");
    caja.innerHTML = `<svg viewBox="-190 -195 380 205" class="${clase}" fill="none" stroke-linecap="round" aria-hidden="true"><path class="arco" d="M-100 0 C-96 -66 -52 -101 2 -100 C58 -99 97 -60 100 0" stroke-width="24"/>${rayos.join("")}</svg>`;
    return caja.firstChild;
  }
  const juegos = new Set();
  const hechos = new Set();
  function pintarSoles() {
    for (const sol of document.querySelectorAll(".sol-avance, .gran-sol")) {
      sol.querySelectorAll(".rayo").forEach((r, i) => r.classList.toggle("encendido", i < Math.floor((GIROS.length * hechos.size) / (juegos.size || 1))));
      sol.querySelector(".arco").classList.toggle("encendido", hechos.size === juegos.size);
    }
  }
  function terminar(juego) {
    if (!juegos.has(juego) || hechos.has(juego)) return;
    hechos.add(juego);
    lectura.textContent = L.completada(hechos.size, juegos.size);
    pintarSoles();
    animar(document.querySelector(".sol-avance"), "brinca");
    pintarMandos();
  }
  function confeti() {
    if (quieto) return;
    const lienzo = crear("canvas", { class: "confeti" });
    document.body.append(lienzo);
    const [w, h] = [(lienzo.width = innerWidth), (lienzo.height = innerHeight)];
    const c = lienzo.getContext("2d");
    const colores = ["#ffcf00", "#00afcc", "#d8232a", "#ffffff", "#19c3d9"];
    const papeles = Array.from({ length: 130 }, (_, i) => ({ x: w / 2, y: h * 0.55, vx: (Math.random() - 0.5) * w * 0.026, vy: -h * 0.012 - Math.random() * h * 0.018, giro: Math.random() * 6, color: colores[i % colores.length], lado: 7 + Math.random() * 8 }));
    const empieza = performance.now();
    requestAnimationFrame(function paso(ahora) {
      if (ahora - empieza > 3500) return lienzo.remove();
      c.clearRect(0, 0, w, h);
      for (const p of papeles) {
        p.x += p.vx; p.y += p.vy; p.vy += h * 0.0005; p.vx *= 0.985; p.giro += 0.15;
        c.save(); c.translate(p.x, p.y); c.rotate(p.giro); c.fillStyle = p.color; c.fillRect(-p.lado / 2, -p.lado / 4, p.lado, p.lado / 2); c.restore();
      }
      requestAnimationFrame(paso);
    });
  }

  // ── Fórmulas de las calculadoras: se leen aquí, sin eval ──
  const FUNCIONES = { min: Math.min, max: Math.max, abs: Math.abs, raiz: Math.sqrt, entero: Math.floor, redondea: Math.round, arriba: Math.ceil };
  function formula(f) {
    const fichas = f.match(/\d+(?:\.\d+)?|[a-z][a-z0-9]*|\*\*|<=|>=|==|!=|&&|\|\||[-+*/%()<>?:,!]/g) ?? [];
    let i = 0;
    const NIVELES = [["||"], ["&&"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"], ["**"]];
    const HACE = { "||": (a, b) => a || b, "&&": (a, b) => a && b, "==": (a, b) => a === b, "!=": (a, b) => a !== b, "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => (b ? a / b : 0), "%": (a, b) => a % b, "**": (a, b) => a ** b };
    const pide = (x) => { if (fichas[i++] !== x) throw new Error(`Fórmula: ${f}`); };
    function condicion() {
      const c = nivel(0);
      if (fichas[i] !== "?") return c;
      i++;
      const a = condicion();
      pide(":");
      const b = condicion();
      return (v) => (c(v) ? a(v) : b(v));
    }
    function nivel(n) {
      if (n === NIVELES.length) return suelto();
      let a = nivel(n + 1);
      while (NIVELES[n].includes(fichas[i])) {
        const [op, izq] = [fichas[i++], a];
        const der = nivel(n + 1);
        a = (v) => HACE[op](izq(v), der(v));
      }
      return a;
    }
    function suelto() {
      const x = fichas[i++];
      if (x === "(") { const a = condicion(); pide(")"); return a; }
      if (x === "-") { const a = suelto(); return (v) => -a(v); }
      if (x === "!") { const a = suelto(); return (v) => !a(v); }
      if (/^\d/.test(x)) return () => Number(x);
      if (fichas[i] === "(") {
        i++;
        const args = [];
        while (fichas[i] !== ")") { args.push(condicion()); if (fichas[i] === ",") i++; }
        i++;
        return (v) => FUNCIONES[x](...args.map((a) => a(v)));
      }
      return (v) => v[x];
    }
    const sale = condicion();
    if (i !== fichas.length) throw new Error(`Fórmula: ${f}`);
    return sale;
  }

  // ── Piezas: cada una recibe sus datos y un `fin` que se llama al completarla ──
  const piezas = {
    girar(cartas, fin) {
      const vistas = new Set();
      return crear("div", { class: `girar n${cartas.length}` }, cartas.map((c) => {
        const delante = crear("span", { class: "delante" }, dibujo(c), en(c.cara, "strong"));
        const detras = crear("span", { class: "detras", "aria-hidden": "true" }, c.titulo && en(c.titulo, "strong", ""), en(c.dorso, "span", ""));
        const b = boton("", () => {
          const vuelta = b.classList.toggle("girada");
          delante.setAttribute("aria-hidden", vuelta);
          detras.setAttribute("aria-hidden", !vuelta);
          if (vuelta && Voz.encendida) Voz.decir([detras]);
          if (vistas.add(b).size === cartas.length) fin();
        }, delante, detras);
        return b;
      }));
    },

    elegir(opciones, fin, alAcertar) {
      const dice = respuesta();
      let fallos = 0;
      const botones = barajar(opciones).map((o) => {
        const b = boton("opcion", () => {
          b.classList.add(o.bien ? "bien" : "mal");
          b.append(trazo(o.bien ? TRAZOS.bien : TRAZOS.mal));
          b.disabled = true;
          decir(dice, siNo(o.bien), o.porque);
          if (!o.bien) return void (fallos++, animar(b, "tiembla"));
          for (const x of botones) x.disabled = true;
          fin();
          alAcertar?.(!fallos);
        }, icono(o.icono), en(o.texto));
        return b;
      });
      return crear("div", { class: "elegir" }, botones, dice);
    },

    ronda(preguntas, fin) {
      const caja = crear("div", { class: "ronda" });
      let aLaPrimera = 0;
      const puntos = crear("div", { class: "puntitos", "aria-hidden": "true" }, preguntas.map(() => crear("i")));
      function poner(n) {
        const q = preguntas[n];
        const sigue = boton("principal", () => (n + 1 < preguntas.length ? poner(n + 1) : acabar()), n + 1 < preguntas.length ? L.siguiente : L.ver);
        sigue.hidden = true;
        caja.replaceChildren(puntos, crear("div", { class: "pregunta entra-suave" }, dibujo(q), en(q.pregunta, "h3")), piezas.elegir(q.opciones, () => undefined, (primera) => {
          if (primera) aLaPrimera++;
          puntos.children[n].className = primera ? "bien" : "regular";
          sigue.hidden = false;
          sigue.focus({ preventScroll: true });
          sigue.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
        }), sigue);
        if (n) Voz.leerPantalla();
      }
      function acabar() {
        caja.replaceChildren(puntos, crear("p", { class: "marcador" }, L.aciertos(aLaPrimera, preguntas.length)), aLaPrimera === preguntas.length ? crear("p", { class: "grande centro" }, L.pleno) : null, boton("suave", () => { aLaPrimera = 0; [...puntos.children].forEach((i) => (i.className = "")); poner(0); }, trazo(TRAZOS.otra), L.otraVez));
        fin();
      }
      poner(0);
      return caja;
    },

    verdad({ frases, etiquetas: suyas }, fin) {
      // Con etiquetas propias ninguna de las dos es «la mala»: van sin marca, sin aspa y sin verde ni rojo
      const etiquetas = suyas ?? [L.verdad, L.mentira];
      const cola = barajar(frases);
      const total = cola.length;
      let [aLaPrimera, ocupado] = [0, false];
      const mazo = crear("div", { class: "mazo" });
      const cuenta = crear("p", { class: "cuenta-mazo" });
      const dice = respuesta();
      const si = boton("va-si", () => contesta(true), suyas ? "" : trazo(TRAZOS.bien), etiquetas[0]);
      const no = boton("va-no", () => contesta(false), suyas ? "" : trazo(TRAZOS.mal), etiquetas[1]);
      const mandos = crear("div", { class: `si-no ${suyas ? "neutras" : ""}` }, si, no);
      const caja = crear("div", { class: "verdad" }, cuenta, mazo, mandos, dice);
      function sacar() {
        const f = cola[0];
        cuenta.textContent = f ? L.de(total - cola.length + 1, total) : "";
        if (!f) {
          mazo.replaceChildren(crear("p", { class: "marcador" }, L.aciertos(aLaPrimera, total)));
          mandos.remove();
          return fin();
        }
        const carta = crear("figure", { class: "llega" }, icono(f.icono), en(f.frase, "figcaption"));
        mazo.replaceChildren(...(cola.length > 1 ? [crear("i"), crear("i")] : []), carta);
        arrastrable(carta, { suelta: (dx) => (Math.abs(dx) > 70 ? contesta(dx > 0 === !RTL) : false), mueve: (dx) => { si.classList.toggle("encima", Math.abs(dx) > 70 && dx > 0 === !RTL); no.classList.toggle("encima", Math.abs(dx) > 70 && dx > 0 === RTL); } });
        if (cola.length < total) Voz.encendida && setTimeout(() => Voz.decir([carta.querySelector("figcaption")]), 2500);
      }
      function contesta(v) {
        if (ocupado || !cola.length) return false;
        ocupado = true;
        const f = cola[0];
        const bien = f.es === v;
        if (bien) aLaPrimera++;
        const carta = mazo.querySelector("figure");
        carta.classList.add(bien ? "bien" : "mal");
        carta.classList.remove("llega", "cogida");
        carta.style.transform = "";
        decir(dice, siNo(bien), fuerte(`${etiquetas[f.es ? 0 : 1]}.`), f.porque);
        si.classList.remove("encima"); no.classList.remove("encima");
        si.disabled = no.disabled = true;
        const sigue = boton("principal", () => { sigue.remove(); si.disabled = no.disabled = false; ocupado = false; cola.shift(); dice.replaceChildren(); sacar(); }, cola.length > 1 ? L.siguiente : L.ver);
        dice.after(sigue);
        sigue.focus({ preventScroll: true });
        return true;
      }
      sacar();
      return caja;
    },

    clasificar({ zonas, colores, cosas }, fin) {
      const cola = barajar(cosas);
      const total = cola.length;
      let [aLaPrimera, fallada, ocupado] = [0, false, false];
      const monton = crear("div", { class: "monton" });
      const dice = respuesta();
      const huecos = zonas.map((nombre, i) => {
        const cuenta = crear("span", { class: "cuenta" }, "0");
        const b = boton(colores ? `color-${colores[i]}` : "", () => soltar(i + 1), en(nombre), cuenta);
        return { nombre, b, cuenta, n: 0 };
      });
      const caja = crear("div", { class: "clasificar" }, monton, crear("div", { class: "zonas" }, huecos.map((z) => z.b)), dice);
      function sacar() {
        const c = cola[0];
        fallada = false;
        monton.classList.toggle("ultima", cola.length === 1);
        monton.classList.toggle("vacio", !c);
        if (!c) {
          monton.replaceChildren(crear("p", { class: "marcador" }, L.aciertos(aLaPrimera, total)));
          for (const z of huecos) z.b.disabled = true;
          decir(dice, aLaPrimera === total ? L.pleno : L.todoEnSuSitio);
          return fin();
        }
        const carta = crear("figure", { class: `llega ${c.icono || c.foto ? "" : "solo-texto"} ${sinMarcas(c.texto).length > 32 ? "largo" : ""}` }, dibujo(c), en(c.texto, "figcaption"));
        monton.replaceChildren(carta);
        const debajo = (ev) => huecos.findIndex((z) => { const r = z.b.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; });
        arrastrable(carta, { mueve: (dx, dy, ev) => huecos.forEach((z, i) => z.b.classList.toggle("encima", i === debajo(ev))), suelta: (dx, dy, ev) => { huecos.forEach((z) => z.b.classList.remove("encima")); const i = debajo(ev); return i >= 0 && soltar(i + 1); } });
      }
      function soltar(n) {
        const c = cola[0];
        if (!c || ocupado) return true;
        const carta = monton.querySelector("figure");
        if (c.va !== n) {
          fallada = true;
          carta.style.transform = "";
          animar(carta, "tiembla");
          decir(dice, siNo(false), c.porque ?? L.noVaAhi);
          return true;
        }
        if (!fallada) aLaPrimera++;
        const z = huecos[n - 1];
        z.cuenta.textContent = ++z.n;
        decir(dice, siNo(true), fuerte(sinMarcas(c.texto).replace(/[.:]$/, "") + ":"), `${z.nombre}. `, c.porque ?? "");
        const [a, b] = [carta.getBoundingClientRect(), z.b.getBoundingClientRect()];
        const ya = new DOMMatrix(getComputedStyle(carta).transform);
        ocupado = true;
        carta.classList.remove("llega", "tiembla");
        carta.classList.add("vuela");
        carta.style.transform = `translate(${ya.e + b.x + b.width / 2 - a.x - a.width / 2}px, ${ya.f + b.y + b.height / 2 - a.y - a.height / 2}px) scale(.25)`;
        setTimeout(() => { cola.shift(); ocupado = false; sacar(); }, quieto ? 0 : 340);
        return true;
      }
      sacar();
      return caja;
    },

    ordenar({ pasos, porque }, fin) {
      const dice = respuesta();
      dice.textContent = L.tocaPrimero;
      let n = 0;
      const lista = crear("ol", { class: "ordenar" });
      const filas = pasos.map((p, i) => {
        const b = boton("", () => {
          if (i !== n) return animar(b, "tiembla"), decir(dice, siNo(false), n ? L.antesOtro : L.noEsPrimero);
          b.classList.remove("tiembla");
          b.dataset.n = ++n;
          b.disabled = true;
          lista.insertBefore(li, lista.children[n - 1]);
          decir(dice, n < pasos.length ? L.yAhora : porque ?? L.enOrden);
          if (n === pasos.length) fin();
        }, icono(p.icono), en(p.texto));
        b.dataset.n = "";
        const li = crear("li", {}, b);
        return li;
      });
      lista.append(...barajarDistinto(filas));
      return crear("div", {}, lista, dice);
    },

    emparejar(parejas, fin) {
      const dice = respuesta();
      dice.textContent = L.tocaPareja;
      let [elegida, hechas] = [null, 0];
      const hacer = (lado) => (p, i) => {
        const b = boton("ficha", () => {
          if (!elegida || elegida.lado === lado) {
            elegida?.b.classList.remove("elegida");
            elegida = elegida?.b === b ? null : { b, i, lado };
            b.classList.toggle("elegida", !!elegida);
            return;
          }
          const otra = elegida;
          elegida = null;
          otra.b.classList.remove("elegida");
          if (otra.i !== i) return animar(b, "tiembla"), animar(otra.b, "tiembla"), decir(dice, siNo(false), L.noPareja);
          const color = `pareja${(hechas % 7) + 1}`;
          for (const x of [b, otra.b]) { x.disabled = true; x.classList.add("unida", color); }
          decir(dice, siNo(true), fuerte(sinMarcas(p.a)), "· ", p.b);
          if (++hechas === parejas.length) fin();
        }, lado === "a" ? icono(p.icono) : null, en(lado === "a" ? p.a : p.b));
        return b;
      };
      const [as, bs] = [parejas.map(hacer("a")), parejas.map(hacer("b"))];
      return crear("div", {}, crear("div", { class: "emparejar" }, crear("div", {}, barajar(as)), crear("div", {}, barajarDistinto(bs))), dice);
    },

    memoria(parejas, fin) {
      const dice = respuesta();
      dice.textContent = L.buscaParejas;
      let [vueltas, intentos, hechas, ocupado] = [[], 0, 0, false];
      const cartas = barajar([...parejas, ...parejas].map((p) => {
        const b = boton("naipe", async () => {
          if (ocupado || b.classList.contains("vista")) return;
          b.classList.add("vista");
          b.setAttribute("aria-label", p.texto);
          if (Voz.encendida) Voz.decir([p.texto]);
          vueltas.push({ b, p });
          if (vueltas.length < 2) return;
          intentos++;
          ocupado = true;
          const [x, y] = vueltas;
          vueltas = [];
          if (x.p === y.p) {
            await espera(350);
            x.b.classList.add("bien"); y.b.classList.add("bien");
            if (++hechas === parejas.length) { decir(dice, siNo(true), L.memoriaListo(intentos)); fin(); }
          } else {
            await espera(1100);
            for (const c of [x.b, y.b]) { c.classList.remove("vista"); c.setAttribute("aria-label", "?"); }
          }
          ocupado = false;
        }, crear("span", { class: "tapa" }, "?"), crear("span", { class: "cara" }, icono(p.icono), crear("small", {}, p.texto)));
        b.setAttribute("aria-label", "?");
        return b;
      }));
      return crear("div", {}, crear("div", { class: `memoria n${cartas.length}` }, cartas), dice);
    },

    recuerda({ cosas, intrusos, segundos = 5 + cosas.length * 2 }, fin) {
      const caja = crear("div", { class: "recuerda" });
      function mirar() {
        const barra = crear("div", { class: "tiempo" }, crear("i"));
        barra.firstChild.style.animationDuration = `${segundos}s`;
        let reloj = null;
        caja.replaceChildren(crear("p", { class: "lee centro" }, L.miraBien), rejilla(barajar(cosas)), barra, boton("principal", preguntar, L.yaLasTengo));
        // El tiempo corre cuando se ve
        caja.addEventListener("aparece", () => { animar(barra.firstChild, "corre"); clearTimeout(reloj); reloj = setTimeout(() => barra.isConnected && preguntar(), segundos * 1000); });
        if (caja.isConnected && !caja.closest("[hidden]")) caja.dispatchEvent(new Event("aparece"));
      }
      const rejilla = (l) => crear("div", { class: "cosas" }, l.map((c) => crear("div", { class: "cosa" }, icono(c.icono), en(c.texto))));
      function preguntar() {
        const marcadas = new Set();
        const dice = respuesta();
        const comprobar = boton("principal", () => {
          let bien = 0;
          for (const [c, b] of todas) {
            const estaba = cosas.includes(c);
            if (estaba && marcadas.has(c)) bien++;
            b.classList.add(estaba ? "bien" : marcadas.has(c) ? "mal" : "nada");
            b.disabled = true;
          }
          decir(dice, fuerte(azar(L.bien)), L.recordadas(bien, cosas.length));
          comprobar.replaceWith(boton("suave", mirar, trazo(TRAZOS.otra), L.otraVez));
          fin();
        }, L.comprobar);
        comprobar.disabled = true;
        const todas = barajar([...cosas, ...intrusos]).map((c) => {
          const b = boton("cosa", () => {
            if (marcadas.has(c)) marcadas.delete(c); else if (marcadas.size < cosas.length) marcadas.add(c); else return animar(b, "tiembla");
            b.classList.toggle("elegida", marcadas.has(c));
            b.setAttribute("aria-pressed", marcadas.has(c));
            comprobar.disabled = marcadas.size !== cosas.length;
            cuenta.textContent = L.de(marcadas.size, cosas.length);
          }, icono(c.icono), en(c.texto));
          return [c, b];
        });
        const cuenta = crear("p", { class: "centro" }, L.de(0, cosas.length));
        caja.replaceChildren(crear("h3", { class: "centro" }, L.cualesEstaban), crear("div", { class: "cosas" }, todas.map(([, b]) => b)), cuenta, comprobar, dice);
        Voz.leerPantalla();
      }
      mirar();
      return caja;
    },

    explorar({ foto, mapa, escena, puntos }, fin) {
      const cuenta = crear("div", { class: "cuenta", role: "status" }, crear("p", { class: "grande lee" }, L.tocaPuntos));
      const vistos = new Set();
      const botones = puntos.map((p, i) => {
        const b = boton(escena ? "mueble" : "punto", () => {
          for (const x of botones) x.setAttribute("aria-pressed", x === b);
          b.classList.add("visto");
          cuenta.replaceChildren(crear("h3", {}, texto(p.titulo, crear("span"))), parrafo(p.texto));
          if (Voz.encendida) Voz.decir([cuenta]);
          cuenta.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
          if (vistos.add(b).size === puntos.length) fin();
        }, p.icono ? icono(p.icono) : String(i + 1));
        b.style.left = `${p.x}%`;
        b.style.top = `${p.y}%`;
        b.setAttribute("aria-label", `${i + 1}: ${sinMarcas(p.titulo)}`);
        return b;
      });
      const plano = crear("div", { class: `plano ${escena ? `escena ${escena}` : ""} ${mapa ? "mapa" : ""}`, dir: "ltr" }, foto ? imagen(foto) : mapa ? crear("img", { src: mapa, alt: "" }) : null, botones);
      return crear("div", { class: "explorar" }, plano, cuenta);
    },

    dialogo({ con, lugar, turnos }, fin) {
      const charla = crear("div", { class: "charla", role: "log" });
      const pie = crear("div", { class: "pie-charla" });
      const retrato = crear("img", { class: "retrato", src: cara(con), alt: con.nombre });
      const caja = crear("div", { class: "dialogo" }, crear("div", { class: "quien" }, retrato, crear("strong", {}, con.nombre), lugar && crear("small", {}, lugar)), crear("div", { class: "conversacion" }, charla, pie));
      const animo = (a) => { if (a && con.caras[a]) { retrato.src = con.caras[a]; animar(retrato, "gesto"); } };
      function bocadillo(clase, t) {
        const b = parrafo(t, `bocadillo ${clase}`);
        charla.append(b);
        requestAnimationFrame(() => charla.scrollTo({ top: charla.scrollHeight, behavior: quieto ? "auto" : "smooth" }));
        if (Voz.encendida && charla.children.length > 1) Voz.decir([b]);
        return b;
      }
      function turno(n) {
        const t = turnos[n];
        pie.replaceChildren();
        if (!t) return pie.append(boton("suave", () => { charla.replaceChildren(); animo("normal"); turno(0); }, trazo(TRAZOS.otra), L.otraVez)), fin();
        const sigue = () => pie.replaceChildren(boton("principal", () => turno(n + 1), n + 1 < turnos.length ? L.siguiente : L.terminar));
        if (t.dice) return animo(t.animo ?? "normal"), bocadillo("ella", t.dice), turnos[n + 1]?.elige ? turno(n + 1) : sigue();
        if (t.yo) return bocadillo("yo", t.yo), sigue();
        if (t.cuenta) return bocadillo("cuenta", t.cuenta), sigue();
        pie.append(crear("p", { class: "que" }, L.elige), ...barajar(t.elige).map((o) => {
          const b = boton("opcion", () => {
            pie.replaceChildren();
            const mio = bocadillo("yo", o.texto);
            setTimeout(() => {
              animo(o.animo ?? (o.bien ? "contento" : "serio"));
              bocadillo("ella", o.responde);
              mio.classList.add(o.bien ? "bien" : "mal");
              if (o.porque) charla.append(parrafo(o.porque, `nota ${o.bien ? "bien" : "mal"}`));
              requestAnimationFrame(() => charla.scrollTo({ top: charla.scrollHeight, behavior: quieto ? "auto" : "smooth" }));
              if (o.bien) return sigue();
              // Sin la buena no se sigue: se puede volver a contestar
              pie.replaceChildren(boton("principal", () => { while (charla.lastChild !== mio) charla.lastChild.remove(); mio.remove(); turno(n); }, trazo(TRAZOS.otra), L.otraVez));
            }, quieto ? 0 : 500);
          }, en(o.texto));
          return b;
        }));
        requestAnimationFrame(() => { charla.scrollTo({ top: charla.scrollHeight }); pie.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" }); });
      }
      turno(0);
      return caja;
    },

    historia({ empieza, escenas }, fin) {
      const caja = crear("div", { class: "historia" });
      let pasos = 0;
      function ir(n) {
        const e = escenas[n];
        const dib = e.foto ? imagen(e.foto, "foto-historia") : e.personaje ? crear("img", { class: "retrato", src: cara(e.personaje, e.animo), alt: e.personaje.nombre }) : icono(e.icono, "enorme");
        caja.className = `pieza historia ${e.final ? `final ${e.final}` : ""}`;
        caja.replaceChildren(crear("div", { class: "vineta entra-suave" }, dib, crear("div", { class: "relato" }, e.final && crear("p", { class: "fin-historia" }, L.final[e.final]), e.titulo && en(e.titulo, "h3"), parrafo(e.texto))),
          e.final ? boton(["bien", "asi"].includes(e.final) ? "suave" : "principal", () => { pasos = 0; ir(empieza); }, trazo(TRAZOS.otra), L.volverEmpezar)
            : crear("div", { class: "elegir" }, e.pregunta ? en(e.pregunta, "p") : /[?؟]\s*$/.test(e.texto) ? null : crear("p", { class: "que" }, L.queHaces), barajar(e.opciones).map((o) => boton("opcion", () => ir(o.va), en(o.texto)))));
        if (pasos++) { Voz.leerPantalla(); caja.closest(".pantallas")?.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); }
        if (["bien", "asi"].includes(e.final)) fin();
      }
      ir(empieza);
      return caja;
    },

    encuentra({ documento, de, para, asunto, logo, que, parrafos }, fin) {
      const dice = respuesta();
      const marcas = [];
      const total = parrafos.flat().filter((t) => t.porque).length;
      const cuenta = crear("p", { class: "que" });
      const pinta = () => cuenta.replaceChildren(`${que ? L.encuentraQue(que, total) : L.encuentra(total)} `, crear("b", { class: "llevas" }, L.encontradas(marcas.filter((m) => m.disabled).length, total)));
      function hallada(b, t) {
        b.disabled = true;
        b.classList.add("hallada");
        pinta();
        if (marcas.every((m) => m.disabled)) { rendirse.remove(); fin(); return decir(dice, fuerte(L.encontradasTodas, "si"), t.porque); }
        decir(dice, siNo(true), t.porque);
      }
      const papel = crear("div", { class: `papel ${documento}` },
        crear("div", { class: "membrete" }, icono(logo), crear("div", {}, de && crear("p", {}, ["correo", "carta"].includes(documento) ? crear("small", {}, `${L.de_}: `) : "", en(de, "strong")), para && crear("p", {}, crear("small", {}, `${L.para_}: `), en(para)), asunto && crear("p", {}, crear("small", {}, `${L.asunto}: `), en(asunto)))),
        parrafos.map((trozos) => crear("p", { class: "lee" }, trozos.map((t) => {
          if (!t.porque) return texto(t.t, crear("span"));
          // No es un <button> porque tiene que poder partirse entre dos líneas
          const b = crear("span", { class: "marca", role: "button", tabindex: "0", onclick: () => !b.disabled && hallada(b, t), onkeydown: (ev) => ["Enter", " "].includes(ev.key) && (ev.preventDefault(), b.onclick()) }, texto(t.t, crear("span")));
          marcas.push(b);
          return b;
        }))));
      papel.onclick = (ev) => { if (!ev.target.closest(".marca") && marcas.some((m) => !m.disabled)) decir(dice, L.ahiNo); };
      const rendirse = boton("suave", () => {
        rendirse.remove();
        const explica = marcas.filter((m) => !m.disabled);
        for (const m of explica) { m.disabled = true; m.classList.add("hallada", "chivada"); }
        const porques = parrafos.flat().filter((t) => t.porque);
        dice.replaceChildren(crear("ul", { class: "lista" }, porques.map((t) => crear("li", {}, fuerte(sinMarcas(t.t) + ":"), texto(t.porque, crear("span"))))));
        pinta();
        fin();
      }, L.rendirse);
      pinta();
      return crear("div", { class: "encuentra" }, cuenta, papel, dice, rendirse);
    },

    calcular({ campos, resultados, mensajes = [] }, fin) {
      const v = Object.fromEntries(campos.map((c) => [c.id, c.valor]));
      const formato = { euros, porcentaje: (n) => `${num(n, 1)} %`, numero: (n) => num(n), anos: (n) => num(n, 1), horas: (n) => num(n, 1) };
      const cuentas = resultados.map((r) => ({ ...r, f: formula(r.formula) }));
      const avisos = mensajes.map((m) => ({ ...m, f: formula(m.si) }));
      const dice = crear("div", { class: "mensajes", role: "status" });
      const tocados = new Set();
      const salidas = cuentas.map((r) => crear("output", { class: `resultado ${r.grande ? "grande" : ""} ${r.color ?? "mar"}` }, en(r.nombre), crear("strong", { dir: "auto" })));
      function pinta() {
        cuentas.forEach((r, i) => (salidas[i].lastChild.textContent = Number.isFinite(r.f(v)) ? conUnidad(r.f(v), r.unidad, formato[r.formato ?? "numero"](r.f(v))) : "—"));
        const toca = avisos.find((m) => m.f(v));
        dice.replaceChildren(...(toca ? [parrafo(toca.texto, `nota ${toca.tono ?? ""}`)] : []));
      }
      const mandos = campos.map((c) => {
        const vale = crear("output", { dir: "auto" }, "");
        const barra = crear("input", { type: "range", min: String(c.min), max: String(c.max), step: String(c.paso ?? 1), "aria-label": sinMarcas(c.nombre) });
        barra.value = c.valor;
        const pon = () => {
          v[c.id] = Number(barra.value);
          vale.textContent = conUnidad(v[c.id], c.unidad);
          barra.style.setProperty("--lleno", `${(100 * (v[c.id] - c.min)) / (c.max - c.min)}%`);
        };
        pon();
        const mover = (d) => { barra.value = Number(barra.value) + d * (c.paso ?? 1); barra.dispatchEvent(new Event("input")); };
        barra.oninput = () => { pon(); pinta(); if (tocados.add(c.id).size >= Math.min(2, campos.length)) fin(); };
        return crear("div", { class: "campo" }, crear("div", { class: "nombre" }, icono(c.icono), en(c.nombre), vale), crear("div", { class: "barra" }, boton("menos", () => mover(-1), "−"), barra, boton("mas", () => mover(1), "+")));
      });
      pinta();
      return crear("div", { class: "calcular" }, crear("div", { class: "campos" }, mandos), crear("div", { class: "salidas" }, salidas, dice));
    },

    linea(hitos, fin) {
      const vistos = new Set([0]);
      const detalle = crear("div", { class: "hito", role: "status" });
      const botones = hitos.map((h, i) => boton("", () => ver(i), crear("i"), en(h.cuando)));
      const lista = crear("div", { class: "via" }, botones);
      function ver(i) {
        vistos.add(i);
        botones.forEach((b, k) => { b.setAttribute("aria-current", k === i); b.classList.toggle("vista", vistos.has(k)); });
        const h = hitos[i];
        const sigue = i + 1 < hitos.length ? boton("principal", () => ver(i + 1), L.siguiente) : null;
        detalle.replaceChildren(crear("div", { class: "hito-dentro entra-suave" }, h.foto ? imagen(h.foto, "foto-hito") : icono(h.icono, "enorme"), crear("div", {}, crear("p", { class: "cuando" }, h.cuando), en(h.titulo, "h3"), parrafo(h.texto), sigue)));
        if (vistos.size > 1) { Voz.leerPantalla(); botones[i].scrollIntoView({ block: "nearest", inline: "center", behavior: quieto ? "auto" : "smooth" }); }
        if (vistos.size === hitos.length) fin();
      }
      ver(0);
      return crear("div", { class: "linea" }, lista, detalle);
    },

    pasos(pasos, fin) {
      const caja = crear("div", { class: "pasos" });
      const puntos = crear("div", { class: "puntitos" }, pasos.map((_, i) => boton("", () => ver(i))));
      [...puntos.children].forEach((b, i) => b.setAttribute("aria-label", String(i + 1)));
      const dentro = crear("div", { class: "paso", role: "status" });
      let visto = 0;
      function ver(i) {
        const p = pasos[i];
        [...puntos.children].forEach((b, k) => (b.className = k === i ? "aqui" : k <= visto ? "bien" : ""));
        dentro.replaceChildren(crear("div", { class: `paso-dentro entra-suave ${p.foto || p.icono ? "" : "solo-texto"}` }, crear("span", { class: "numero" }, String(i + 1)), p.foto ? imagen(p.foto, "foto-hito") : icono(p.icono, "enorme"), crear("div", {}, en(p.titulo, "h3"), parrafo(p.texto))));
        flechas.replaceChildren(boton("suave", () => ver(i - 1), L.atras), i + 1 < pasos.length ? boton("principal", () => ver(i + 1), L.siguiente) : "");
        flechas.firstChild.style.visibility = i ? "" : "hidden";
        if (i > visto) { visto = i; [...puntos.children].forEach((b, k) => k < i && (b.className = "bien")); }
        if (dentro.isConnected && i) Voz.leerPantalla();
        if (visto === pasos.length - 1) fin();
      }
      const flechas = crear("div", { class: "flechas" });
      caja.append(dentro, puntos, flechas);
      ver(0);
      return caja;
    },

    lista({ cosas, que, cuantas = cosas.length, alAcabar }, fin) {
      const dice = respuesta();
      const marcadas = new Set();
      const barra = crear("div", { class: "tiempo fija" }, crear("i"));
      return crear("div", { class: "lista-marcar" }, crear("p", { class: "que lee" }, que ?? L.marca), cosas.map((c, i) => {
        const b = boton("marcar", () => {
          if (marcadas.has(i)) marcadas.delete(i); else marcadas.add(i);
          b.setAttribute("aria-pressed", marcadas.has(i));
          barra.firstChild.style.width = `${Math.min(100, (100 * marcadas.size) / cuantas)}%`;
          if (marcadas.size >= Math.ceil(cuantas / 2)) fin();
          if (marcadas.size === cuantas) decir(dice, fuerte(cuantas < cosas.length ? L.hecho : L.todasMarcadas, "si"), alAcabar ?? "");
        }, crear("span", { class: "caja" }, trazo(TRAZOS.bien)), en(c));
        b.setAttribute("aria-pressed", "false");
        return b;
      }), barra, dice);
    },

    plan({ titulo, campos, aviso }, fin) {
      const caja = crear("div", { class: "plan" });
      const dado = campos.map(() => "");
      function editar() {
        const ver = boton("principal", () => { mostrar(); fin(); }, L.verPlan);
        const mira = () => (ver.disabled = !dado.some((x) => x.trim()));
        caja.replaceChildren(crear("p", { class: "pequeno" }, L.noSeGuarda), ...campos.map((c, i) => {
          if (c.opciones) {
            const botones = c.opciones.map((o) => {
              const b = boton("chapa", () => { const l = new Set(dado[i] ? dado[i].split(" · ") : []); if (l.has(o)) l.delete(o); else l.add(o); dado[i] = [...l].join(" · "); b.setAttribute("aria-pressed", l.has(o)); mira(); }, en(o));
              b.setAttribute("aria-pressed", dado[i].split(" · ").includes(o));
              return b;
            });
            return crear("div", { class: "campo" }, crear("div", { class: "nombre" }, icono(c.icono), en(c.pregunta)), crear("div", { class: "chapas" }, botones));
          }
          const caja2 = crear(c.largo ? "textarea" : "input", { placeholder: c.ejemplo ?? L.escribe, rows: c.largo ? "3" : null, dir: "auto" });
          caja2.value = dado[i];
          caja2.oninput = () => { dado[i] = caja2.value; mira(); };
          return crear("label", { class: "campo" }, crear("div", { class: "nombre" }, icono(c.icono), en(c.pregunta)), caja2);
        }), ver);
        mira();
      }
      function mostrar() {
        const texto2 = () => [titulo, "", ...campos.flatMap((c, i) => (dado[i].trim() ? [sinMarcas(c.pregunta), dado[i].trim(), ""] : []))].join("\n");
        const copiar = boton("suave", async () => {
          const t = texto2();
          try { await navigator.clipboard.writeText(t); } catch {
            const a = crear("textarea", {}); a.value = t; document.body.append(a); a.select(); document.execCommand("copy"); a.remove();
          }
          copiar.textContent = L.copiado;
        }, L.copiar);
        caja.replaceChildren(crear("div", { class: "hoja" }, en(titulo, "h3"), campos.map((c, i) => dado[i].trim() && crear("div", { class: "dato" }, en(c.pregunta, "p", "lee pregunta-plan"), crear("p", { class: "lee", dir: "auto" }, dado[i].trim())))), aviso && parrafo(aviso, "nota ojo"), crear("div", { class: "flechas" }, boton("suave", editar, L.cambiar), copiar, boton("principal", () => { document.body.classList.add("solo-plan"); addEventListener("afterprint", () => document.body.classList.remove("solo-plan"), { once: true }); window.print(); }, L.imprimir)));
        Voz.leerPantalla();
      }
      editar();
      return caja;
    },

    /** Un vídeo dibujado: las tomas pasan solas, con lo que se cuenta debajo, y leído si la voz está encendida. */
    pelicula({ tomas }, fin) {
      const dura = tomas.map((t) => Math.max(4000, 1500 + sinMarcas(t.dice).length * 62));
      const reloj = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, "0")}`;
      const plano = crear("div", { class: "toma" });
      const cuenta = crear("p", { class: "cuenta-toma", role: "status" });
      const tramos = tomas.map(() => crear("i", {}, crear("b")));
      const lugar = crear("small", { class: "junto" });
      const mandoDe = (clase, nombre, al, dibujo) => { const b = boton(clase, al, trazo(TRAZOS[dibujo])); b.setAttribute("aria-label", nombre); b.title = nombre; return b; };
      const marcha = mandoDe("principal", L.verVideo, () => (cuerda ? (parar(), caja.classList.add("parada")) : seguir()), "ver");
      const cartel = boton("cartel", () => seguir(), crear("span", {}, trazo(TRAZOS.ver)), crear("strong", {}, `${L.verVideo} · ${reloj(dura.reduce((a, b) => a + b))}`));
      let [n, va, hablando, cuerda, donde] = [0, 0, false, 0, new Map()];

      // Muchos iguales, juntos y sin pisarse: cada uno gira 137,5 grados sobre el anterior, como las pipas de un girasol.
      const colonia = (dibujo, cuantos) => crear("span", { class: "colonia", style: `--ancho:${94 / Math.max(1, Math.sqrt(cuantos) * 1.08)}%` }, Array.from({ length: cuantos }, (_, i) => {
        const [lejos, giro] = [cuantos > 1 ? 44 * Math.sqrt((i + .5) / cuantos) : 0, i * 2.39996];
        const uno = icono(dibujo);
        uno.style.cssText = `left:${50 + lejos * Math.cos(giro)}%;top:${50 + lejos * Math.sin(giro)}%;animation-delay:${Math.round((900 * i) / cuantos)}ms`;
        return uno;
      }));

      // Una salpicadura. Con la luz encendida casi no se ve; en una toma «oscuro», brilla.
      const mancha = (i) => {
        const gotas = [[50, 50, 27], [28, 37, 13], [72, 34, 15], [70, 70, 17], [33, 72, 14], [50, 24, 12], [12, 58, 6], [90, 54, 7], [55, 91, 6], [22, 14, 5], [84, 14, 5]];
        const de = (que, at, dentro = []) => { const e = document.createElementNS("http://www.w3.org/2000/svg", que); for (const k in at) e.setAttribute(k, at[k]); e.append(...dentro); return e; };
        const dibujo = de("svg", { viewBox: "0 0 100 100", class: "icono mancha" }, gotas.map(([cx, cy, r]) => de("circle", { cx, cy, r })));
        dibujo.style.rotate = `${i * 77}deg`;
        return dibujo;
      };

      function pintar() {
        const t = tomas[n];
        const antes = donde;
        donde = new Map();
        const nueva = crear("div", { class: `toma escena ${t.escena}${t.oscuro ? " oscuras" : ""}`, dir: "ltr", "aria-hidden": "true" },
          t.hora && crear("span", { class: "hora" }, t.hora),
          t.norma && crear("span", { class: "norma", dir: "auto" }, texto(t.norma, crear("span"))),
          t.titulo && crear("strong", { class: "titular", dir: "auto" }, texto(t.titulo, crear("span"))),
          (t.sale ?? []).map((x, i) => {
            const e = crear("figure", { class: `${x.personaje ? "alguien" : "algo"} ${x.entra ? `entra-${x.entra}` : ""} ${x.mueve ? `mueve-${x.mueve}` : ""} ${x.x > 55 ? "a-la-derecha" : ""}` }, x.personaje ? crear("img", { src: cara(x.personaje, x.animo), alt: "" }) : x.mancha ? mancha(i) : x.cuantos ? colonia(x.icono, x.cuantos) : icono(x.icono), x.globo && crear("figcaption", { dir: "auto" }, texto(x.globo, crear("span"))));
            const quien = x.personaje?.nombre ?? `${x.icono ?? "mancha"} ${i}`;
            e.style.cssText = `--tam:${x.tam ?? 1};${x.y == null ? "" : `--y:${x.y}%;`}--x:${antes.get(quien) ?? x.x}%`;
            donde.set(quien, x.x);
            if (antes.has(quien) && !quieto) requestAnimationFrame(() => requestAnimationFrame(() => e.style.setProperty("--x", `${x.x}%`)));
            else e.style.setProperty("--x", `${x.x}%`);
            return e;
          }));
        caja.querySelector(".toma").replaceWith(nueva);
        texto(t.dice, (cuenta.replaceChildren(), cuenta));
        lugar.textContent = L.de(n + 1, tomas.length);
        tramos.forEach((x, i) => (x.firstChild.style.width = i < n ? "100%" : "0"));
        va = 0;
      }
      function ir(a) {
        n = Math.max(0, Math.min(tomas.length - 1, a));
        caja.classList.remove("quieta", "parada");
        pintar();
        if (cuerda) hablar();
        if (n === tomas.length - 1) fin();
      }
      const hablar = () => {
        if (!Voz.encendida) return;
        hablando = true;
        Voz.decir([tomas[n].titulo, tomas[n].dice].filter(Boolean), { alAcabar: () => (hablando = false) });
      };
      const dibujar = (d, nombre) => { marcha.replaceChildren(trazo(TRAZOS[d])); marcha.setAttribute("aria-label", nombre); marcha.title = nombre; };
      function seguir() {
        const acabada = n === tomas.length - 1 && va >= dura[n];
        clearInterval(cuerda);
        cuerda = setInterval(paso, 100);
        dibujar("pausa", L.pausar);
        if (acabada) ir(0);
        else { caja.classList.remove("quieta", "parada"); hablar(); }
      }
      function parar() {
        clearInterval(cuerda);
        cuerda = 0;
        if (hablando && Voz.encendida) Voz.callar();
        hablando = false;
        dibujar("ver", L.verVideo);
      }
      function paso() {
        if (!caja.offsetParent) return parar(); // ha cambiado de pantalla
        va += 100;
        tramos[n].firstChild.style.width = `${Math.min(100, (100 * va) / dura[n])}%`;
        if (va < dura[n] || (Voz.encendida && hablando && va < dura[n] * 3)) return;
        if (n < tomas.length - 1) ir(n + 1);
        else { parar(); caja.classList.add("quieta"); }
      }
      const caja = crear("div", { class: "pelicula quieta" },
        crear("div", { class: "pantalla-cine" }, plano, cartel), cuenta,
        crear("div", { class: "mandos-cine" }, mandoDe("suave", L.tomaAnterior, () => ir(n - 1), "antes"), marcha, mandoDe("suave", L.tomaSiguiente, () => ir(n + 1), "luego"), crear("span", { class: "tramos-cine", "aria-hidden": "true" }, tramos), lugar),
        crear("details", { class: "guion" }, crear("summary", {}, L.loQueSeCuenta), crear("ol", {}, tomas.map((t) => crear("li", {}, t.hora && crear("b", {}, `${t.hora} `), texto(t.dice, crear("span")), t.norma && crear("small", {}, ` (${sinMarcas(t.norma)})`), (t.sale ?? []).filter((x) => x.globo).map((x) => crear("p", {}, x.personaje && crear("b", {}, `${x.personaje.nombre}: `), `«${sinMarcas(x.globo)}»`)))))));
      pintar();
      return caja;
    },

    respirar({ coge, aguanta = 0, suelta, espera: pausa = 0, vueltas = 5, alAcabar }, fin) {
      const fases = [["coge", coge], ["aguanta", aguanta], ["suelta", suelta], ["espera", pausa]].filter(([, s]) => s);
      const bola = crear("div", { class: "bola" }, crear("strong", {}, L.empezar), crear("span", {}));
      const cuenta = crear("p", { class: "centro" }, "");
      let turno = 0;
      const mando = boton("principal", () => (turno % 2 ? parar() : correr()), L.empezar);
      const parar = () => { turno++; bola.style.transform = ""; bola.firstChild.textContent = L.empezar; bola.lastChild.textContent = ""; mando.textContent = L.empezar; cuenta.textContent = ""; };
      async function correr() {
        const mio = ++turno;
        mando.textContent = L.parar;
        for (let v = 1; v <= vueltas; v++) {
          cuenta.textContent = L.vuelta(v, vueltas);
          for (const [f, s] of fases) {
            bola.firstChild.textContent = L.respira[f];
            if (Voz.encendida) Voz.decir([L.respira[f]]);
            bola.style.transitionDuration = `${s}s`;
            if (f === "coge") bola.style.transform = "scale(1.7)";
            if (f === "suelta") bola.style.transform = "scale(1)";
            for (let q = s; q > 0; q--) { bola.lastChild.textContent = String(q); await new Promise((r) => setTimeout(r, 1000)); if (turno !== mio) return; }
          }
          if (v >= Math.min(3, vueltas)) fin();
        }
        parar();
        cuenta.replaceChildren(...(alAcabar ? [parrafo(alAcabar)] : [L.hecho]));
      }
      return crear("div", { class: "respirar" }, crear("div", { class: "aire" }, bola), cuenta, mando);
    },

    ritmo({ min, max, golpes = 20, icono: ic, alAcabar }, fin) {
      const dice = respuesta();
      const marca = crear("strong", { class: "ppm" }, "—");
      const aguja = crear("i");
      const dial = crear("div", { class: "dial" }, crear("span", { class: "zona" }), aguja);
      const [de, a] = [min * 0.5, max * 1.5];
      dial.firstChild.style.insetInlineStart = `${(100 * (min - de)) / (a - de)}%`;
      dial.firstChild.style.width = `${(100 * (max - min)) / (a - de)}%`;
      let [tiempos, buenos, audio, metronomo] = [[], 0, null, null];
      const pecho = boton("pecho", () => {
        animar(pecho, "late");
        const t = performance.now();
        if (tiempos.length && t - tiempos.at(-1) > 2500) { tiempos = []; buenos = 0; }
        tiempos.push(t);
        tiempos = tiempos.slice(-8);
        if (tiempos.length < 4) return;
        const ppm = (60000 * (tiempos.length - 1)) / (tiempos.at(-1) - tiempos[0]);
        marca.textContent = `${Math.round(ppm)} ${L.porMinuto}`;
        aguja.style.insetInlineStart = `${Math.max(0, Math.min(100, (100 * (ppm - de)) / (a - de)))}%`;
        const bien = ppm >= min && ppm <= max;
        buenos = bien ? buenos + 1 : Math.max(0, buenos - 1);
        dice.textContent = bien ? `${L.buenRitmo} ${Math.min(buenos, golpes)}/${golpes}` : ppm < min ? L.masRapido : L.masLento;
        if (buenos >= golpes) { decir(dice, fuerte(L.buenRitmo, "si"), alAcabar ?? ""); fin(); }
      }, icono(ic), crear("span", {}, L.golpea));
      const oir = boton("suave", () => {
        if (metronomo) { clearInterval(metronomo); metronomo = null; return void (oir.textContent = L.escucharRitmo); }
        audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
        oir.textContent = L.parar;
        metronomo = setInterval(() => {
          if (oir.closest("[hidden]")) return void oir.onclick();
          const [o, g] = [audio.createOscillator(), audio.createGain()];
          o.frequency.value = 880; g.gain.setValueAtTime(0.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.08);
          o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.09);
          animar(pecho, "pista");
        }, 120000 / (min + max));
      }, L.escucharRitmo);
      return crear("div", { class: "ritmo" }, marca, dial, pecho, oir, dice);
    },

    escribir(retos, fin) {
      const caja = crear("div", { class: "escribir" });
      let bien = 0;
      function poner(n) {
        const r = retos[n];
        const dice = respuesta();
        const vale = r.exacto ? (t) => r.vale.some((x) => x.trim() === t.trim().replace(/\s+/g, " ")) : (t) => r.vale.some((x) => llano(x) === llano(t));
        const hueco = crear("input", { type: "text", "aria-label": L.escribeRespuesta, autocomplete: "off", autocapitalize: "none", spellcheck: "false", dir: "auto", size: String(Math.max(6, Math.min(24, r.vale[0].length + 2))) });
        const seguir2 = (acertada) => {
          hueco.disabled = true;
          mandos.replaceChildren(boton("principal", () => (n + 1 < retos.length ? poner(n + 1) : acabar()), n + 1 < retos.length ? L.siguiente : L.ver));
          if (acertada) bien++;
          mandos.firstChild.focus({ preventScroll: true });
        };
        let fallos = 0;
        const comprobar = () => {
          if (!hueco.value.trim()) return hueco.focus();
          if (vale(hueco.value)) { hueco.className = "bien"; decir(dice, siNo(true), r.porque ?? ""); return seguir2(!fallos); }
          fallos++;
          hueco.className = "mal"; animar(hueco, "tiembla");
          decir(dice, siNo(false), r.pista && fallos === 1 ? `${L.pista}: ${r.pista}` : L.casi);
          if (fallos >= 2 && mandos.children.length === 1) mandos.append(boton("suave", () => { hueco.value = r.vale[0]; decir(dice, `${L.eraEsta} **${r.vale[0]}**. `, r.porque ?? ""); seguir2(false); }, L.verRespuesta));
        };
        hueco.onkeydown = (e) => e.key === "Enter" && !hueco.disabled && comprobar();
        const mandos = crear("div", { class: "flechas" }, boton("principal", comprobar, L.comprobar));
        const frase = r.antes || r.despues ? crear("p", { class: "frase", "data-idioma": r.idioma ?? "es", dir: r.idioma === "ar" ? "rtl" : "ltr" }, r.antes ?? "", " ", hueco, " ", r.despues ?? "") : crear("p", { class: "frase" }, hueco);
        caja.replaceChildren(crear("p", { class: "cuenta-mazo" }, L.de(n + 1, retos.length)), crear("div", { class: "pregunta entra-suave" }, icono(r.icono), en(r.pregunta, "h3")), frase, mandos, dice);
        if (n) Voz.leerPantalla();
      }
      function acabar() {
        caja.replaceChildren(crear("p", { class: "marcador" }, L.aciertos(bien, retos.length)), boton("suave", () => { bien = 0; poner(0); }, trazo(TRAZOS.otra), L.otraVez));
        fin();
      }
      poner(0);
      return caja;
    },

    frases({ idioma, frases }, fin) {
      const oidas = new Set();
      const dice = respuesta();
      const oir = async (f, lento, i) => {
        await Voz.lista();
        if (!Voz.para(idioma)) decir(dice, L.sinVozEn[idioma]);
        else Voz.decir([f.suena ?? f.frase], { idioma, lento });
        if (oidas.add(i).size === frases.length) fin();
      };
      return crear("div", { class: "frases" }, frases.map((f, i) => {
        const d = boton("altavoz", () => (oir(f, false, i), fila.classList.add("oida")), trazo(TRAZOS.voz));
        d.setAttribute("aria-label", `${L.escuchar}: ${f.frase}`);
        const lento = boton("lento", () => (oir(f, true, i), fila.classList.add("oida")), L.despacio);
        const fila = crear("div", { class: "frase-fila" }, d, icono(f.icono), crear("div", {}, crear("p", { class: "dicho", lang: idioma, dir: idioma === "ar" ? "rtl" : "ltr", "data-idioma": idioma }, f.frase), en(f.significa, "p", "significa")), lento);
        return fila;
      }), dice);
    },

    adivina({ pregunta, min, max, paso = 1, valor, unidad = "", margen = (max - min) * 0.08, porque }, fin) {
      const pon = (n) => conUnidad(n, unidad);
      const dice = respuesta();
      const barra = crear("input", { type: "range", min: String(min), max: String(max), step: String(paso), "aria-label": sinMarcas(pregunta) });
      barra.value = min + Math.round((max - min) / 2 / paso) * paso;
      const marca = crear("output", { class: "apuesta" }, pon(Number(barra.value)));
      const lleno = () => barra.style.setProperty("--lleno", `${(100 * (barra.value - min)) / (max - min)}%`);
      lleno();
      barra.oninput = () => { marca.textContent = pon(Number(barra.value)); lleno(); };
      const pista = crear("div", { class: "barra" }, barra);
      const vale = boton("principal", () => {
        const dif = Math.abs(Number(barra.value) - valor);
        const como = dif <= paso / 2 ? L.clavado : dif <= margen ? L.cerca : L.lejos;
        barra.disabled = true;
        const bandera = crear("span", { class: "bandera" }, pon(valor));
        bandera.style.insetInlineStart = `calc(1.1rem + (100% - 2.2rem) * ${(valor - min) / (max - min)})`;
        pista.append(bandera);
        // Junto a un borde, la bandera se arrima para que no se corte
        const [b, p] = [bandera.getBoundingClientRect(), pista.getBoundingClientRect()];
        const sobra = Math.max(p.left - b.left, 0) - Math.max(b.right - p.right, 0);
        if (sobra) bandera.style.translate = `${sobra}px`;
        vale.remove();
        decir(dice, fuerte(como, dif <= margen ? "si" : "no"), `${L.es} **${pon(valor)}**. `, porque);
        fin();
      }, L.esMi);
      return crear("div", { class: "adivina" }, en(pregunta, "h3"), marca, pista, vale, dice);
    },

    termometro({ pregunta, niveles }, fin) {
      const vistos = new Set();
      const dice = crear("div", { class: "cuenta", role: "status" }, crear("p", { class: "grande lee" }, pregunta ?? L.mueveTermometro));
      const botones = niveles.map((n, i) => {
        const b = boton(`nivel color-${n.color}`, () => {
          botones.forEach((x, k) => { x.classList.toggle("lleno", k <= i); x.setAttribute("aria-pressed", k === i); });
          dice.replaceChildren(crear("div", { class: "entra-suave" }, icono(n.icono, "enorme"), en(n.nombre, "h3"), parrafo(n.texto)));
          dice.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
          if (Voz.encendida) Voz.decir([dice]);
          if (vistos.add(i).size === niveles.length) fin();
        }, en(n.nombre));
        return b;
      });
      return crear("div", { class: "termometro" }, crear("div", { class: "tubo" }, [...botones].reverse()), dice);
    },

    dinero(retos, fin) {
      const PIEZAS_ = [500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
      const caja = crear("div", { class: "dinero" });
      const c = (n) => Math.round(n * 100);
      function poner(n) {
        const r = retos[n];
        const pide = r.paga ? c(r.paga) - c(r.precio) : c(r.precio);
        const puestas = [];
        const dice = respuesta();
        const mesa = crear("div", { class: "mesa" });
        const total = crear("p", { class: "marcador" });
        const suma = () => puestas.reduce((s, x) => s + c(x), 0);
        const sirve = PIEZAS_.filter((x) => c(x) <= Math.max(pide * 2, 500) && (pide % 5 ? true : x >= 0.05) && (pide % 10 ? true : x >= 0.1));
        const pieza = (x, al) => { const b = boton(`pieza ${x >= 5 ? "billete" : "moneda"} v${c(x)}`, al, x >= 1 ? `${x} €` : `${c(x)} c`); return b; };
        const pinta = () => {
          mesa.replaceChildren(...puestas.map((x, i) => pieza(x, () => { puestas.splice(i, 1); pinta(); })));
          total.textContent = `${L.total}: ${euros(suma() / 100)}`;
          if (suma() > pide) decir(dice, siNo(false), L.tePasas);
          else if (suma() === pide) {
            decir(dice, fuerte(L.cambioBien, "si"));
            cajon.remove();
            for (const b of mesa.children) b.disabled = true;
            dice.after(boton("principal", () => (n + 1 < retos.length ? poner(n + 1) : (caja.replaceChildren(crear("p", { class: "marcador" }, L.pleno), boton("suave", () => poner(0), trazo(TRAZOS.otra), L.otraVez)), fin())), n + 1 < retos.length ? L.siguiente : L.terminar));
          } else dice.replaceChildren();
        };
        const cajon = crear("div", { class: "cajon" }, sirve.map((x) => pieza(x, () => { puestas.push(x); pinta(); })));
        caja.replaceChildren(crear("p", { class: "cuenta-mazo" }, L.de(n + 1, retos.length)), crear("div", { class: "pregunta entra-suave" }, icono(r.icono), en(r.texto, "h3")), crear("p", { class: "etiqueta-precio" }, `${L.precio}: ${euros(r.precio)}`, r.paga ? crear("span", {}, ` · ${L.paganCon} ${euros(r.paga)}`) : ""), crear("p", { class: "que" }, r.paga ? L.devuelve : L.pagar), mesa, total, cajon, dice);
        pinta();
        if (n) Voz.leerPantalla();
      }
      poner(0);
      return caja;
    },

    movil({ aparato = "movil", pasos }, fin) {
      // «900 111 333» y «900111333» son el mismo número
      const junta = (t) => (/^[\d\s+.-]+$/.test(t) ? t.replace(/[\s.-]/g, "") : llano(t));
      const caja = crear("div", { class: `simulador ${aparato}` });
      const pide = crear("div", { class: "mision", role: "status" });
      const pantalla = crear("div", { class: "pantallita" });
      const dice = respuesta();
      caja.append(crear("div", { class: "instrucciones" }, pide, dice), crear("div", { class: "aparato" }, crear("div", { class: "marco-aparato" }, pantalla)));
      function poner(n) {
        const p = pasos[n];
        pide.replaceChildren(crear("p", { class: "cuenta-mazo" }, L.de(n + 1, pasos.length)), crear("p", { class: "grande lee" }, texto(p.pide, crear("span"))));
        dice.replaceChildren();
        const acierta = (b) => {
          b.classList.add("tocada");
          for (const x of pantalla.querySelectorAll("button, input")) x.disabled = true;
          decir(dice, siNo(true), p.luego ?? "");
          const sigue = boton("principal", () => (n + 1 < pasos.length ? poner(n + 1) : acabar()), n + 1 < pasos.length ? L.siguiente : L.terminar);
          dice.after(sigue);
          sigue.focus({ preventScroll: true });
          const quita = sigue.onclick;
          sigue.onclick = () => { sigue.remove(); quita(); };
        };
        const falla = (b, c) => { animar(b, "tiembla"); decir(dice, siNo(false), c.porque ?? L.tocaDonde); };
        pantalla.className = `pantallita ${p.forma ?? "lista"}`;
        pantalla.replaceChildren(crear("div", { class: `barra-app ${p.color ?? "marino"}` }, en(p.titulo, "strong")), crear("div", { class: "contenido-app" }, p.cosas.map((c) => {
          const dentro = [icono(c.icono), c.foto && imagen(c.foto), c.texto && crear("span", { class: "t" }, en(c.texto, "span"), c.nota && crear("small", {}, c.nota))];
          if (["texto", "titulo", "aviso", "foto"].includes(c.tipo) && !c.bien) return crear("div", { class: `cosa-app ${c.tipo}` }, dentro);
          if (c.tipo === "campo" && c.bien && c.escribe) {
            const h = crear("input", { type: "text", placeholder: c.texto ?? "", autocomplete: "off", autocapitalize: "none", dir: "auto" });
            const ok = () => ((c.exacto ? h.value.trim() === c.escribe : junta(h.value) === junta(c.escribe)) ? acierta(h) : falla(h, { porque: c.porque ?? `${L.escribeRespuesta}: ${c.escribe}` }));
            h.onkeydown = (e) => e.key === "Enter" && ok();
            return crear("div", { class: "cosa-app campo-escribir" }, h, boton("ok", ok, "OK"));
          }
          const b = boton(`cosa-app ${c.tipo} ${c.color ? `de-${c.color}` : ""}`, () => (c.bien ? acierta(b) : falla(b, c)), dentro);
          return b;
        })));
        if (n) Voz.leerPantalla();
        if (n) pide.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
      }
      function acabar() {
        pide.replaceChildren(crear("p", { class: "marcador" }, L.hecho));
        dice.replaceChildren(boton("suave", () => poner(0), trazo(TRAZOS.otra), L.otraVez));
        fin();
      }
      poner(0);
      return caja;
    },

    formulario({ titulo, ficha, campos, alAcabar }, fin) {
      const dice = respuesta();
      const filas = campos.map((c) => {
        const nota = crear("small", { class: "nota-campo", role: "status" });
        let hueco;
        if (c.opciones) {
          hueco = crear("select", {}, crear("option", { value: "" }, L.elegirUna), c.opciones.map((o, i) => crear("option", { value: String(i + 1) }, sinMarcas(o))));
        } else hueco = crear("input", { type: "text", autocomplete: "off", dir: "auto" });
        const bien = () => (c.opciones ? Number(hueco.value) === c.correcta : c.vale.some((x) => llano(x).replace(/[\s/-]/g, "") === llano(hueco.value).replace(/[\s/-]/g, "")));
        const mirar = () => {
          const ok = bien();
          hueco.className = ok ? "bien" : "mal";
          nota.replaceChildren(ok ? "" : texto(c.porque ?? L.revisaCampo, crear("span")));
          return ok;
        };
        hueco.onchange = () => hueco.value && mirar();
        return { mirar, fila: crear("label", { class: "campo" }, en(c.etiqueta), c.ayuda && en(c.ayuda, "small", "ayuda"), hueco, nota) };
      });
      const enviar = boton("principal", () => {
        const mal = filas.filter((f) => !f.mirar()).length;
        if (mal) return decir(dice, siNo(false), L.revisaCampo), animar(enviar, "tiembla");
        enviar.remove();
        decir(dice, fuerte(L.formularioBien, "si"), alAcabar ?? "");
        fin();
      }, L.enviar);
      return crear("div", { class: "formulario" }, ficha && crear("div", { class: "ficha-datos" }, crear("h3", {}, L.datos), crear("dl", {}, ficha.map((f) => [crear("dt", {}, f.que), crear("dd", { dir: "auto" }, f.dato)]))), crear("div", { class: "papel-formulario" }, en(titulo, "h3"), filas.map((f) => f.fila), enviar, dice));
    },

    sopa({ palabras, lado }, fin) {
      const letras = (p) => [...p.toLocaleUpperCase(P.idioma).normalize("NFC").replace(/[\s\-'’]/g, "").replace(/[ًٌٍَُِّْ]/g, "")];
      const lista = palabras.map((p) => ({ p, l: letras(p) }));
      const n = Math.max(lado ?? 8, ...lista.map((x) => x.l.length + 1));
      const arabe = lista.some((w) => /\p{Script=Arabic}/u.test(w.p)); // en un curso de español, las palabras siguen en español
      const relleno = arabe ? [..."ابتثجحخدذرزسشصضطظعغفقكلمنهوي"] : [..."AABCDEEFGHIILMNOOPRSTUV"];
      const DIR = [[0, 1], [1, 0], [1, 1]];
      let celdas;
      function repartir() {
        celdas = Array.from({ length: n }, () => Array(n).fill(null));
        for (const w of [...lista].sort((a, b) => b.l.length - a.l.length)) {
          let ok = false;
          for (let k = 0; k < 300 && !ok; k++) {
            const [df, dc] = arabe && /\p{Script=Latin}/u.test(w.p) ? [1, 0] : azar(DIR);
            const [f, c] = [Math.floor(Math.random() * (n - df * (w.l.length - 1))), Math.floor(Math.random() * (n - dc * (w.l.length - 1)))];
            if (w.l.every((x, i) => [null, x].includes(celdas[f + df * i]?.[c + dc * i] ?? (celdas[f + df * i]?.[c + dc * i] === null ? null : "")))) {
              w.l.forEach((x, i) => (celdas[f + df * i][c + dc * i] = x));
              Object.assign(w, { ini: `${f},${c}`, fin: `${f + df * (w.l.length - 1)},${c + dc * (w.l.length - 1)}`, sitios: w.l.map((_, i) => `${f + df * i},${c + dc * i}`), hecha: false });
              ok = true;
            }
          }
          if (!ok) return false;
        }
        return true;
      }
      for (let i = 0; i < 50 && !repartir(); i++);
      let primera = null;
      const mapa = {};
      const tabla = crear("div", { class: "sopa", dir: arabe ? "rtl" : "ltr" });
      tabla.style.setProperty("--n", n);
      const chapas = lista.map((w) => crear("li", { class: "lee" }, w.p));
      celdas.forEach((fila, f) => fila.forEach((x, c) => {
        const k = `${f},${c}`;
        const b = (mapa[k] = boton("", () => {
          if (!primera) { primera = k; return b.classList.add("elegida"); }
          mapa[primera].classList.remove("elegida");
          const w = lista.find((q) => !q.hecha && ((q.ini === primera && q.fin === k) || (q.ini === k && q.fin === primera)));
          primera = null;
          if (!w) return animar(b, "tiembla");
          w.hecha = true;
          const i = lista.indexOf(w);
          w.sitios.forEach((s) => mapa[s].classList.add("hallada", `pareja${(i % 7) + 1}`));
          chapas[i].classList.add("hecha", `pareja${(i % 7) + 1}`);
          if (Voz.encendida) Voz.decir([w.p]);
          if (lista.every((q) => q.hecha)) fin();
        }, x ?? azar(relleno)));
        tabla.append(b);
      }));
      return crear("div", { class: "caja-sopa" }, crear("p", { class: "que lee" }, L.sopa), crear("ul", { class: "chapas palabras" }, chapas), tabla);
    },

    codigo: (d, fin) => window.CODIGO_CURSO(d, fin, { crear, boton, texto, decir, respuesta, siNo, fuerte, animar, L, llano }),

    propio({ html = "", js, textos = {}, datos }, fin) {
      const caja = crear("div", { class: "propio" });
      caja.innerHTML = html.replace(/\{\{([\w-]+)\}\}/g, (_, k) => { const s = crear("span", {}, textos[k] ?? k); return s.innerHTML; });
      if (js) {
        // Se ejecuta con la pieza ya puesta en la página
        const clave = `propio${Math.random().toString(36).slice(2)}`;
        window[clave] = { caja, textos, datos, fin, Curso };
        queueMicrotask(() => setTimeout(() => document.head.append(crear("script", {}, `(({ caja, textos, datos, fin, Curso }) => {${js}\n})(window.${clave});`))));
      }
      return caja;
    },

    // ── Las que solo enseñan ──
    puntos: (l) => crear("ul", { class: "puntos" }, l.map((p) => crear("li", {}, p.icono ? icono(p.icono) : trazo(TRAZOS.bien, "ficha-bien"), crear("div", {}, p.titulo && en(p.titulo, "strong"), en(p.texto, "span"))))),
    columnas: (l) => crear("div", { class: "columnas" }, l.map((c) => crear("div", { class: `columna ${c.tono ?? "mar"}` }, crear("div", { class: "cabeza" }, icono(c.icono), en(c.titulo, "h3")), crear("ul", {}, c.puntos.map((p) => crear("li", {}, c.tono === "bien" ? trazo(TRAZOS.bien) : c.tono === "mal" ? trazo(TRAZOS.mal) : crear("i"), en(p))))))),
    tabla: ({ cabecera, filas }) => crear("div", { class: "tabla" }, crear("table", {}, crear("thead", {}, crear("tr", {}, cabecera.map((c) => en(c, "th")))), crear("tbody", {}, filas.map((f) => crear("tr", {}, f.map((x, i) => { const td = en(x, i ? "td" : "th"); td.dataset.de = sinMarcas(cabecera[i]); return td; })))))),
    barras({ datos, unidad = "", fuente }) {
      const tope = Math.max(...datos.map((d) => d.valor)) || 1;
      return crear("div", { class: "barras" }, datos.map((d) => {
        const b = crear("div", { class: `barra-dato ${d.color ?? "mar"}` }, crear("div", { class: "nombre" }, icono(d.icono), en(d.nombre), crear("strong", { dir: "auto" }, conUnidad(d.valor, unidad))), crear("div", { class: "carril" }, crear("i")));
        b.lastChild.firstChild.style.setProperty("--ancho", `${(100 * d.valor) / tope}%`);
        return b;
      }), fuente && crear("small", {}, fuente));
    },
    telefonos: (l) => crear("div", { class: "telefonos" }, l.map((t) => crear(/^[\d\s+()-]+$/.test(t.numero) ? "a" : "div", { ...(/^[\d\s+()-]+$/.test(t.numero) && { href: `tel:${t.numero.replace(/[^\d+]/g, "")}` }), class: [t.urgente && "urgente", t.numero.length > 5 && "largo"].filter(Boolean).join(" ") }, icono(t.icono), crear("strong", { dir: "ltr" }, t.numero), crear("span", {}, en(t.nombre, "b"), t.texto && en(t.texto, "small"))))),
    galeria: (l) => crear("div", { class: `galeria n${l.length}` }, l.map((g) => crear("figure", {}, imagen(g.foto), g.pie && en(g.pie, "figcaption")))),
  };

  /** Arrastrar con el dedo o el ratón. `suelta` devuelve true si se ha dejado en algún sitio. */
  function arrastrable(carta, { mueve, suelta }) {
    carta.onpointerdown = (e) => {
      if (e.button) return;
      carta.setPointerCapture(e.pointerId);
      carta.classList.remove("llega", "tiembla");
      carta.classList.add("cogida");
      carta.onpointermove = (ev) => {
        const [x, y] = [ev.clientX - e.clientX, ev.clientY - e.clientY];
        carta.style.transform = `translate(${x}px, ${y}px) rotate(${x / 25}deg)`;
        mueve(x, y, ev);
      };
      carta.onpointerup = carta.onpointercancel = (ev) => {
        carta.onpointermove = carta.onpointerup = carta.onpointercancel = null;
        carta.classList.remove("cogida");
        const [x, y] = [ev.clientX - e.clientX, ev.clientY - e.clientY];
        if (ev.type !== "pointerup" || Math.hypot(x, y) < 12 || !suelta(x, y, ev)) { carta.style.transform = ""; mueve(0, 0, { clientX: -1, clientY: -1 }); }
      };
    };
  }

  // ── Una pantalla ──
  const ANCHAS = ["pelicula", "explorar", "dialogo", "calcular", "movil", "formulario", "codigo", "linea", "historia", "galeria", "termometro"];
  const CENTRADAS = ["verdad", "clasificar", "memoria", "recuerda", "respirar", "ritmo", "adivina", "dinero", "escribir", "sopa", "ronda"];
  const AVISOS = { consejo: "light-bulb", ojo: "warning", emergencia: "sos-button", dato: "information", bien: "check-mark-button" };
  function montar(d, i) {
    const s = crear("section", { class: `pantalla ${d.fondo ?? "blanco"} ${d.portada ? "portada" : ""}` });
    const nombre = d.pieza;
    if (ANCHAS.includes(nombre)) s.classList.add("ancha");
    if (CENTRADAS.includes(nombre) && !d.foto && !d.icono && !d.personaje) s.classList.add("centrada");
    const titulo = d.titulo && texto(d.titulo, crear(i ? "h2" : "h1"));
    const cuerpo = d.texto && parrafo(d.texto, "grande");
    const dib = d.foto ? crear("figure", { class: "con-foto" }, imagen(d.foto, "foto")) : d.personaje ? crear("figure", { class: "con-personaje" }, d.bocadillo && parrafo(d.bocadillo, "bocadillo ella"), crear("img", { src: cara(d.personaje, d.animo), alt: d.personaje.nombre, class: "retrato" })) : d.icono ? crear("figure", { class: "con-icono" }, icono(d.icono)) : null;
    if (d.encuadre && d.foto) dib.querySelector("img").style.objectPosition = { arriba: "50% 0", abajo: "50% 100%", izquierda: "0 30%", derecha: "100% 30%" }[d.encuadre];
    if (d.portada && d.foto) {
      s.append(dib, crear("div", { class: "rotulo" }, titulo, cuerpo));
    } else if (dib && !nombre) {
      s.append(crear("div", { class: "a-dos" }, crear("div", {}, titulo, cuerpo, avisoDe(d.aviso)), dib));
    } else {
      s.append(...[titulo && dib ? crear("div", { class: "cabecera" }, crear("div", {}, titulo, cuerpo, d.personaje && d.bocadillo && parrafo(d.bocadillo, "bocadillo ella")), dib) : null, ...(titulo && dib ? [] : [titulo, cuerpo])].filter(Boolean));
    }
    const primero = nombre && d.aviso?.tipo === "emergencia";
    if (primero) s.append(avisoDe(d.aviso));
    if (nombre) {
      let caja;
      const fin = () => { terminar(caja); };
      caja = piezas[nombre](d[nombre], () => (caja ? fin() : queueMicrotask(fin)));
      caja.classList.add("pieza");
      if (d.juego) juegos.add(caja);
      caja.datos = { pieza: nombre, dato: d[nombre] };
      s.append(caja);
    }
    if (d.aviso && !primero && (nombre || !dib)) s.append(avisoDe(d.aviso));
    if (d.resumen) s.append(crear("div", { class: "recordar" }, crear("p", { class: "fin-historia" }, L.recuerdaTitulo), crear("ul", {}, d.resumen.map((r) => crear("li", {}, trazo(TRAZOS.bien), en(r))))));
    return s;
  }
  const avisoDe = (a) => a && crear("div", { class: `aviso ${a.tipo}` }, icono(P.avisos?.[AVISOS[a.tipo]]), crear("div", {}, crear("strong", {}, L[a.tipo === "bien" ? "bienAviso" : a.tipo]), parrafo(a.texto)));

  function pantallaFinal(d) {
    return crear("section", { class: "pantalla marino final-pagina" }, dibujarSol("gran-sol"), texto(d.titulo ?? L.hecho, crear("h2")), d.texto && parrafo(d.texto, "grande"), d.resumen && crear("ul", { class: "puntos" }, d.resumen.map((r) => crear("li", {}, trazo(TRAZOS.bien, "ficha-bien"), en(r)))), crear("p", { class: "faltan grande" }));
  }
  function pantallaFuentes(f) {
    return crear("section", { class: "pantalla niebla fuentes" }, crear("h2", {}, L.fuentes), f.fecha && crear("p", {}, `${L.consultado} ${f.fecha}`), crear("ul", { class: "lista" }, f.fuentes.map((x) => crear("li", { dir: "auto" }, x.url ? crear("a", { href: x.url, target: "_blank", rel: "noopener noreferrer" }, x.titulo) : x.titulo, x.fecha ? ` (${x.fecha})` : ""))), f.creditos.length ? crear("details", {}, crear("summary", {}, L.creditos), crear("ul", { class: "lista pequeno" }, f.creditos.map((c) => crear("li", { dir: "ltr" }, c.url ? crear("a", { href: c.url, target: "_blank", rel: "noopener noreferrer" }, c.texto) : c.texto)))) : null);
  }

  // ── La página ──
  let actual = 0;
  const lectura = crear("p", { class: "solo-lector", role: "status" });
  const Curso = { terminar, crear, boton, texto, decir, respuesta, siNo, barajar, animar, icono, num, euros, conUnidad, espera, L, idioma: P.idioma, voz: (t, o) => Voz.encendida && Voz.decir([t], o), decirEn: (t, idioma, lento) => Voz.decir([t], { idioma, lento }) };
  window.Curso = Curso;

  const pantallas = [...P.pantallas.map(montar), pantallaFinal(P.final), ...(P.fuentes ? [pantallaFuentes(P.fuentes)] : [])];
  const ultimaDeContenido = P.pantallas.length; // la del sol
  const caja = crear("main", { class: "pantallas" }, pantallas);
  const tramos = pantallas.map(() => crear("i"));
  const atras = boton("", () => ir(actual - 1), L.atras);
  const seguir = boton("seguir", () => (actual + 1 < pantallas.length ? ir(actual + 1) : window.parent.postMessage({ curso: "siguiente" }, "*")));
  const relee = boton("mando-voz", () => Voz.leerPantalla(), trazo(TRAZOS.otra));
  relee.setAttribute("aria-label", L.vozOtraVez);
  relee.title = L.vozOtraVez;
  relee.hidden = true;
  const voz = boton("mando-voz", async () => {
    if (!Voz.encendida) {
      await Voz.lista();
      if (!Voz.para(P.idioma)) return avisar(L.sinVozEn[P.idioma]);
    }
    encenderVoz(!Voz.encendida);
    window.parent.postMessage({ curso: "voz", encendida: Voz.encendida }, "*");
  });
  function encenderVoz(si) {
    Voz.encendida = si;
    voz.replaceChildren(trazo(si ? TRAZOS.voz : TRAZOS.callada));
    voz.setAttribute("aria-pressed", si);
    voz.setAttribute("aria-label", si ? L.vozApagar : L.vozEncender);
    voz.title = si ? L.vozApagar : L.vozEncender;
    relee.hidden = !si;
    if (si) Voz.leerPantalla(); else Voz.callar();
  }
  function avisar(t) {
    const a = crear("div", { class: "avisito", role: "alert" }, t);
    document.body.append(a);
    setTimeout(() => a.remove(), 4500);
  }

  function pintarMandos() {
    const ultima = actual === pantallas.length - 1;
    const falta = [...juegos].some((j) => !hechos.has(j) && pantallas[actual].contains(j));
    atras.style.visibility = actual ? "" : "hidden";
    seguir.textContent = ultima ? L.terminar : falta ? L.saltar : L.seguir;
    seguir.classList.toggle("saltar", falta && !ultima);
    // Abierta suelta, fuera del curso, no hay adónde ir después
    seguir.style.visibility = ultima && window.parent === window ? "hidden" : "";
  }
  function ir(n) {
    if (n < 0 || n >= pantallas.length) return;
    actual = n;
    pantallas.forEach((p, i) => (p.hidden = i !== n));
    tramos.forEach((t, i) => t.classList.toggle("vista", i <= n));
    const p = pantallas[n];
    p.classList.add("entra");
    caja.scrollTop = 0;
    pintarMandos();
    const titulo = p.querySelector("h1, h2");
    if (titulo && document.hasFocus()) {
      titulo.tabIndex = -1;
      titulo.focus({ preventScroll: true });
    }
    if (n === ultimaDeContenido) {
      const faltan = juegos.size - hechos.size;
      if (juegos.size) p.querySelector(".faltan").textContent = faltan ? L.quedan(faltan) : L.solEntero;
      if (!faltan) confeti();
    }
    p.dispatchEvent(new Event("aparece"));
    p.querySelector(".pieza")?.dispatchEvent(new Event("aparece"));
    Voz.callar();
    Voz.leerPantalla();
  }
  document.body.append(crear("header", { class: "avance" }, crear("div", { class: "tramos" }, tramos), relee, voz, dibujarSol("sol-avance")), caja, crear("nav", { class: "mandos" }, atras, seguir), lectura);
  if (!Voz.hay) voz.hidden = true;
  encenderVoz(false);
  pintarSoles();
  // Para revisarla: #p5 la abre por la quinta pantalla
  ir(Math.min(Number(/#p(\d+)/.exec(location.hash)?.[1] ?? 1), pantallas.length) - 1);
  if (location.hash === "#voz") {
    // Los navegadores no dejan hablar a una página hasta que se toca algo en ella
    Voz.lista().then(() => {
      if (!Voz.para(P.idioma)) return;
      encenderVoz(true);
      document.addEventListener("pointerdown", () => !speechSynthesis.speaking && Voz.leerPantalla(), { once: true });
    });
  }
  window.addEventListener("pagehide", () => Voz.callar());
  // Para las pruebas automáticas
  Object.assign(window, { irA: ir, hechasDe: () => [hechos.size, juegos.size] });
  document.documentElement.dataset.lista = "si";
})();
