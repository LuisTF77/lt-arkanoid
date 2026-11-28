# Informe de comprensión (Etapa 6)

**What this proposes**

El documento propone un clon personal de Arkanoid (arcade de 1986) como web estática (HTML, JS y canvas, sin librerías ni compilación). Se juega con teclado, ratón o toque, en Windows y en el móvil. Se publica en Netlify con HTTPS para poder instalarla como PWA y usarla sin conexión. Incluye 20 niveles fijos, un jefe en el nivel 20 con tres fases y un editor de niveles propios que también funciona con toque. El código se divide en una simulación determinista de paso fijo, sin DOM, y módulos de dibujo, entrada, sonido y almacenamiento. Los niveles fijos y los propios usan el mismo esquema JSON. Las copias de seguridad se hacen exportando e importando JSON. La entrega va en 6 hitos y la verificación usa tests de Node, un bot y una prueba manual en el móvil.

**How the existing system works, per this document**

El documento no describe un sistema existente: es un proyecto nuevo (todos los archivos son "Create"). Lo único previo que menciona es un "brief" anterior, que proponía un `index.html` abierto con doble clic y que este diseño sustituye. No se dice dónde está ese brief. El arcade de 1986 es la referencia de comportamiento, pero sus reglas concretas (rebote, aceleración, puntos y demás) no están escritas y se fijarán al calibrar.

## Hallazgos

1. **Major.** Alcance: Overview, Goals y "Estructura" (líneas 11, 21, 98-99). El documento llama "fidelidad al arcade" a la meta principal, pero no define esas reglas. Ni los Goals ni el plan dan valores o criterios de aceptación para ángulos de rebote, aceleración, puntos, golpes del plateado, comportamiento de cada enemigo y efectos exactos de las siete cápsulas. Delegar todo a "calibrar contra el arcade" deja sin criterio comprobable el objetivo central. Falta al menos una lista de reglas obligatorias y una forma de verificarlas.

2. **Major.** Alcance: Open Questions frente a los hitos (líneas 44-46, 188-195). Frecuencia de paso, velocidad máxima, subpasos y valores del jefe están sin decidir, pero el plan de colisiones depende de ellos. No se dice si hay un valor provisional con el que arrancar.

3. **Major.** Alcance: nivel 20 y "salto de nivel" (líneas 68-72, 195, 312). CUJ 4 dice "superado los 19 primeros niveles". La cápsula de salto de nivel en el nivel 20 "se ignora", pero no se dice qué pasa con los puntos o el objetivo en los demás niveles. No se dice si los niveles propios (`usr-`) pueden tener objetivo "derrotar al jefe", ni qué ocurre al terminar los niveles propios tras el 20 ("Mis niveles"), ni el orden de progresión entre fijos y propios.

4. **Major.** Alcance: validador "alcanzable" (líneas 59-60, 116, 317). "Alcanzable" se define solo como "no rodeado solo por dorados". Hace falta una definición precisa del algoritmo (por ejemplo, un recorrido por celdas vecinas), incluyendo huecos, paredes y enemigos.

5. **Major.** Alcance: comprobación de seguridad frente a colisión (líneas 78, 282). Las descripciones de "Decisiones" y de `collision.js` no encajan del todo. Elegir "el contacto más temprano del subpaso" se parece al barrido continuo que la Alternativa G rechaza. No se explica la diferencia, ni cómo se comprueba que la corrección no altera el rebote del arcade.

6. **Major.** Alcance: ciclo de vida del service worker (líneas 130, 212, 217). Falta el flujo completo de actualización: qué ve el usuario, cuándo se recarga la página y qué pasa con una partida en curso. No se dice cómo se obtiene la lista de archivos a precachear ni quién sube el número de versión de `arkanoid-vN`.

7. **Major.** Alcance: tabla de cápsulas (línea 297). "Láser y atrapar y expandir se reemplazan entre sí" es ambiguo. "Perder la última bola quita los efectos" no aclara el caso de ralentizar y multibola. La pala tiene tres anchos (normal, expandida, láser), pero atrapar no aparece como estado de la pala.

8. **Major.** Alcance: almacenamiento y datos (líneas 44, 79, 267). No se explica por qué se pierden datos al cambiar el nombre del sitio (origen distinto, `localStorage` por origen). Falta qué se guarda exactamente, qué clave o esquema usa, cómo se aplica la migración "solo hacia delante" a lo guardado, y dónde se fija el "número de cambios" para avisar (no está en la lista de `config.js`, línea 237).

9. **Major.** Alcance: "Probar" en el editor y escenas (líneas 112, 242, 327). No se dice cómo se pasa el nivel no guardado entre escenas, ni qué pasa con la puntuación y el récord en una prueba. La lista de escenas difiere entre secciones: la línea 112 no incluye "selección de nivel" y la 242 sí.

10. **Major.** Alcance: eventos entre simulación y módulos (líneas 277, 307). Se nombran eventos (`brickHit`, `capsuleCaught`, `ballLost`, `bossDefeated`) sin definir el mecanismo (cola devuelta por `step`, emisor, callbacks). La forma de `input` en `step(world, input, dt)` no está definida. Esto afecta a las pruebas sin DOM y al bot.

11. **Major.** Alcance: hitos frente a archivos (líneas 188-195). No hay mapa entre los 31 archivos y los hitos. `bot.js` se usa en el hito 4, pero el hito 1 ya pide tests de colisión. `boss.test.js`, `storage.test.js`, `debug.js` y `README.md` no se asocian a ningún hito. El hito 1 incluye "3 niveles" sin decir de dónde salen.

12. **Major.** Alcance: tests (líneas 31-32, 348, 366). No se explica cómo un bot que solo "mueve la pala hacia la bola" completa niveles con ladrillos dorados, enemigos o jefe. El test "sin pasos infinitos" no define un tope. El navegador sin interfaz no se nombra, y el e2e depende de él.

13. **Major.** Alcance: validación de importación (línea 267). No se dice qué pasa con un archivo mixto (niveles válidos e inválidos), con colisiones de identificador `usr-<uuid>`, ni con la fecha de "última copia" tras importar. CUJ 3 no aclara si los niveles importados se fusionan o reemplazan los existentes.

14. **Nit.** Términos sin definir: "feel" (línea 107), "compuertas del nivel" (línea 302), "zona de pala" (línea 237), "pegada" (línea 288), "espiral de la muerte", "brief" (línea 130, sin ruta), y el umbral de "vida extra por puntuación" (línea 312).

15. **Nit.** Nombres inconsistentes: la estructura muestra "levels/ (JSON std-01..20 ...)" (línea 98) pero el plan usa un módulo `std-levels.js` sin `fetch` (línea 322). El diagrama no muestra `scenes.js`, `config.js`, `sprites.js`, `bot.js` ni `debug.js`. El editor aparece como `editor/` y luego como `editor.js` y `palette.js`.

16. **Nit.** Goals y Non-Goals (líneas 24, 28-32, 38): "60 fps en el móvil del autor" no identifica el dispositivo ni cómo se mide. "Sin errores en la consola" no dice en qué recorrido. "Estilo moderno" es subjetivo. Los Non-Goals mencionan Godot, que solo se explica en la Alternativa B.

17. **Nit.** Alternativas: varias razones de rechazo repiten "Rejected by author" sin motivo propio de peso (la C se resume en una línea). La Alternativa E dice "`fetch` local" sin aclarar que se refiere a `file://`.

18. **Nit.** Plan de verificación (líneas 362-366): la "prueba manual en el móvil" no da pasos ni criterios de aprobación. `package.json` con `"type": "module"` no explica que es para que Node use módulos ES.

**Resumen de comprensión.** Las secciones de visión, recorridos y estructura se pueden parafrasear. Las partes que no conectan del todo son las reglas del arcade (hallazgo 1), el flujo de colisiones frente al rechazo del barrido (5), la progresión entre niveles fijos, propios y jefe (3, 9) y el mecanismo de eventos y entradas de la simulación (10). No hay Blockers.
