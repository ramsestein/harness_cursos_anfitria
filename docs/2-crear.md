# 2. Crear el curso

Tienes el dossier. Ahora lo conviertes en algo que se toca, se juega y se recuerda.

**Lee antes [estilo.md](estilo.md) y los tres capítulos de [muestrario/](../muestrario)**: cada pieza está allí escrita tal como se escribe, con un comentario.

## Los ficheros

```
mi-curso/
├── dossier.md            el documento
├── curso.yaml            la ficha
├── 01-la-primera.yaml    un fichero por capítulo
├── 02-la-segunda.yaml
└── fotos/                las fotos, con creditos.json
```

### curso.yaml

```yaml
id: comer-bien                    # minúsculas, números y guiones; hasta 40
version: 1
titulo: Comer bien con poco dinero
resumen: Una frase que dé ganas.  # hasta 190 caracteres; sale en el catálogo
descripcion: |-                   # dos o tres párrafos cortos: qué te llevas
  …
tematicas: [Alimentación]         # de la lista que da el error si te equivocas
acceso: abierto                   # o cerrado: hay que pedir acceso
espacio: todos                    # opcional. equipo: solo lo ve quien colabora con la entidad. premium: de pago, aparte, con su «precio: 25»
horas: 1.5                        # lo que se tarda de verdad, de 0.5 en 0.5
salida_rapida: true               # solo si alguien puede estar haciéndolo a escondidas
portada: { foto: mercado | Un puesto de fruta }   # o { icono: carrot, color: verde }
capitulos: [01-la-compra, 02-el-menu]
examen: 10                        # preguntas del examen final. Con un «examen.yaml», algunas son solo suyas (más abajo)
borrador: true                    # solo mientras se escribe: la plataforma lo enseña nada más a administración, y el examen no pide aún su triple de preguntas
materiales:                       # opcional. PDF y hojas para descargar, de la carpeta materiales/. En otro idioma: x.fr.pdf al lado
  - { archivo: materiales/manual.pdf, titulo: El manual, capitulo: 01-la-compra }
tareas:                           # opcional. Con «correccion», la plataforma la corrige sola
  - { titulo: Mi menú, texto: Escribe el menú de tu semana., correccion: tarea.yaml }
revisado: diciembre de 2026
fuentes:
  - { titulo: "AESAN. …", url: "https://…" }
```

En `fuentes` van solo las que el dossier da como vistas. Lo que es conocimiento general se dice en una línea, sin dirección: `{ titulo: "Conocimiento general, sin una fuente concreta" }`. No se adorna con webs que nadie ha mirado.

### Un capítulo

```yaml
titulo: La compra
descripcion: Una frase.
paginas:                          # cada página es una pestaña
  - titulo: La lista              # corto: es el nombre de la pestaña
    pantallas:
      - { … }
    final:                        # opcional: lo que se dice junto al sol, al acabar la pestaña
      titulo: Ya sabes comprar
      resumen: [Una idea, Otra idea]
preguntas:                        # 12 o más: el test enseña 4 al azar
  - { p: "¿…?", si: la buena, no: [una mala, otra mala, otra], por: Por qué es esa. }
  - p: "¿Qué falta en esta hoja?" # con un documento delante: una etiqueta, un albarán, un horario
    papel: { titulo: Entradas del martes, lineas: ["Cocina 2"], tabla: [[Producto, Lote], [Arroz, A-14], [Pan, ""]] }
    si: El lote del pan
    no: [El lote del arroz, El día]
    por: La casilla del pan está vacía.
```

### Una pantalla

Todo lo que se escribe se puede escuchar: el botón del altavoz lee cada pantalla en el idioma elegido, y empieza apagado. No hay que hacer nada; solo escribir frases que suenen bien en voz alta.

En un curso que enseña una lengua, pon `ensena: es` (o `en`, `fr`, `ar`) en `curso.yaml`: lo que se queda igual en todas las traducciones es lo que se aprende, y lo lee siempre una voz de esa lengua.

Lleva `titulo`, `texto` o los dos, y **como mucho una pieza**. Además puede llevar:

| Campo | Qué hace |
|---|---|
| `portada: true` | La primera de un capítulo, a toda pantalla |
| `foto: nombre \| lo que se ve` | Una foto de `fotos/`. Lo que se ve es para quien no puede verla |
| `encuadre: arriba` | Qué parte de la foto se salva al recortarla: `arriba`, `abajo`, `izquierda` o `derecha` |
| `icono: nombre` | Un dibujo |
| `personaje: lola`, `animo`, `bocadillo` | Alguien que dice algo (la frase va en `bocadillo`). `lola\|Doña Pino` le cambia el nombre |
| `fondo` | `blanco`, `niebla`, `arena`, `sol`, `mar`, `marino`, `verde`, `rojo` |
| `aviso: { tipo, texto }` | Un recuadro con su título: `consejo`, `ojo`, `emergencia`, `dato`, `bien` («Bien hecho»). Se ve desde el principio: junto a una decisión, que no dé la respuesta |
| `resumen: […]` | Las ideas para llevarse |

Los textos admiten `**negrita**`, `*cursiva*`, `` `código` ``, `[enlaces](https://…)`, líneas con `- ` y saltos de línea. Entre comillas si llevan `:` o `#`.

## Las piezas

**Hay que hacer algo** (cuentan para el sol):

| Pieza | Para qué va bien |
|---|---|
| `girar` | Conocer conceptos: delante la palabra, detrás lo que es |
| `elegir`, `ronda` | Una decisión, o varias seguidas. Cada opción explica por qué |
| `verdad` | Mitos. Con `etiquetas: [Urgente, Puede esperar]` sirve para cualquier pareja: los botones salen sin marca verde ni aspa roja |
| `clasificar` | Separar en dos, tres o cuatro montones. Con `colores` hace de semáforo |
| `ordenar` | Pasos que tienen un orden |
| `emparejar` | Palabra con significado, problema con solución |
| `memoria`, `recuerda` | Ejercitar la memoria, y descansar entre cosas serias |
| `explorar` | Descubrir en una `foto`, un `mapa` o una `escena` dibujada con iconos |
| `dialogo` | Practicar una conversación. Lo mejor para tratar con gente |
| `historia` | Decisiones con consecuencias. Lo mejor para temas difíciles. Pregunta «¿Qué haces?»; con `pregunta: ¿Qué hace Rosa?` en la escena, lo que digas. Finales: `bien`, `regular`, `mal`, o `asi` si ninguno es mejor que otro |
| `encuentra` | Buscar la trampa en un SMS, un contrato, una factura. En `que`, sin número: «Hay 3» sale solo |
| `calcular` | Jugar con los números propios |
| `linea`, `pasos` | Algo que va por partes, en el tiempo o en orden |
| `lista`, `plan` | Llevarse algo hecho: una lista, un plan para imprimir. En `lista`, `cuantas: 3` si basta con marcar tres |
| `pelicula` | Un vídeo corto hecho con dibujos: las tomas pasan solas, con lo que se cuenta escrito debajo y leído si la voz está encendida. Bien para abrir un capítulo. De 3 a 24 tomas |
| `respirar`, `ritmo` | Relajación, RCP |
| `escribir` | Números, claves y el idioma que se aprende. No se traduce: no lo uses para palabras en español en un curso normal |
| `frases` | Oír y repetir frases en otro idioma |
| `adivina` | Sorprender con una cifra |
| `termometro` | Niveles: el enfado, el riesgo, el dolor |
| `dinero` | Pagar y dar el cambio con monedas |
| `movil` | Practicar en un móvil, un ordenador o un cajero de mentira |
| `formulario` | Rellenar un impreso con una ficha inventada |
| `sopa` | Descanso, sobre todo para mayores |
| `codigo` | HTML, JavaScript, Python y SQL de verdad |
| `propio` | Tu HTML y tu JavaScript, cuando ninguna sirve |

En una `pelicula`, cada toma lleva `escena` (el fondo), `dice` (lo que se cuenta) y `sale`: gente y dibujos con su sitio `x`, de 0 a 100. Quien sale en dos tomas seguidas se mueve de un sitio al otro. Lo demás es opcional: `hora`, `norma` (un cartel amarillo), `titulo`, `globo`, `tam`, `y` y `entra` (izquierda, derecha, arriba o aparece). El `titulo` entra en grande y a los dos segundos baja a una franja: deja libre el quinto de abajo. Con `cuantos: 32`, un dibujo se repite en montón hasta 400 veces, y con la escena `lupa` se ve como por un microscopio; ahí `tam` puede llegar a 6. Con `mancha: true` en vez de `icono`, sale una salpicadura: con luz casi no se ve, y en una toma con `oscuro: true` brilla en verde, como con un tinte de prácticas. Con `mueve` (`sube`, `lados`, `gira` o `tiembla`), un dibujo no para quieto: sirve para enseñar un gesto, con el dibujo partido en capas en el mismo sitio.

**Solo enseñan:** `puntos`, `columnas`, `tabla`, `barras`, `telefonos`, `galeria`.

Ojo con `columnas`: `tono: bien` pone una marca verde en cada punto y `tono: mal`, un aspa roja. Son para «sí» y «no». Para comparar dos cosas que valen, `mar` y `sol`.

En `movil` y en `elegir`, no le des al botón bueno un color distinto: delata la respuesta.

Todos los campos, con sus límites, están en `herramientas/esquema.mjs`. Si algo está mal escrito, `revisar` dice qué y dónde.

### Una pieza propia

```yaml
propio:
  html: '<p>{{pide}}</p><div class="sitios"></div>'
  textos: { pide: Toca la balda de arriba, arriba: Arriba, abajo: Abajo, porque: "Lo ligero, arriba: si cae, no hace daño." }
  datos: { sitios: [{ clave: arriba, bien: true, icono: basket }, { clave: abajo, icono: package }] }
  js: |-
    const dice = Curso.respuesta();
    const bs = datos.sitios.map((x) => Curso.boton("opcion", () => {
      Curso.decir(dice, Curso.siNo(x.bien), x.bien ? textos.porque : "");
      if (x.bien) { bs.forEach((b) => (b.disabled = true)); fin(); }
    }, Curso.icono(x.icono), Curso.texto(textos[x.clave], Curso.crear("span"))));
    caja.querySelector(".sitios").append(...bs, dice);
  prueba: |-
    await toca(textos.arriba);
```

Dentro de `js` tienes `caja` (el elemento), `textos`, `datos` y `fin()`, que se llama al completarla. Y en `Curso`:

| | |
|---|---|
| `crear(etiqueta, atributos, …hijos)` | Un elemento. `onclick` y compañía van en los atributos |
| `boton(clase, alPulsar, …hijos)` | Un botón. Clases: `opcion`, `principal`, `suave` |
| `texto(frase, donde)` | Pone una frase con sus **negritas** y enlaces dentro de `donde` |
| `respuesta()` y `decir(donde, …trozos)` | El hueco para contestar, y decir algo en él: se ve, se anuncia y se lee en voz alta |
| `decirEn(frase, idioma, despacio)` | La dice con la voz de ese idioma aunque el altavoz esté apagado: para un botón «Oír» |
| `siNo(bien)` | «¡Eso es!» o «Casi», en su idioma |
| `icono(ruta)` | Un dibujo |
| `barajar(lista)`, `espera(ms)`, `animar(elemento, clase)` | Desordenar, esperar y repetir una animación (`tiembla`, `llega`) |
| `num(n)`, `euros(n)`, `idioma`, `L` | Números en su idioma, el idioma de la página y las palabras de los botones |

- **¿La misma pieza en varias pantallas?** Escribe su código una vez en `propias/simulador.js` (y `.css`) y pon `usa: simulador` en cada `propio`: llega delante de lo que lleve en `js`. El `css` de una pieza solo vale en su pestaña, y con `usa` va a todas.
- **Todo lo que se lee va en `textos`**, para poder traducirlo; en el HTML se pone con `{{nombre}}`. Lo que se escriba en `datos` se traduce solo si es igual que otra frase del curso. Los nombres que usa el código (`clave: comida`) no cambian, aunque también se lean en otro sitio; aun así, es más seguro que no sean una palabra: `k1`.
- En `datos`, un campo `icono: nombre` llega convertido en su ruta, listo para `Curso.icono(…)`. Solo si se llama `icono` (o `logo`): con otro nombre, o en una lista de nombres, no se encuentra. Un campo `personaje: { quien, nombre }` también llega con sus caras.
- **Los rótulos de un dibujo se leen en un móvil sin acercarse**: con un `viewBox` de 320 de ancho, `font-size` de 14 o más. Si no cabe, una palabra más corta o el rótulo fuera del dibujo; el francés ocupa un tercio más. Un texto de adorno (la marca de un bote) lleva `aria-hidden="true"`.
- **En un curso que enseña una lengua**, lo que se aprende se dice con `Curso.decirEn(frase, "es")`, nunca con `Curso.idioma`: la voz francesa no sabe leer español. Y sus letras, sílabas y frases van en una caja con `direction: ltr`: en la página en árabe, sin eso, «ma + r» se ve «r + ma» y el punto sale delante.
- **Una cuenta que escribe tu código** (`3 × 4 = 12`) va en un elemento con `dir="ltr"`: en la página en árabe, sin eso, se ve «12 = 4 × 3». Las que están en los `textos` o en el `html` ya salen bien solas.
- **Cada `<text>` lleva `text-anchor="middle"`** y su `x` en el centro del hueco. Sin eso, en árabe se escribe hacia el otro lado y se monta en lo que tenga delante. `probar` avisa de las dos cosas.
- Cada explicación se dice una vez: o en una línea de estado con `aria-live="polite"` o con `decir`, no en las dos.
- `html` sobra si lo pinta todo el `js`.
- `prueba` es código que la resuelve con las respuestas buenas, para que `probar` la juegue. Tiene lo mismo y además `await toca("texto del botón")` y `await espera(ms)`. Ponla siempre.
- **Tus clases, con un prefijo tuyo** (`cv-nombre`, no `nombre`): las del curso ya usan palabras corrientes y chocarían.
- Usa los colores de `curso.css` (`var(--mar)`, `var(--sol)`, `var(--tinta)`…). Tiene que funcionar con el dedo, con el teclado (botones de verdad) y en árabe, que va de derecha a izquierda: `inset-inline-start` en vez de `left`.

## Dibujos, gente y fotos

Hay más de 1.500 dibujos y 18 personajes. **Una pantalla sin foto no es una pantalla sin imagen:** casi todas llevan algo que mirar.

```bash
node curso.mjs iconos manzana mudanza enfado
```

```bash
node curso.mjs personajes
```

```bash
node curso.mjs fototeca cocina mercado
```

¿Falta un dibujo? Hazlo en SVG y déjalo en `dibujos/` del curso, con `viewBox` y solo formas, sin guiones ni nada de fuera. Se usa como los demás, con `mi-` delante: `dibujos/mano.svg` es `icono: mi-mano`.

La **fototeca** son las fotos que ya hay: las libres del harness (`fototeca/…`) y las de la propia Fundación (`fundacion/…`, si tienes al lado el repositorio de la web). Sin palabras, las lista todas. Se ponen por su nombre, con lo que se ve detrás:

```yaml
foto: fototeca/mercado-verdura | Un puesto con tomates, lechugas y papayas
```

Si la que necesitas no está y de verdad importa, búscala en Wikimedia Commons:

```bash
node curso.mjs fotos <carpeta> "food market stall"
```

Deja las candidatas numeradas en `fotos/_candidatas.jpg`. **Mira la hoja** y quédate con la que valga:

```bash
node curso.mjs fotos <carpeta> --coger 3 --nombre mercado
```

Commons limita mucho a los programas que no se identifican, y puede tardar varios minutos por búsqueda. Si defines `CURSOS_CONTACTO` con un correo o una web de contacto, va rápido. Si no contesta en cinco minutos, sigue sin esa foto: un dibujo, un personaje, una escena o un mapa también cuentan.

Una foto tuya va en `fotos/` y se apunta en `fotos/creditos.json`: `{ "mercado": { "texto": "Autor. Licencia", "url": "https://…" } }`.

- Entre tres y ocho fotos por curso, mejor si abren un capítulo.
- Encima de una actividad, en el móvil una foto es una franja. Si hay que fijarse en ella, dale su propia pantalla.
- Que enseñen lo que se cuenta, no «una persona sonriendo». Mejor sitios, objetos y manos que caras.
- **Nunca una persona reconocible en un tema que la señale**: violencia, pobreza, enfermedad, extranjería, delitos. Ahí, objetos, paisajes o personajes dibujados.

## Las preguntas

Doce o más por capítulo, y tres o cuatro opciones cada una.

Lo mismo vale para las decisiones de `ronda`, `elegir`, `historia` y `dialogo`: mejor tres opciones que dos, y todas de las que alguien elegiría. Si una es una tontería («no digo nada y cuelgo»), no se aprende nada al acertar.

- Preguntan **qué hacer en una situación**, no qué decía la pantalla 3.
- La situación le pasa a un personaje («A Rosa le llega un SMS…»), no a «tú». Las respuestas de los tests se guardan: nadie tiene que contestar si bebe, si debe dinero o si tiene miedo de alguien. En las pantallas sí se puede hablar de «tú».
- Cada pregunta se entiende sola: salen cuatro al azar, así que nada de «¿Y en ese caso?» ni «la regla de antes».
- Una respuesta con coma va entre comillas dentro de una lista: `no: ["Una carta mía, que queda mejor", …]`. Sin ellas son dos respuestas.
- Las malas son errores que la gente comete de verdad, y se parecen a la buena en largo y en tono. Si la buena es siempre la más larga, se acierta sin saber.
- Nada de «todas las anteriores»: las opciones salen barajadas.
- `por` explica el motivo en una frase. No repite la respuesta.
- Todo lo que se pregunta está en el capítulo.

### Las del examen final

El examen saca sus preguntas de las de todos los capítulos. En un curso largo puede llevar además preguntas suyas, más elaboradas, que no salen en ningún test. Van en `examen.yaml`, al lado de `curso.yaml`:

```yaml
muestra: 10                       # de las que enseña el examen, cuántas son de aquí: hace falta escribir el triple
preguntas:
  - capitulo: 02-en-la-playa      # el que hay que repasar si se falla
    p: "Mira la hoja. ¿Qué falta?"
    papel: { titulo: Nevera 2, tabla: [[Día, Grados], [Lunes, 3 °C], [Martes, Sin apuntar]] }
    si: La toma del martes
    no: [La del lunes, La firma de quien limpia]
    por: El martes nadie la miró.
```

- Casos: un `papel` delante y algo que decidir con lo que dice. Mejor si juntan dos capítulos.
- Las mismas de cada capítulo: la plataforma las reparte.
- Con el curso en `borrador` y su `examen.yaml` escrito, el examen ya se puede ensayar en la plataforma, sin nota ni certificado.

## Al terminar

```bash
node curso.mjs revisar <carpeta>
```

```bash
node curso.mjs construir <carpeta>
```

```bash
node curso.mjs probar <carpeta>
```

Arregla los errores y los avisos. Luego **mira las hojas de `vistas/`**: es lo que verá la gente. ¿Hay pantallas pobres, repetidas, con el texto apretado? ¿Se entiende sin leer el dossier? Cámbialo.
