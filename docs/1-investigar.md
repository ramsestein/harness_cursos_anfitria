# 1. Investigar: el dossier

El dossier es un documento con **todo** lo que el curso tiene que contar. Quien escriba el curso no buscará nada más: lo que no esté aquí no estará en el curso.

```bash
node curso.mjs nuevo <carpeta> --id mi-curso --titulo "Mi curso"
```

Si la carpeta ya existe, `nuevo` no hace falta. Escribe `dossier.md` y, al terminar:

```bash
node curso.mjs dossier <carpeta>
```

Revisa que esté completo y hace `dossier.pdf`.

## Cómo se busca

1. **Piensa qué necesita saber hacer** la persona al acabar. Entre tres y ocho cosas concretas. Todo lo demás sobra.
2. **Busca en fuentes oficiales primero**: ministerios, Gobierno de Canarias, cabildos, ayuntamientos, BOE, Seguridad Social, SEPE, AEAT, INCIBE, Banco de España, OMS, AEMPS, AECC, Cruz Roja, universidades, sociedades médicas. Después, medios y entidades de confianza. Un blog cualquiera no es una fuente.
3. **Comprueba dos veces** lo que puede hacer daño si está mal: dosis, plazos, importes, teléfonos, requisitos, pasos de una emergencia. Dos fuentes, o la oficial.
4. **Mira la fecha.** Di de qué año es cada importe o plazo, y si cambia cada año.
5. **Lo de aquí, de aquí.** Si el tema tiene algo propio de Canarias (ayudas, IGIC, 112, transportes, palabras), va lo de Canarias.
6. Si dos fuentes no dicen lo mismo, apúntalo y quédate con la oficial. Si no hay forma de saberlo, dilo y **no lo pongas**.

Los buscadores devuelven resúmenes. Para un dato delicado, abre la página. Si una web no se deja abrir, busca el mismo dato en otra también oficial. Si solo lo tienes por el resumen del buscador, vale si dos fuentes distintas dicen lo mismo; si es una sola y puede hacer daño, no lo pongas. No hace falta avisar en cada línea: dilo una vez, en «Fuentes».

Para leer una página o un PDF entero, sin resumir:

```bash
node curso.mjs leer <dirección>
```

```bash
node curso.mjs leer <dirección> plazo solicitud
```

```bash
node curso.mjs leer <dirección> --enlaces
```

Con palabras da solo los trozos donde salen; con `--enlaces`, adónde lleva esa página. Si un sitio no se deja leer, no insistas por otro camino: busca otra fuente.

### Lo que no necesita fuente, y lo que sí

- **Conocimiento general**: cómo se pone una negrita, cómo se escucha a alguien, qué es un bucle. Se escribe sin buscar, y en «Fuentes» se dice: «Los capítulos 1 y 2 son conocimiento general».
- **Lo que cambia o puede hacer daño**: cifras, plazos, teléfonos, leyes, salud. Con fuente vista de verdad, o no se pone. Muchas veces basta con decirlo en general y mandar a preguntar a quien lo sabe: «el plazo está en la carta; si no lo ves, pregunta en el 012».
- **Nunca se cita una dirección que no se ha visto**, ni en una página ni en un resultado del buscador.

## Qué lleva

Con estos títulos, que la orden comprueba:

```markdown
# Título del curso

## Para quién es y qué se lleva
Quién lo hará, qué sabe ya, qué le preocupa. Lo que sabrá hacer al acabar.

## Capítulo 1: …
Todo lo que cuenta ese capítulo, explicado de verdad, con los datos, los pasos exactos,
los casos y los porqués. Cada dato importante, con su fuente detrás.

## Capítulo 2: …

## Errores y mitos frecuentes
Lo que la gente cree y no es. De aquí salen los «¿verdad o mentira?» y las respuestas malas de los tests.

## Situaciones para practicar
Casos que pasan de verdad: una llamada, una carta, una discusión, una compra. Con sus detalles, para hacer diálogos e historias.

## Ideas para hacerlo interactivo
Qué se puede clasificar, ordenar, calcular, buscar en un documento, practicar en un móvil de mentira…

## Fotos que harían falta
Cinco o seis cosas que merece la pena ver de verdad, una por línea: dos o tres palabras en inglés y lo que tiene que verse.
- food market stall | Un puesto de fruta y verdura

## Palabras difíciles
Las que haya que usar, explicadas en una línea.

## Fuentes
Título, quién lo publica, dirección y fecha de consulta.
```

**Cuánto:** entre 3.000 y 5.500 palabras, sin contar las direcciones. Suficiente para que quien escriba el curso no tenga que inventar ni un ejemplo.

## Temas delicados

- **Violencia, salud mental, adicciones, situación administrativa:** solo fuentes especializadas (Ministerio de Igualdad, Instituto Canario de Igualdad, sociedades médicas, colegios de la abogacía, ACNUR, Cruz Roja). Los teléfonos, comprobados uno a uno.
- **Salud:** nada de dosis ni de diagnósticos por cuenta propia. Señales de alarma y a quién llamar, sí.
- **Leyes:** la norma vigente, con su nombre y su fecha. Si acaba de cambiar, dilo.
