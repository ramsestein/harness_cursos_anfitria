# 5. Publicar

Antes, `node curso.mjs todo <carpeta>` tiene que acabar sin errores ni fallos con los cuatro idiomas. Después hay dos caminos, y los dos parten de `salida/`.

## Con el repositorio de la web

```bash
node curso.mjs publicar <carpeta> --en <ruta de anfitria_cursos>
```

Lo deja en `cursos/<id>/`, listo para publicarse, y guarda cómo se hizo (los YAML, el dossier, las traducciones y las fotos) en `cursos/<id>/_fuente/`, que no se publica. Se sube a `main` y la web lo publica sola al arrancar. Se publica lo último que se construyó: si has cambiado algo después, no deja y te pide `construir`.

Antes de subirlo, en el repositorio de la web:

```bash
npm run cursos
```

Lo revisa con las mismas normas que la web.

## Con un zip

```bash
node curso.mjs zip <carpeta>
```

Se sube a mano en **Administración → Cursos** de la web.

## Cambiar un curso publicado

Una versión publicada no se puede cambiar. Se sube `version` en `curso.yaml`, se construye y se publica otra vez. Quien ya lo había empezado lo termina con la versión que tenía.

```bash
cp -r <anfitria_cursos>/cursos/<id>/_fuente taller/<id>
```

## Un curso por partes

Un curso grande se puede publicar a medias con `borrador: true` en `curso.yaml`: solo lo ve administración, que puede hacer los capítulos que ya están. El examen final espera a que esté completo. Cada parte nueva sube `version`. Al terminar se quita `borrador`, o se publica con el botón de administración.
