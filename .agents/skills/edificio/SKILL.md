---
name: edificio
description: Usar cuando alguien quiere sumar o mejorar un edificio, una casa o un negocio de Neuquén en el juego a partir de sus fotos ("/edificio", "tengo fotos de…", "quiero agregar mi cuadra"). Pregunta y confirma dónde queda, mide sobre las fotos, escribe edificios/<id>.json, lo valida, lo compara en el juego y prepara el pull request.
---

# Un edificio desde las fotos

Antes de escribir, leé `docs/guia-edificios.md`. Tomá `edificios/columbia.json` (negocio) o `edificios/eagle.json` (torre) como ejemplo.

## 1. Las fotos

Pedí 3 o 4: de frente y desde cada esquina. Leelas de `fotos/` o las que pegue la persona. Confirmá que son propias. Si falta un lado, seguí y decí qué va a quedar simple.

## 2. Dónde queda

**Siempre se pregunta**, aunque la foto traiga ubicación. De a una pregunta por vez, en este orden, hasta que alcance:

1. "¿En qué calle y altura queda, o en qué esquina?"
2. Si no sabe: "¿Qué hay enfrente o al lado? ¿Qué calles lo rodean?" Con eso armá una esquina.
3. Si tampoco: que abra un mapa en el celular, mantenga apretado el lugar y pase los dos números (`--coordenadas`).

Un cartel de calle o un número que se lee en la foto sirve para **proponer**, no para decidir.

```bash
node herramientas/ubicar.mjs "Alberdi 250"
```

Si hay más de un lugar posible, preguntá cuál y seguí con el `--punto` que da. Después:

- Pedile que abra `salida/ubicacion.svg` en el navegador y diga **qué número** es. Ayudala: "el tercero desde la esquina, de este lado".
- Compará el ancho del frente, la altura y la forma con la foto. Si no cierran, decilo y mirá los de al lado. Las medidas del mapa también pueden estar mal: gana lo que confirma la persona.
- Si aparece `[ya hecho]`, avisá: se mejora el archivo que existe, o se abre un issue si está en el código.
- Repetí el número y la calle, y **esperá el sí**.

Recién entonces pedí las paredes con `--elegir <número>`.

Si no se puede ubicar, no adivines. Ofrecé un issue "Edificio sin ubicar" con una descripción de la zona, para que otro vecino lo reconozca. Con una casa particular no se abre ese issue.

## 3. Medir

- Tomá una escala: una puerta mide unos 2,05 m, un piso unos 2,8 a 3 m, y el ancho del frente lo da el mapa.
- Anotá cada cosa con su distancia al medio de la pared y su altura. Lo más lejano se ve más chico: medí sobre la pared que está de frente.
- El juego oscurece: elegí colores un tercio más claros que los de la foto.

## 4. Escribir

- `id` corto, en camelCase y sin acentos. `author` es como la persona quiere aparecer; es optativo, preguntalo.
- De lo grande a lo chico: cuerpo, pisos, aberturas, carteles. Entre 8 y 30 piezas alcanza para casi todo.
- Dibujá el edificio, no lo que está de paso (obra, autos, basura, gente).
- Si tiene una parte más baja, leé "Dos alturas" en la guía.

## 5. Revisar y mirar

```bash
node herramientas/validar.mjs edificios/<id>.json
node herramientas/probar.mjs <id>
```

`probar` queda corriendo: lanzalo en segundo plano, pasale la dirección a la persona y esperá las tres capturas de `salida/`. **Abrilas y comparalas con las fotos**: proporciones, cantidad de ventanas, colores, carteles derechos. Corregí y repetí hasta tres veces. Después preguntale a la persona qué ve distinto.

Si la vista previa no está disponible, decí que el edificio está validado pero **sin ver**.

## 6. Mandarlo

Mostrá el archivo, los textos que se van a leer en el juego y el resumen del PR. Con el sí:

1. Rama `edificio/<id>`.
2. Commit de `edificios/<id>.json`, y de nada más.
3. Push a **su fork** y PR con la plantilla. La declaración de derechos la marca la persona, no vos.
