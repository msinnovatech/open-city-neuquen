# Guía de personajes

Un personaje es un archivo, `personajes/<id>.json`. Son **personas inventadas**. Lo que dicen va en español rioplatense.

| Clave | Qué es |
|---|---|
| `id`, `name`, `what` | El nombre del archivo, cómo se llama y quién es |
| `look` | `type` (`man`, `woman`, `old`, entre otros que acepta el juego), `height` (1 es 1,80 m), seis colores, y `sleeves` y `trousers`, `long` o `short` |
| `places` | Sus lugares con nombre, `[x, z]` en metros del juego, a menos de 120 m del primero |
| `routine` | Dónde está desde cada hora, en orden: `from`, `at` y, si hace falta, `by` (por dónde pasa), `look` (a qué lugar mira), `pose` (`Idle`, `Phone`, `Sit`, `Mate`) y `away` (se va cuando nadie mira) |
| `talk` | La charla, por turnos con nombre. Empieza en `start`. Cada turno tiene lo que hace (`do`) y las respuestas (`answers`). Una respuesta sin `go` termina la charla |

## Lo que puede hacer en un turno

| Acción | Qué pasa |
|---|---|
| `{"do": "say", "text": "…"}` | Habla, hasta 180 letras. Todos los turnos dicen algo |
| `{"do": "look", "at": "player"}` | Mira al jugador o a uno de sus lugares |
| `{"do": "go", "to": "<lugar>", "seconds": 15}` | Camina hasta ahí y después vuelve |
| `{"do": "wait", "seconds": 10}` | Se queda |
| `{"do": "mission", "id": "<misión>"}` | Ofrece una misión que ya existe |
| `{"do": "gift", "again": "…"}` | Da unos pesos, una vez por día |

`mind` (que conteste una IA) lo agrega solo el responsable, porque tiene costo.

Ejemplos: [kiosquero](../personajes/kiosquero.json), [taxista](../personajes/taxista.json), [matera](../personajes/matera.json).
