# Avisos en privado

Usá **[Security → Report a vulnerability](../../security/advisories/new)** para avisar sin que lo vea nadie más que quien mantiene el repo:

- una falla de seguridad de las herramientas o del juego;
- un dato personal, una foto o un contenido grave que se publicó acá;
- un problema de convivencia.

No lo cuentes en un issue: es público.

## Cómo se cuida este repo

- Los aportes son **datos, nunca código**. El juego lee una lista cerrada de piezas y rechaza lo demás.
- GitHub revisa cada PR con las herramientas de `main`, no con las del PR, sin claves y sin permiso de escritura.
- Un PR que toca algo fuera de `edificios/`, `espacios/` o `personajes/` no pasa la revisión automática.
- La vista previa corre solo en tu computadora y no manda nada al servidor del juego.

Antes de abrir el fork de otra persona con Claude Code o Codex, mirá qué cambió en `.claude/`, `.agents/`, `AGENTS.md`, `CLAUDE.md` y `herramientas/`: esos archivos dan instrucciones o se ejecutan en tu computadora.
