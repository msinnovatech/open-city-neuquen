# Aportar sin instalar nada

Se puede hacer un edificio con Claude o ChatGPT, en la web o el celular. La diferencia es que no lo vas a ver en el juego antes de mandarlo.

1. Abrí un **[issue "Quiero sumar un edificio"](../../../issues/new/choose)** y decí dónde queda. Si es una casa particular, poné solo la esquina. Alguien te responde con las paredes del edificio en el mapa.
2. Empezá un chat en [claude.ai](https://claude.ai) o en [chatgpt.com](https://chatgpt.com). Adjuntá tus fotos y pegá el contenido de estos dos archivos: [guia-edificios.md](guia-edificios.md) y [columbia.json](../edificios/columbia.json).
3. Pegá esto, con las paredes que te pasaron:

   ```
   Armá el archivo JSON de este edificio para Open City, siguiendo la guía.
   Usá solo lo que se ve en mis fotos y decime qué medidas estimaste.
   Las paredes son:
   ```

4. En GitHub entrá a la carpeta [`edificios/`](../edificios), tocá **Add file → Create new file**, poné de nombre `<id>.json` y pegá el resultado. GitHub arma el fork solo.
5. Tocá **Propose changes** y abrí el pull request. Si la revisión marca un error, copiáselo a la IA y pegá la corrección.

Para una **plaza o un monumento** es igual, con el issue "Quiero sumar una plaza", la [guía de espacios](guia-espacios.md), el ejemplo [plazaDelPerro.json](../espacios/plazaDelPerro.json) y la carpeta [`espacios/`](../espacios).

¿Es mucho? Mandá solo las fotos desde el juego: parate frente al lugar y tocá **Mejorar este lugar**. Eso también ayuda.
