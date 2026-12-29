/* Los ejercicios de programar: HTML, JavaScript, Python y SQL, todo dentro del navegador.
   El servidor de archivos no deja usar eval, así que el código se mete en páginas o
   trabajadores que se crean al momento. */
window.CODIGO_CURSO = (d, fin, { crear, boton, texto, decir, respuesta, siNo, fuerte, animar, L }) => {
  const limpia = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trim();
  const sinEspacios = (s) => s.toLowerCase().replace(/\s+/g, "").replace(/'/g, '"');

  // ── Cómo se ejecuta cada lenguaje: devuelve { salida, error, vista, bien } ──
  const motores = {
    /** En un trabajador aparte: si se queda en un bucle sin fin, se corta. */
    js: (codigo) => new Promise((listo) => {
      const lineas = [];
      const prepara = `const muestra=(x)=>typeof x==="string"?x:x instanceof Error?String(x):typeof x==="object"&&x!==null?JSON.stringify(x):String(x);
        for(const k of ["log","info","warn","error"])console[k]=(...a)=>postMessage({l:a.map(muestra).join(" ")});
        self.alert=(x)=>postMessage({l:muestra(x)});self.onerror=(m)=>{postMessage({e:String(m)});return true};self.onunhandledrejection=(e)=>postMessage({e:String(e.reason)});`;
      const url = URL.createObjectURL(new Blob([prepara, "\n", codigo, "\n;setTimeout(()=>postMessage({fin:1}),60);"], { type: "text/javascript" }));
      const w = new Worker(url);
      const acaba = (error) => { clearTimeout(corte); w.terminate(); URL.revokeObjectURL(url); listo({ salida: lineas.join("\n"), error }); };
      const corte = setTimeout(() => acaba("⏱"), 4000);
      w.onmessage = ({ data }) => (data.l != null ? lineas.push(data.l) : data.e ? acaba(data.e) : setTimeout(acaba, 30));
      w.onerror = (e) => { e.preventDefault(); acaba(e.message || "SyntaxError"); };
    }),

    async python(codigo) {
      const Sk = window.Sk;
      // Skulpt prepara el programa y lo ejecuta con eval: aquí se hace con un script de la página
      window.eval = (c) => {
        const s = crear("script");
        s.textContent = c;
        document.head.append(s);
        s.remove();
        // El programa acaba con el nombre de lo que hay que devolver
        return window[/([\w$]+)\s*;?\s*$/.exec(c)?.[1]];
      };
      const salida = [];
      Sk.configure({ output: (t) => salida.push(t), read: (f) => { if (!Sk.builtinFiles?.files[f]) throw new Error(`File not found: '${f}'`); return Sk.builtinFiles.files[f]; }, __future__: Sk.python3, execLimit: 4000, inputfun: () => "", inputfunTakesPrompt: true });
      try {
        await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<stdin>", false, `${codigo}\n`, true));
        return { salida: salida.join("") };
      } catch (e) {
        return { salida: salida.join(""), error: String(e).replace(" on line ", " · line ") };
      }
    },

    async sql(codigo) {
      const SQL = (window.SQL_LISTO ??= window.initSqlJs());
      const base = new (await SQL).Database();
      try {
        base.run(d.tablas ?? "");
        const filas = base.exec(codigo).at(-1);
        const todo = base.exec("select name from sqlite_master where type='table' order by name")[0]?.values.map(([n]) => [n, base.exec(`select * from "${n}"`)[0] ?? null]) ?? [];
        return { filas, todo, salida: "" };
      } catch (e) {
        return { error: e.message, salida: "" };
      } finally { base.close(); }
    },

    /** La página se pinta en un marco, que también mira si cumple lo que se pide. */
    html: (codigo) => new Promise((listo) => {
      const clave = `m${Math.random().toString(36).slice(2)}`;
      const mira = `<script>addEventListener("click",(e)=>{const a=e.target.closest&&e.target.closest("a[href]");if(!a)return;e.preventDefault();const h=a.getAttribute("href");if(h.length>1&&h[0]==="#")document.getElementById(h.slice(1))?.scrollIntoView()});addEventListener("load",()=>setTimeout(()=>{const pide=${JSON.stringify(d.elementos ?? []).replace(/</g, "\\u003c")};
        const norma=(s)=>s.toLowerCase().replace(/\\s+/g," ").trim();
        const bien=pide.map((p)=>{let l=[];try{l=[...document.querySelectorAll(p.selector)]}catch{}
          return l.some((e)=>{if(p.texto&&!norma(e.textContent+" "+(e.value||"")+" "+(e.alt||"")).includes(norma(p.texto)))return false;
            if(!p.estilo)return true;const q=document.createElement(e.tagName);e.parentNode.append(q);q.style.cssText=p.estilo;
            const props=[...q.style];const a=getComputedStyle(q),b=getComputedStyle(e);const ok=props.every((k)=>a[k]===b[k]);q.remove();return ok})});
        parent.postMessage({${clave}:bien,alto:document.documentElement.scrollHeight},"*")},120))<\/script>`;
      const marco = crear("iframe", { sandbox: "allow-scripts", title: L.resultado });
      marco.srcdoc = `${codigo}\n${mira}`;
      const oye = ({ data }) => {
        if (!data?.[clave]) return;
        removeEventListener("message", oye);
        clearTimeout(corte);
        listo({ salida: "", vista: marco, elementos: data[clave] });
      };
      const corte = setTimeout(() => { removeEventListener("message", oye); listo({ salida: "", vista: marco, elementos: [], error: "⏱" }); }, 4000);
      addEventListener("message", oye);
      vista.replaceChildren(marco);
    }),
  };

  async function cumple(codigo) {
    const r = await motores[d.lenguaje](codigo);
    let bien = !r.error;
    if (bien && d.lleva) bien = d.lleva.every((x) => sinEspacios(codigo).includes(sinEspacios(x)));
    if (bien && d.salida) bien = limpia(r.salida) === limpia(d.salida);
    if (bien && d.elementos) bien = r.elementos.length === d.elementos.length && r.elementos.every(Boolean);
    if (bien && d.lenguaje === "sql") {
      const buena = await motores.sql(d.solucion);
      const enOrden = /order\s+by/i.test(d.solucion);
      const filas = (x) => { const l = (x?.values ?? []).map((f) => JSON.stringify(f)); return JSON.stringify(enOrden ? l : l.sort()); };
      bien = filas(r.filas) === filas(buena.filas) && JSON.stringify(r.todo) === JSON.stringify(buena.todo);
    }
    return { ...r, bien };
  }

  const tabla = (t) => crear("div", { class: "tabla-sql" }, crear("table", { dir: "ltr" }, crear("thead", {}, crear("tr", {}, t.columns.map((c) => crear("th", {}, c)))), crear("tbody", {}, t.values.slice(0, 30).map((f) => crear("tr", {}, f.map((x) => crear("td", {}, x === null ? "NULL" : String(x))))))));

  const dice = respuesta();
  const vista = crear("div", { class: `salida-codigo ${d.lenguaje}`, dir: "ltr", role: "status" });
  const editor = crear("textarea", { class: "editor", dir: "ltr", spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off", "aria-label": L.editor });
  editor.value = d.inicial;
  editor.rows = Math.max(6, Math.min(16, Math.max(d.inicial.split("\n").length, d.solucion.split("\n").length) + 1));
  editor.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") return e.preventDefault(), ejecutar.click();
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const hueco = d.lenguaje === "python" ? "    " : "  ";
    editor.setRangeText(hueco, editor.selectionStart, editor.selectionEnd, "end");
  };
  let intentos = 0;
  async function probar() {
    ejecutar.disabled = true;
    const r = await cumple(editor.value);
    ejecutar.disabled = false;
    if (r.vista) vista.replaceChildren(r.vista);
    else if (d.lenguaje === "sql" && !r.error) vista.replaceChildren(r.filas ? tabla(r.filas) : crear("p", {}, L.sinFilas));
    else vista.replaceChildren(crear("pre", {}, r.salida || " "));
    if (r.error) {
      vista.append(crear("pre", { class: "fallo" }, r.error));
      animar(editor, "tiembla");
      return decir(dice, fuerte(L.errorCodigo, "no"), crear("span", { dir: "ltr" }, r.error)), masAyuda();
    }
    if (!r.bien) return decir(dice, siNo(false), L.noTodavia), masAyuda();
    decir(dice, fuerte(L.bienCodigo, "si"));
    fin();
  }
  function masAyuda() {
    if (++intentos >= 2) verSolucion.hidden = false;
  }
  const ejecutar = boton("principal", probar, "▶ ", L.ejecutar);
  const pista = d.pista && boton("suave", () => decir(dice, fuerte(`${L.pista}:`), d.pista), L.pista);
  const verSolucion = boton("suave", () => { editor.value = d.solucion; verSolucion.hidden = true; }, L.solucion);
  verSolucion.hidden = true;
  const caja = crear("div", { class: "codigo" },
    crear("div", { class: "lado-editor" }, texto(d.pide, crear("p", { class: "grande lee" })), crear("div", { class: "marco-editor" }, crear("small", { dir: "ltr" }, { html: "HTML", js: "JavaScript", python: "Python", sql: "SQL" }[d.lenguaje]), editor), crear("div", { class: "flechas" }, ejecutar, pista, verSolucion), dice),
    crear("div", { class: "lado-salida" }, d.lenguaje === "sql" ? crear("div", { class: "tablas" }) : null, crear("p", { class: "que" }, L.resultado), vista));
  if (d.lenguaje === "sql") {
    motores.sql("select 1").then(({ todo }) => caja.querySelector(".tablas").append(...(todo ?? []).map(([n, t]) => crear("div", {}, crear("p", { class: "nombre-tabla", dir: "ltr" }, n), t && tabla({ columns: t.columns, values: t.values.slice(0, 8) })))));
  }
  // Para la revisión automática: ¿la solución que se da funciona, y el código de partida no?
  caja.comprobarSolucion = async () => ({ solucion: await cumple(d.solucion), inicial: await cumple(d.inicial) });
  return caja;
};
