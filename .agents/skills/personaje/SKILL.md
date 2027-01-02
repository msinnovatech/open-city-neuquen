---
name: personaje
description: Usar cuando alguien quiere sumar o cambiar un vecino del juego que charle con los jugadores ("/personaje", "quiero que haya un pochoclero en la plaza"). Define quién es, dónde está y qué dice, escribe personajes/<id>.json y lo valida.
---

# Un vecino nuevo

Leé `docs/guia-personajes.md` y tomá `personajes/kiosquero.json` como ejemplo.

1. **Quién es.** Un oficio o una costumbre de Neuquén, nombre de pila inventado, una forma de hablar. **Nunca una persona real**, ni con otro nombre si se la reconoce.
2. **Dónde está.** Preguntá la esquina o el lugar y buscalo: `node herramientas/ubicar.mjs "<esquina>"`. El punto que devuelve está en el medio de la calle. Elegí con la persona un lugar en la vereda o la plaza, fuera de la calzada y de los edificios, y confirmalo.
3. **Su día.** Dónde está a cada hora. Con dos o tres momentos alcanza.
4. **Qué dice.** Una charla corta que empiece en `start`, con 2 a 4 respuestas por turno. Que cuente algo de la zona que la persona sepa de verdad. Repasala con ella.
5. **No pongas `mind`:** hace que conteste una IA y tiene costo. Lo decide el responsable.
6. **Revisar:** `node herramientas/validar.mjs personajes/<id>.json` y después `node herramientas/probar.mjs <id> --sacar`, que deja capturas en `salida/`. Miralas: que no esté en la calzada ni dentro de una pared. Si no se pudo ver, decilo.
7. **Mandarlo**, como el paso 6 de la skill `edificio`, con la rama `personaje/<id>`.
