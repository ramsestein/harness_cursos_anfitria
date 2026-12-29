# Harness de cursos de la Fundación

Todo lo que hace falta para crear los cursos de la [Fundación Canaria José Luis Montesinos](https://fundacionjoseluismontesinos.org): del documento con la información al zip que se publica en la web de cursos.

Está pensado para que lo use un agente de IA leyendo solo este repositorio. Una persona puede seguir los mismos pasos.

```
investigar → dossier → el curso en YAML → revisar → traducir → probar → zip o publicar
```

## Para un agente

Lee [AGENTS.md](AGENTS.md). Ahí está el proceso entero y qué documento leer en cada paso.

Un ejemplo de lo que se le puede pedir: *«Lee https://github.com/ramsestein/harness_cursos_anfitria y haz un curso para personas mayores sobre cómo usar el cajero automático»*.

## Para una persona

Hace falta Node 20 o posterior y Chromium para las pruebas.

```bash
npm install
```

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
node curso.mjs
```

La última lista las órdenes. El curso de ejemplo está en [muestrario/](muestrario): lleva todas las piezas que hay, y es lo que se copia al escribir uno nuevo.

## Cómo son los cursos

- Varios capítulos cortos. Cada uno tiene de dos a cuatro pestañas, y cada pestaña, pantallas que se pasan de una en una.
- En más de la mitad de las pantallas hay algo que hacer: clasificar, hablar con un personaje, encontrar la estafa en un SMS, pagar justo, rellenar un formulario. Hay 28 actividades distintas.
- En español, francés, inglés y árabe. Se pueden escuchar, con la voz del propio móvil. La voz empieza apagada.
- Funcionan en un móvil, sin conexión con otras webs, sin guardar nada de quien los hace.
- Al final de cada capítulo hay un test, y al final del curso, un examen. Las preguntas salen al azar de un banco tres veces mayor.

## Qué hay aquí

| Carpeta | Qué es |
|---|---|
| `curso.mjs` | Las órdenes |
| `herramientas/` | Lo que hay detrás de cada orden |
| `piezas/` | El programa y el aspecto de las páginas |
| `docs/` | Cómo se hace cada paso |
| `plantillas/` | Con lo que empieza un curso nuevo |
| `muestrario/` | El curso de ejemplo, con todas las piezas |
| `.claude/skills/` | Los mismos pasos, como habilidades de Claude Code |
| `pruebas/` | `npm test` comprueba que el harness funciona |

## Licencias

Los dibujos son de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT) y [Circle Flags](https://github.com/HatScripts/circle-flags) (MIT). Los personajes, de [Avataaars](https://avataaars.com/), de Pablo Stanley, con [DiceBear](https://www.dicebear.com/). Las letras, Nunito y Cairo (OFL). Python se ejecuta con [Skulpt](https://skulpt.org/) (MIT) y SQL con [sql.js](https://github.com/sql-js/sql.js) (MIT). Los mapas salen del Instituto Geográfico Nacional y de Natural Earth. Cada curso lleva los créditos de sus fotos en la última pantalla.
