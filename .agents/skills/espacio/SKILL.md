---
name: espacio
description: Usar cuando alguien quiere sumar o mejorar una plaza, unos juegos, un parque o un monumento de Neuquén en el juego a partir de sus fotos ("/espacio", "tengo fotos de la plaza", "falta el tobogán"). Pregunta y confirma dónde queda, ubica cada cosa en un plano cuadriculado, escribe espacios/<id>.json, lo valida, lo compara en el juego con las fotos y prepara el pull request.
---

# Una plaza desde las fotos

Antes de escribir, leé `docs/guia-espacios.md` y mirá `espacios/plazaDelPerro.json`.

## 1. Las fotos

Pedí entre 4 y 8: una general desde cada lado, y una de cada cosa importante. Leelas de `fotos/` o las que pegue la persona. Confirmá que son propias.

## 2. Dónde queda

**Siempre se pregunta**, aunque la foto traiga ubicación. De a una pregunta por vez:

1. "¿Qué plaza es? ¿Entre qué calles está?"
2. Si no sabe: que abra un mapa en el celular, mantenga apretado el lugar y pase los dos números.

```bash
node herramientas/ubicar.mjs --espacio "Alberdi y Santa Fe"
node herramientas/ubicar.mjs --espacio --coordenadas -38.95,-68.06
```

- Pedile que abra `salida/ubicacion.svg` y diga **qué número** es. Repetí el número y las calles, y **esperá el sí**.
- Con `--punto` y `--elegir <número>` salen el `at`, el `area` y el plano cuadriculado. Si la persona va a hacer solo una parte, buscá un `--punto` cerca de esa parte.
- Si ya hay un archivo en `espacios/` para ese lugar, se mejora ese. Si en el juego ya se ve hecha y no hay archivo, está en el código: abrí un issue.

## 3. Ubicar cada cosa

- Anotá de cada foto desde dónde se sacó y hacia dónde mira, en metros del plano. Mostráselo a la persona: "esta la sacaste desde el sendero, mirando al suroeste, ¿sí?".
- Lo que aparece en dos fotos se ubica cruzando las dos direcciones.
- Hacé una lista corta: qué es, dónde va, cuánto mide y hacia dónde mira. Decí qué estimaste.

## 4. Escribir

- `id` corto, en camelCase y sin acentos. `author` es como la persona quiere aparecer; es optativo, preguntalo.
- De lo grande a lo chico. En `clear` va lo que el mapa puso mal; en `trees`, solo los árboles que se ven.
- Una figura va en un `group`, y lo que se repite, en un `group` con varios lugares.
- Poné `solid` en lo que no se atraviesa, nunca sobre una calle.
- Elegí colores como los de la foto, o apenas más oscuros: al sol del juego, pisos y juegos se aclaran.

## 5. Revisar y mirar

```bash
node herramientas/validar.mjs espacios/<id>.json
node herramientas/probar.mjs <id> --desde "x,z,rumbo" --desde "x,z,rumbo"
```

Un `--desde` por foto, hasta ocho. Sin ninguno, la mira desde los cuatro lados: hacelo también, al menos una vez. `probar` queda corriendo: lanzalo en segundo plano, pasale la dirección a la persona y esperá las capturas de `salida/`. **Abrilas y comparalas con las fotos**: qué tapa a qué, tamaños, hacia dónde mira cada cosa, colores. Corregí y repetí hasta tres veces. Después preguntale a la persona qué ve distinto.

Si la vista previa no está disponible, decí que está validado pero **sin ver**.

## 6. Mandarlo

Mostrá el archivo, los textos que se van a leer en el juego y el resumen del PR. Con el sí:

1. Rama `espacio/<id>`.
2. Commit de `espacios/<id>.json`, y de nada más.
3. Push a **su fork** y PR con la plantilla. La declaración de derechos la marca la persona, no vos.
