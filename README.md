# Open City · Neuquén, hecha entre todos

**¿Conocés Neuquén? Ayudanos a hacerla real.** Open City es un juego gratuito en 3D de la ciudad real de Neuquén. Se juega en el navegador: **[opencity.msinnovatech.com.ar](https://opencity.msinnovatech.com.ar)**.

La ciudad tiene casi 195 mil edificios y la mayoría todavía es genérica. Con tus fotos y una IA como Claude o Codex podés hacer que se parezcan a los de verdad. **No hace falta saber programar.**

![Una torre genérica se convierte en la real, pieza por pieza](docs/img/armado.gif)

## Cómo funciona

![El recorrido: fotos, ubicación, archivo, prueba, revisión y juego](docs/img/flujo.svg)

Cada edificio o plaza es **un archivo de texto** que dice qué piezas tiene: paredes, ventanas, carteles, toboganes, bancos. El juego lo lee y lo dibuja. Acá no hay código del juego ni fotos de nadie.

## Cómo sumar tu lugar

Necesitás [Claude Code](https://code.claude.com/docs) o [Codex](docs/codex.md), y una cuenta gratis de GitHub.

**1. Sacá fotos** desde la vereda: una de frente y dos de costado. De una plaza, entre 4 y 8.

**2. Pegale esto a Claude, junto con tus fotos:**

```text
Quiero sumar este lugar al juego Open City Neuquén. Te paso mis fotos.
Cloná https://github.com/msinnovatech/open-city-neuquen, seguí su AGENTS.md
y encargate de todo lo técnico. Preguntame solo lo que necesites.
```

**3. Contestale** qué lugar es, mirá cómo quedó y decile qué cambiar o que lo mande.

Eso es todo. Claude instala lo que falte, hace el archivo y lo manda. GitHub le agrega las imágenes, una persona lo mira y entra al juego.

### Otras formas

| Si… | Hacé esto |
|---|---|
| Solo querés **mandar fotos** | Entrá al juego, parate frente al lugar y tocá **Mejorar este lugar** (tecla `I`) |
| Usás **Claude o ChatGPT sin instalar nada** | [Esta guía](docs/sin-instalar.md) |
| Querés inventar **un vecino** que charle | Lo mismo, pidiéndole un personaje |
| Se te ocurre una **misión** o una historia | [Proponela acá](../../issues/new?template=6-idea.yml). Las misiones las arma el responsable del juego |
| Encontraste un **error** | [Abrí un issue](../../issues/new/choose) |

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

## Quién lo hace y contacto

Open City lo hace [Marcos Soto](https://marcosdh1987.github.io/cv/), ingeniero en sistemas, de MS InnovaTech. Si querés usar el proyecto con **fines académicos**, en una clase o en una investigación, o proponer algo en conjunto, escribile desde [su web](https://marcosdh1987.github.io/cv/) o mirá [su perfil de GitHub](https://github.com/marcosdh1987).

## Licencia

Los edificios, espacios y personajes son [CC BY-NC 4.0](LICENSE.md): se pueden usar y modificar nombrando a sus autores, **pero no vender**. El código del juego no está en este repo y no tiene licencia abierta. Quiénes deciden y cómo: [GOBERNANZA.md](GOBERNANZA.md).

Datos del mapa: © [OpenStreetMap](https://www.openstreetmap.org/copyright) y Overture Maps (ODbL), Google Open Buildings (CC BY 4.0), Servicio Georef de Argentina.
