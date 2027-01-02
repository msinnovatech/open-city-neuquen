# Guía de espacios

Una plaza, unos juegos, un monumento o un parque es un archivo, `espacios/<id>.json`. Dice dónde está, qué saca del mapa y qué piezas tiene. El juego rechaza todo lo que no esté en esta guía.

## Un ejemplo corto

```json
{
  "id": "plazaChica",
  "name": "Plaza con banco y tobogán",
  "author": "Como quieras aparecer",
  "at": [1066, -742],
  "area": [[-10, -8], [10, -8], [10, 8], [-10, 8]],
  "clear": [[[-6, -5], [6, -5], [6, 5], [-6, 5]]],
  "trees": [[8, 6, 7, 5]],
  "colours": {"rubber": "#35654a", "red": "#c92f2c"},
  "pieces": [
    {"piece": "ground", "at": [0, 0], "size": [9, 7], "colour": "rubber"},
    {"piece": "tube", "points": [[-2, 2.2, 0], [0, 1.4, 0], [2, 0.5, 0]], "radius": 0.45, "colour": "red"},
    {"piece": "group", "at": [[-4, 0, 6], [4, 0, 6, 180]], "pieces": [
      {"piece": "box", "at": [0, 0.24, 0], "size": [1.8, 0.48, 0.5], "colour": "concrete"},
      {"piece": "solid", "at": [0, 0, 0], "size": [1.8, 0.5, 0.5]}
    ]}
  ]
}
```

## El archivo

| Clave | Qué es |
|---|---|
| `id`, `name`, `author` | Como en un edificio |
| `at` | El punto del mapa desde donde se mide todo lo demás. Lo da `ubicar.mjs --espacio` |
| `area` | El contorno. Nada puede salirse más de 1,5 m. Hasta 60 puntas, a menos de 150 m de `at` |
| `clear` | Zonas donde se sacan los árboles, los juegos y las canchas que el mapa puso sin saber |
| `trees` | Árboles que sí están: `[x, z, altura, ancho de la copa]` |
| `colours` | Nombres para los colores. Ya existen `white`, `dark`, `metal`, `concrete`, `wood` y `grass` |
| `pieces` | Las piezas |

Si la plaza es grande, hacé solo una parte: el `area` es lo que dibujás, no toda la manzana.

## Cómo se ubica una pieza

Todo está en metros desde `at`, mirando el plano con el norte arriba:

- **`x`** crece hacia el **este** (derecha) y **`z`** hacia el **sur** (abajo).
- **`y`** es la altura desde el piso. Una caja se ubica por su centro.
- Un lugar es `[x, y, z]`. Un cuarto número la **gira**, en grados, como las agujas del reloj vistas desde arriba.
- `box`, `text`, `solid` y `group` aceptan una lista de lugares: se dibuja una en cada uno.

## Las piezas

| Pieza | Qué dibuja |
|---|---|
| `ground` | Piso de un color, por sus `points` `[x, z]`, o un óvalo con `at` `[x, z]` y `size`. `layer`, de 1 a 9, dice cuál va arriba |
| `box` | Según `form`: `box` (caja), `cylinder`, `cone` o `ball`. `size` es ancho, alto y profundidad. `tilt` levanta el lado de `x`, y `lean` inclina la punta hacia `z`, en grados |
| `boards` | Una cara plana hecha de tablas. `corners` son sus cuatro puntas: abajo a la izquierda, abajo a la derecha, arriba a la derecha y arriba a la izquierda. `count` es cuántas tablas, y los `colours` se van turnando. Con `mirror` se repite del otro lado de `z` |
| `tube` | Un tubo que pasa por sus `points`: un tobogán, una baranda. Con `closed` es una rueda |
| `text` | Un `text` parado, que se lee desde el sur si no se gira |
| `solid` | Lo que no se puede atravesar. No se ve. **Sin esto, todo se atraviesa** |
| `group` | Varias `pieces` juntas, medidas desde su propio lugar. Se repite y se gira entero |

El límite de un archivo es 300 piezas, 900 cajas, 4000 triángulos de tablas (cada tabla son dos), 12 tubos, 60 pisos, 4 textos y 80 sólidos.

## Medir desde las fotos

1. **Buscá una escala:** una persona adulta mide 1,70 m; un banco, 45 cm de alto; un tablón, unos 10 cm de ancho.
2. **Ubicá a quien sacó la foto** en el plano cuadriculado: qué sendero, qué esquina, hacia dónde miraba. El largo de las sombras y los edificios del fondo ayudan.
3. **Cruzá dos fotos.** Una sola da la dirección de cada cosa, y dos dan el lugar.
4. Lo que no se ve en ninguna se pregunta.

Después, `probar` saca capturas desde esos mismos puntos, y se comparan lado a lado:

```bash
node herramientas/probar.mjs miPlaza --desde "0,-7,148" --desde "34,0,246"
```

Cada `--desde` es `x,z,rumbo`: 0 mira al norte, 90 al este, 180 al sur y 270 al oeste.

## Consejos

- De lo grande a lo chico: piso, lo más alto, los juegos, los bancos y los árboles.
- Una figura grande va en un `group`, mirando hacia `x`. Después se gira entera.
- Elegí colores como los de la foto, o apenas más oscuros: al sol del juego se aclaran.
- Lo que se repite (bancos, tachos, faroles) va en un `group` con una lista de lugares.
- Poné un `solid` a lo grande. A un tobogán, no: así se puede pasar por abajo.
- No dibujes lo que está de paso: obras, vallas, basura, gente, grafitis.
- Calles y desniveles del terreno todavía no se pueden cambiar: para eso, un issue.

Para mirar: [plazaDelPerro.json](../espacios/plazaDelPerro.json).
