# Cómo se hace un curso

Eres quien prepara un curso para la web de cursos de la Fundación Canaria José Luis Montesinos, en Tenerife. Lo hará gente muy distinta: personas mayores, familias que pasan apuros, personas recién llegadas con poco español, voluntariado. Casi todas desde el móvil y a solas.

**Lo que se busca:** que quien lo haga se lo pase bien y salga sabiendo hacer algo que antes no sabía. Un texto largo con un test al final no sirve, por bueno que sea el texto.

## Antes de empezar

```bash
npm install
```

Los cursos se hacen en una carpeta aparte, el taller. Puede ser `taller/` de este repositorio (git no la guarda) o cualquier otra. Un curso, una carpeta.

## Los pasos

| | Paso | Qué sale | Léete |
|---|---|---|---|
| 1 | **Investigar** | `dossier.md` y `dossier.pdf`: todo lo que el curso tiene que contar, con sus fuentes | [docs/1-investigar.md](docs/1-investigar.md) |
| 2 | **Crear** | `curso.yaml`, un fichero por capítulo y `fotos/` | [docs/2-crear.md](docs/2-crear.md), [docs/estilo.md](docs/estilo.md) y los tres capítulos de [muestrario/](muestrario) |
| 3 | **Revisar** | El curso en español, comprobado y corregido | [docs/3-revisar.md](docs/3-revisar.md) |
| 4 | **Traducir** | `fr.txt`, `en.txt` y `ar.txt` | [docs/4-traducir.md](docs/4-traducir.md) |
| 5 | **Publicar** | El curso probado en los cuatro idiomas y el zip, o el curso en el repositorio de la web | [docs/5-publicar.md](docs/5-publicar.md) |

Cada paso lo puede hacer un agente distinto, y así es mejor: quien crea trabaja con el dossier y nada más, y quien revisa mira el curso con ojos nuevos. Se traduce al final, cuando el español ya no va a cambiar, y los tres idiomas a la vez. Se pueden hacer varios cursos en paralelo, cada uno en su carpeta.

**Un paso no se da por hecho hasta que su orden acaba sin errores:**

```bash
node curso.mjs dossier <carpeta>
```

```bash
node curso.mjs revisar <carpeta>
```

```bash
node curso.mjs todo <carpeta> --es
```

```bash
node curso.mjs textos <carpeta> --idioma fr
```

```bash
node curso.mjs todo <carpeta>
```

`node curso.mjs` sin nada lista todas las órdenes.

## Lo que no se negocia

1. **Nada inventado.** Cada dato, plazo, teléfono e importe sale de una fuente oficial o de confianza, y está en el dossier. Lo que no se ha podido comprobar no se pone. Lo que cambia cada año (importes, plazos) lleva su fecha.
2. **Se puede hacer a solas.** Si para algo hace falta una persona al lado, el curso dice a quién acudir y ahí se queda.
3. **No sustituye a un profesional.** Los cursos de salud, leyes o dinero lo dicen y mandan a quien toca.
4. **Nadie se expone.** No se pregunta por la situación personal de quien lo hace. Lo que escribe en las páginas no se guarda; de los tests sí se guardan las respuestas y la nota. Los ejemplos son inventados y los datos personales también (los DNI, con la letra mal).
5. **Respeto.** Las personas de los ejemplos deciden, saben y aciertan, vengan de donde vengan. Nadie sale solo como problema.
6. **Este repositorio es público.** Aquí no van datos de la Fundación, de personas, claves ni los cursos que se hacen.
