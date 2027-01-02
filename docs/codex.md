# Con Codex

El recorrido es el mismo que con Claude Code: las mismas preguntas, el mismo archivo y la misma revisión. Codex lee `AGENTS.md` solo y encuentra las skills en `.agents/skills/`.

| Qué | Claude Code | Codex |
|---|---|---|
| Sumar un edificio | `/edificio` | `$edificio` |
| Sumar una plaza | `/espacio` | `$espacio` |
| Sumar un vecino | `/personaje` | `$personaje` |
| Darle las fotos | Ponelas en `fotos/` o pegalas en el chat | Pegalas en el chat, o abrilo con `codex -i fotos/frente.jpg` |

## Permiso para internet

Codex corre los comandos sin internet, y `ubicar`, `validar` y `probar` leen el mapa publicado del juego. Abrilo así, solo para esta sesión:

```bash
codex -c 'sandbox_workspace_write.network_access=true'
```

También protege la carpeta `.git`: te va a pedir permiso para crear la rama y hacer el commit. Mirá que solo agregue tu archivo y aceptá. No hace falta darle acceso total a la computadora.

Si un comando falla con "fetch failed", es este permiso.
