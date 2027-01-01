# Guía de edificios

Un edificio es un archivo, `edificios/<id>.json`. Dice qué edificio del mapa es y qué piezas tiene. El juego rechaza todo lo que no esté en esta guía.

## Un ejemplo corto

```json
{
  "id": "casaConToldo",
  "name": "Casa con toldo verde",
  "author": "Como quieras aparecer",
  "walls": {"front": [[17.2, 226.9], [17.2, 237.2]]},
  "colours": {"green": "#3f7a4f"},
  "parts": [
    {"part": "paint", "colour": "#e9e7e0"},
    {"part": "box", "wall": "front", "x": -2, "y": 1.03, "out": 0.1, "size": [0.9, 2.05, 0.1], "colour": "dark"},
    {"part": "window", "wall": "front", "x": 1.5, "y": 1.6, "size": [1.6, 1.2], "panes": 2, "frame": "white"},
    {"part": "box", "wall": "front", "y": 2.7, "out": 0.6, "size": ["w-1", 0.12, 1.2], "colour": "green"}
  ]
}
```

## El archivo

| Clave | Qué es |
|---|---|
| `id` | El nombre del archivo. Corto, sin espacios ni acentos: `casaConToldo` |
| `name` | Qué edificio es. Una casa particular lleva un nombre genérico |
| `author` | A quién agradecer, como quiera aparecer. Optativo |
| `walls` | Las paredes, cada una con sus dos puntas `[x, z]`, **de izquierda a derecha vistas desde la calle**. Se copian de `ubicar.mjs`: así se encuentra el edificio |
| `keepShops` | `true` si solo dibujás los pisos de arriba y querés que queden los negocios que nombra el mapa |
| `colours` | Nombres para los colores que se repiten. Ya existen `white`, `glass`, `dark` y `silver` |
| `parts` | Las piezas |

## Cómo se ubica una pieza

Parate en la vereda y mirá la pared:

- **`x`** va de costado, desde el **medio** de la pared. Positivo es a la derecha.
- **`y`** va hacia arriba, desde el piso.
- **`out`** viene hacia vos.
- **`size`** es ancho, alto y profundidad. Ventanas y carteles llevan solo ancho y alto.

Todo está en metros. Una caja se ubica por su **centro**: una puerta de 2,05 m apoyada en el piso va en `y: 1.03`.

Una medida puede ser un número o una cuenta con `w` (ancho de la pared) y `h` (altura del edificio): `"w-0.6"`, `"0.5h+2.1"`.

Para repetir, `x`, `y` y `out` aceptan una lista, `[-3, 0, 3]`, o un reparto parejo, `{"from": -4, "to": 4, "count": 6}`.

## Las piezas

| Pieza | Qué dibuja |
|---|---|
| `paint` | Pinta todas las paredes con `colour` y remata el borde (`coping`) |
| `tower` | Pisos de ventanas en todas las paredes, algunas con luz de noche. `from` es dónde empiezan. Se ajusta con `floor`, `gap`, `pane` y `rise`. `balconies` y `blank` nombran paredes |
| `box` | Una caja: puerta, toldo, viga, zócalo |
| `window` | Un marco (`frame`) con vidrios (`panes`) |
| `volume` | Un cuerpo que el mapa no tiene: un piso alto, un voladizo, un porche |
| `drawing` | Un cartel o un mural hecho con formas. Nunca una imagen |
| `slats` | Tablitas horizontales `from` una altura `to` otra, una cada `step` |
| `sign` | Un `text` pegado a la pared |
| `blade` | Un `text` que cruza la vereda y se lee de los dos lados |

Un `drawing` usa un `canvas` en puntos, contados desde arriba a la izquierda, y hasta 60 `shapes`: `rect` (`at`, `size`), `disc` (`at`, `radius`), `polygon` (`points`) y `text` (`text`, `at`, `height`, `width`, `align`). Con `lit` tiene luz propia.

## Dos alturas

Una casa con terraza tiene una parte baja y una alta, y el mapa conoce una sola altura. El mapa se queda con la **parte baja** y la alta se agrega con `volume`: `from` y `to` son las alturas, `out` es dónde está su frente y `depth` cuánto va hacia atrás.

Si el mapa tiene la altura equivocada, avisalo en el pull request: la corrige el responsable.

## Medir desde una foto

- Una puerta mide unos 2,05 m, y un piso, entre 2,8 y 3 m.
- El ancho del frente lo da `ubicar.mjs`. Con eso sacás la proporción de todo lo demás.
- Medí sobre una foto de frente. En una foto de costado, lo que está lejos se ve más chico.
- Elegí colores un tercio más claros que los de la foto: el juego los oscurece.

## Consejos

- De lo grande a lo chico. Con 8 a 30 piezas se reconoce casi cualquier edificio.
- Contá bien las ventanas: es lo primero que se nota.
- No dibujes lo que está de paso: autos, obras, basura, gente.
- Poné una cosa apenas delante de la otra (`out` 0.05, 0.12, 0.2) para que no parpadeen.

Para mirar: [columbia.json](../edificios/columbia.json) es un negocio, [beigeCorner.json](../edificios/beigeCorner.json) una casa en esquina y [eagle.json](../edificios/eagle.json) una torre.
