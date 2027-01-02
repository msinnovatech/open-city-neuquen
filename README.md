# Open City · Neuquén, hecha entre todos

**Sumá tu cuadra al juego.** Open City es un juego gratuito en 3D de la ciudad real de Neuquén. Se juega en el navegador: **[opencity.msinnovatech.com.ar](https://opencity.msinnovatech.com.ar)**.

La ciudad tiene casi 195 mil edificios y la mayoría todavía es genérica. Con tus fotos y una IA como Claude o Codex podés hacer que se parezcan a los de verdad. **No hace falta saber programar.**

![Una torre genérica se convierte en la real, pieza por pieza](docs/img/armado.gif)

## Cómo funciona

![El recorrido: fotos, ubicación, archivo, prueba, revisión y juego](docs/img/flujo.svg)

Cada edificio o plaza es **un archivo de texto** que dice qué piezas tiene: paredes, ventanas, carteles, toboganes, bancos. El juego lo lee y lo dibuja. Acá no hay código del juego ni fotos de nadie.

## Elegí tu camino

| Si… | Hacé esto |
|---|---|
| Tenés **Claude Code** o **Codex** | Seguí los pasos de abajo |
| Usás **Claude o ChatGPT en la web o el celular** | [Guía sin instalar nada](docs/sin-instalar.md) |
| Solo querés **mandar fotos** | Entrá al juego, parate frente al lugar y tocá **Mejorar este lugar** (tecla `I`) |
| Encontraste un **error** | [Abrí un issue](../../issues/new/choose) |

## Tu primer aporte

Necesitás [Node 22.15 o más nuevo](https://nodejs.org), [Claude Code](https://code.claude.com/docs) o [Codex](https://developers.openai.com/codex), y una cuenta de GitHub.

1. Hacé un **fork** de este repo (botón *Fork*, arriba a la derecha) y clonalo.
2. Sacá 3 o 4 fotos desde la vereda: una de frente y una desde cada esquina. Ponelas en una carpeta `fotos/` dentro del repo. Git la ignora.
3. Abrí tu asistente en la carpeta del repo y escribí:

   | Qué querés hacer | Claude Code | Codex |
   |---|---|---|
   | Un edificio, una casa o un negocio | `/edificio` | `$edificio` |
   | Una plaza, unos juegos o un monumento | `/espacio` | `$espacio` |
   | Un vecino inventado que charle con los jugadores | `/personaje` | `$personaje` |

   Con Codex, leé antes [esta nota](docs/codex.md): hay que darle permiso para usar internet.

4. Te pregunta **dónde queda**, mide sobre las fotos, escribe el archivo y te lo muestra en el juego.
5. Cuando te guste, pedile que prepare el **pull request**.

### Si tus fotos no tienen ubicación

Es lo normal. El asistente te pide la dirección, la esquina o una referencia, y te muestra un plano numerado para que elijas.

![Plano con los edificios numerados](docs/img/plano.svg)

## Qué entra y qué no

![Lo que sí y lo que no](docs/img/reglas.svg)

Se hacen **edificios, plazas y otros espacios, y personajes**. Para cambiar una calle o el terreno, [abrí un issue](../../issues/new/choose) o mandá fotos desde el juego.

El detalle está en [CONTRIBUTING.md](CONTRIBUTING.md). Una persona mira cada aporte antes de que entre.

## Qué hay acá

| Carpeta | Qué tiene |
|---|---|
| `edificios/` | Un archivo por edificio |
| `espacios/` | Un archivo por plaza, juegos o monumento |
| `personajes/` | Un archivo por vecino inventado |
| `docs/` | Las guías: [edificios](docs/guia-edificios.md), [espacios](docs/guia-espacios.md), [personajes](docs/guia-personajes.md), [ubicación](docs/ubicacion.md) |
| `herramientas/` | `ubicar`, `validar` y `probar` |
| `formato/` | Copia de las reglas con las que el juego lee los archivos. No se edita acá |

## Licencia

Los edificios, espacios y personajes son [CC BY-NC 4.0](LICENSE.md): se pueden usar y modificar nombrando a sus autores, **pero no vender**. El código del juego no está en este repo y no tiene licencia abierta. Quiénes deciden y cómo: [GOBERNANZA.md](GOBERNANZA.md).

Datos del mapa: © [OpenStreetMap](https://www.openstreetmap.org/copyright) y Overture Maps (ODbL), Google Open Buildings (CC BY 4.0), Servicio Georef de Argentina.
