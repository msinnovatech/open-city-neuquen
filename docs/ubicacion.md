# Dónde queda el edificio

**La foto nunca decide el lugar.** Muchas apps borran la ubicación al compartir, y cuando está puede errar decenas de metros: alcanza para pintar la casa del vecino.

![Plano con los edificios numerados](img/plano.svg)

## De más fácil a más difícil

| Qué sabés | Comando |
|---|---|
| Calle y altura | `node herramientas/ubicar.mjs "Alberdi 250"` |
| La esquina | `node herramientas/ubicar.mjs "Alberdi y Santa Fe"` |
| El punto en el mapa del celular | `node herramientas/ubicar.mjs --coordenadas -38.95,-68.06` |

Sale una lista y un plano numerado, `salida/ubicacion.svg`. En amarillo, los que se pueden hacer; en gris, los que ya están. El punto rojo es lo que buscaste.

## Una plaza o un monumento

Es lo mismo con `--espacio`. El plano muestra las plazas y los juegos del mapa. Al elegir una sale **cuadriculado en metros**, para anotar dónde va cada cosa.

```bash
node herramientas/ubicar.mjs --espacio "Alberdi y Santa Fe"
```

## Cómo estar seguro

- Contá los edificios desde la esquina, en el plano y en la calle.
- Fijate el ancho: cada paso largo es más o menos un metro.
- Mirá la forma: si tiene una entrada o un corte en la esquina, en el plano también se ve.
- Si la altura no coincide, no te preocupes: el mapa la estima.

Con el número elegido, `--elegir 3` da las paredes para copiar en el archivo.

## Si no aparece

- **El edificio no está en el mapa.** Abrí un issue: hay que sumarlo primero.
- **No sabés dónde es.** Abrí un issue "Edificio sin ubicar". Contá la zona y qué hay cerca, y quizás un vecino lo reconoce. Nunca lo hagas con una casa particular.
