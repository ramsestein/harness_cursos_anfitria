# 4. Traducir

Los cursos salen en español, francés, inglés y árabe. El español es el que manda.

```bash
node curso.mjs textos <carpeta>
```

Deja `es.txt`: una línea por texto, con su clave, un tabulador y el texto.

```
0k3f9ab	Una fruta blanda no está mala.
1x02bcd	Se mira, se huele y se corta.
```

Escribe `fr.txt`, `en.txt` o `ar.txt` **con las mismas claves**, una línea por texto y un tabulador entre medias:

```
0k3f9ab	Un fruit mou n’est pas forcément abîmé.
```

Y compruébalo:

```bash
node curso.mjs textos <carpeta> --idioma fr
```

Si falta algo, lo deja en `fr.falta.txt`: tradúcelo y **añádelo** a `fr.txt`. Al cambiar una frase en español solo hay que volver a traducir esa.

## Cómo

- **Que suene escrito en ese idioma**, no traducido. Cambia el orden y la frase entera si hace falta, pero no el dato.
- Igual de sencillo y de corto que el español. Muchas de las personas que lo leen no lo tienen como primera lengua.
- Francés: de *vous*, con espacio antes de `? ! : ;`. Inglés británico. Árabe estándar moderno, sencillo, sin vocales salvo si hay duda; las cifras, 0-9.
- En árabe y francés, cuida el género: busca formas que valgan para cualquiera.
- `**negrita**`, `` `código` ``, `[enlaces](…)`, `⏎` (salto de línea) y los números se dejan como están. Lo que va en `` ` `` no se traduce, salvo las fórmulas de una hoja de cálculo: ahí, los nombres de las funciones y de los datos son los que se ven en la hoja en ese idioma.
- **Los nombres oficiales de aquí se quedan en español**, con la explicación detrás la primera vez: *empadronamiento (registration at the town hall)*. La persona los verá así en la ventanilla. También SEPE, NIE, DNI, IGIC, guagua.
- Los nombres de personas, calles, playas y pueblos no se tocan. En árabe también van en letras latinas, para poder reconocerlos en un cartel. Tenerife y las islas, sí, en árabe.
- Hay líneas que son trozos de una misma frase (un SMS con partes marcadas). Van seguidas en `es.txt`: tradúcelas pensando en cómo quedan juntas.
- **Si el curso enseña un idioma**, lo que se aprende no se traduce: en un curso de español, la frase española se queda y se traduce lo que la explica. Si algo pierde el sentido en tu idioma (una pregunta sobre cómo se dice una palabra), deja la palabra en español y di que es español.
  Decide **una sola vez, para los tres idiomas**, qué líneas se quedan en español (lo que hay que decir, oír, leer o elegir en español) y cuáles se traducen (títulos, instrucciones, explicaciones, preguntas). Si cada idioma lo decide por su cuenta, a uno le llega la frase española y a otro no.
- En los demás cursos se traduce todo, también lo que dicen los personajes entre comillas.
- En el fichero va solo la traducción: ni comentarios, ni «→ mejor así», ni puntos suspensivos en lugar del texto. La comprobación lo rechaza, y avisa de las líneas que siguen en español cuando los otros idiomas sí las traducen.
- Si un ejercicio pide escribir o encontrar un texto exacto que no está en `es.txt` (un titular dentro de un código, por ejemplo), déjalo como está: si no, la corrección falla.
- Las palabras de una sopa de letras: una sola palabra, de 12 letras como mucho.
- Sin rayas largas (—).
- Las opciones de una pregunta tienen que seguir pareciéndose en largo.

## Repasarlas

Con los tres hechos, repásalos con otros ojos: línea a línea, español y traducción juntos, buscando solo lo que está mal (dice otra cosa, pierde un «no», cambia una cifra, es de otra línea, se ha quedado en español). Hazlo en dos pasos: primero apunta **solo las claves** de las dudosas y después vuelve a traducir esas. Corregir a la vez que se busca es como se cuelan los comentarios dentro del texto.

## Al terminar los tres

```bash
node curso.mjs todo <carpeta>
```

Abre el curso en los cuatro idiomas. En francés y en inglés se busca que nada se salga; mira además las hojas `vistas/ar-…`: ¿va de derecha a izquierda y se lee bien? Si un texto no cabe, se acorta en su `.txt`.
