# Arkanoid local

*   **Author:** LuisTF
*   **Status:** Draft
*   **Date:** 2026-11-28

--------------------------------------------------------------------------------

## Overview

Un clon de Arkanoid para uso personal. Es una aplicación web estática (HTML, JavaScript y canvas, sin librerías ni compilación) que replica las mecánicas del arcade de 1986. Se juega con teclado, ratón o arrastre táctil, en un PC con Windows y en el móvil. Se publica en un hosting estático gratuito con HTTPS para que el móvil pueda instalarla como PWA y usarla sin conexión. Incluye 20 niveles fijos, un jefe en el nivel 20 y un editor para crear y jugar niveles propios.

## The Problem

El autor quiere jugar a un Arkanoid fiel al arcade original, en el PC y en el móvil, con niveles propios además de los incluidos. El autor no ha encontrado una versión que reúna fidelidad al arcade de 1986, juego en PC y móvil sin instalar un programa, y un editor de niveles integrado. Los valores, reglas y formatos concretos están en [arkanoid-rules-spec.md](./arkanoid-rules-spec.md), y este documento se limita a la arquitectura y al plan.

La solución es una web estática con una simulación determinista de paso fijo, separada del dibujo, que se sirve desde un hosting HTTPS gratuito. Los 20 niveles fijos y los propios comparten un único formato, y la copia de seguridad se hace exportando e importando archivos JSON.

## Goals

*   **Fidelidad al arcade de 1986:** pala, bola, ladrillos de colores, plateados y dorados, enemigos que bajan, y las siete cápsulas (láser, expandir, atrapar, ralentizar, multibola, salto de nivel, vida extra). "Fiel" significa mecánicas reconocibles del arcade, no paridad exacta. Las reglas obligatorias y las aproximaciones aceptadas están en la sección 1 de la especificación, y los valores iniciales en las secciones 2 a 6.
*   **20 niveles fijos**, con el jefe en el nivel 20.
*   **Editor de niveles:** colocar ladrillos y tipos, guardar, cargar, probar, y jugar los niveles propios junto a los 20 fijos.
*   **PC y móvil:** funciona en Windows desde el navegador y en el móvil como PWA instalada, con el mismo código.
*   **Entrada:** teclado, ratón y arrastre táctil.
*   **Sonido:** efectos de sonido, sin música.
*   **Gráficos propios** de estilo moderno, sin archivos externos.
*   **Criterio de "sin fallos"**, medible (detalle en la sección 14 de la especificación):
    *   cero errores en el contador de errores del panel `?debug=1` al jugar los niveles 1, 10 y 20 en el PC y en el móvil;
    *   55 fps o más de media en una partida de 5 minutos en el móvil del autor;
    *   los 20 niveles pasan el validador, y por tanto tienen todos sus ladrillos destruibles alcanzables;
    *   un bot de humo en Node, sin canvas, limpia los niveles 1 a 19 y derrota al jefe dentro del presupuesto de pasos.

## Non-Goals

*   Multijugador, juego en línea y ranking en red.
*   Música.
*   Sprites, sonidos o diseños de nivel originales de Taito.
*   Sincronización automática de niveles entre dispositivos. Solo exportar e importar JSON.
*   Frameworks, motores de juego (Phaser, Godot) y herramientas de compilación.

## Open Questions

*   **Nombre del sitio en Netlify: resuelto.** El proyecto se llama `lt-arkanoid` (dirección `lt-arkanoid.netlify.app`), creado por el autor. Cambiarlo cambia el origen y pierde los datos guardados.
*   **Calibración de valores** (responsable: autor; no bloquea): los valores de las secciones 2 a 6 de la especificación son provisionales y se ajustan jugando, en `src/config.js`.
*   **Modelo del móvil de referencia** (responsable: autor; bloquea la prueba de 55 fps): se anota en el README al hacer la primera prueba en el móvil.

## Critical User Journeys (CUJs)

### CUJ 1: Jugar una partida en el móvil

*   **Given**: La PWA está instalada en el móvil y hay un nivel fijo disponible.
*   **When**: El jugador arrastra el dedo para mover la pala, toca para lanzar la bola y recoge cápsulas.
*   **Then**: La bola rebota con las reglas del arcade, la partida va a 60 fps y la pausa se activa si la aplicación pasa a segundo plano.

### CUJ 2: Crear y probar un nivel propio en el PC

*   **Given**: El jugador abre el editor en el navegador de Windows.
*   **When**: Coloca ladrillos y cápsulas, pulsa "probar", juega el nivel y vuelve al editor.
*   **Then**: El validador comprueba que el nivel tiene ladrillos destruibles y alcanzables, y el nivel se guarda con un identificador propio.

### CUJ 3: Pasar niveles entre PC y móvil

*   **Given**: El jugador tiene niveles propios en el PC.
*   **When**: Los exporta a un archivo JSON y los importa en el móvil.
*   **Then**: Los niveles aparecen en el móvil con el mismo formato y se juegan junto a los 20 fijos.

### CUJ 4: Llegar al jefe

*   **Given**: El jugador ha superado los 19 primeros niveles.
*   **When**: Entra al nivel 20.
*   **Then**: Se enfrenta al jefe, y al derrotarlo termina el juego y se guarda la puntuación máxima.

## Technical Plan (Architecture)

### Decisiones tomadas por el autor

*   **Colisiones:** paso fijo con subpasos, límite de velocidad de la bola y una comprobación de seguridad. Un solo modelo, sin barrido continuo: la regla de elección entre varios ladrillos y el desempate están en la sección 2 de la especificación. Un test fija que la comprobación de seguridad no actúa en los rebotes normales.
*   **Almacenamiento:** `localStorage` con copia de seguridad en archivo. La aplicación muestra un aviso para exportar un JSON tras 5 cambios, y muestra la fecha de la última copia. Claves y política de importación en la sección 11 de la especificación.
*   **Hosting:** Netlify, con un nombre de sitio fijo. (Actualizado el 20/12/2026: ya no se usa Netlify; se publica solo en `https://www.luistf.com/arkanoid/`, en Blumhost. Ver el README.)
*   **Jefe y editor:** jefe móvil con tres fases y editor que también funciona con toque.
*   **Verificación del E2E:** sin navegador sin interfaz. La verificación es el bot de humo en Node, el contador de errores y los fps del panel `?debug=1`, y la prueba manual en el PC y el móvil.

### Estructura

La simulación no depende del navegador. Solo el módulo de dibujo, el de entrada, el de sonido y el de almacenamiento tocan el DOM, el canvas, WebAudio o `localStorage`.

```text
index.html  ──►  main.js (bucle y escenas)
                   │
     ┌─────────────┼───────────────────┬──────────────┐
     ▼             ▼                   ▼              ▼
  input.js     sim/ (sin DOM)      render.js      audio.js
  (Pointer     world, ball,        (canvas,       (WebAudio,
  Events,      paddle, bricks,     sprites        efectos
  teclado)     capsules, enemies,  prerenderizados) sintetizados)
     │         boss, rules
     ▼             ▲
  acciones         │
  (mover, lanzar,  levels/ (std-levels.js, schema, validador)
  disparar,        storage.js (localStorage, exportar e importar)
  pausa)           editor/ (rejilla, paleta, probar)
```

### Bucle y simulación

*   **Paso fijo con acumulador.** La simulación avanza a una frecuencia fija, independiente de los Hz de la pantalla. El dibujo interpola entre dos estados.
*   **Resolución lógica fija** escalada al tamaño de la pantalla, con `devicePixelRatio` acotado.
*   **Parámetros de ajuste** (lo que da la sensación de juego del arcade: velocidades, aceleración, ángulos de rebote, duración de cápsulas) en `config.js`, separados de los datos de nivel. Valores iniciales en la especificación.
*   **RNG con semilla** para los tiempos de aparición de enemigos, de modo que el bot y los tests repitan partidas. Las cápsulas no usan azar: las define cada nivel.

### Escenas

Máquina de estados con las escenas `menu`, `levelSelect`, `game`, `pause`, `gameOver`, `ending`, `editor` y `test`. La pausa también se activa con `visibilitychange`. Flujo y progresión en la sección 7 de la especificación.

### Contratos entre módulos

*   `step(world, input, dt)` avanza un paso y **devuelve una lista de eventos**. Ni el dibujo ni el audio devuelven nada a la simulación.
*   `input` es un objeto `{ targetX, launch, fire, pause }`: posición objetivo de la pala y acciones del paso. Teclado, ratón y táctil producen el mismo objeto.
*   Eventos: `paddleHit`, `wallHit`, `brickHit`, `brickDestroyed`, `capsuleSpawned`, `capsuleCaught`, `ballLost`, `lifeLost`, `enemyKilled`, `bossHit`, `bossDefeated`, `levelCleared`, `gameOver`. `render.js` y `audio.js` los consumen cada fotograma.
*   El editor pasa a la escena `test` el nivel sin guardar como objeto en memoria.

### Formato de nivel

Un único esquema JSON para los 20 niveles fijos y los propios, con `version`, rejilla fija, tipo de ladrillo con IDs estables, cápsula opcional por ladrillo, enemigos y objetivo del nivel (limpiar ladrillos o derrotar al jefe). Un solo cargador y un validador (al menos un ladrillo destruible y alcanzable) en la carga y en el editor. Los fijos se llaman `std-01`..`std-20` y son de solo lectura. Los propios se llaman `usr-<uuid>` y van en `localStorage`. Las migraciones solo van hacia delante. El esquema completo y la regla de "alcanzable" están en la sección 8 de la especificación.

### Cápsulas, ladrillos y enemigos

*   Las cápsulas y los tipos de ladrillo son tablas de datos con efecto, duración y exclusiones, con funciones de aplicar y quitar. Un modo de pruebas fuerza cualquier combinación. Reglas en las secciones 3 y 4 de la especificación.
*   Los enemigos son una sola clase con movimiento parametrizado (sección 5).
*   El jefe es una entidad aparte con su propia máquina de estados de tres fases (sección 6).

### Entrada

Una capa con Pointer Events y `touch-action: none` convierte teclado, ratón y táctil en el objeto `input` descrito arriba. En táctil el arrastre es relativo, para que el dedo no tape la pala. El audio se activa con el primer gesto del jugador, y hay un botón de silencio. Mapa de teclas y gestos en la sección 10 de la especificación.

### PWA y versiones

El juego usa módulos ES, así que no funciona con doble clic (`file://`): en el PC se juega desde la dirección de Netlify, y para desarrollar se sirve la carpeta con un servidor estático. Esta decisión sustituye la idea del brief de un `index.html` que se abra con doble clic. Las pruebas usan Node.js solo como herramienta de desarrollo.

La capa PWA (service worker y manifiesto) se registra solo en un contexto seguro. La caché lleva una versión que se sube a mano, el evento `activate` borra las cachés viejas, y la versión se ve en pantalla. Una versión nueva se ofrece en el menú y nunca se aplica durante una partida. Detalle del flujo en la sección 12 de la especificación.

### Depuración

Con `?debug=1` aparece un panel con FPS medios de los últimos 60 s, número de bolas, contador de errores capturados con `window.onerror` y atajos (saltar de nivel, vidas infinitas, forzar cápsula, autoplay del bot). Sin ese parámetro el panel no se crea y no tiene coste.

### Rendimiento

Sprites prerenderizados en un canvas fuera de pantalla, sin `shadowBlur` por fotograma. Topes de 8 bolas, 6 balas y 40 partículas, sin pools: si la medición de fps en el móvil muestra tirones, se añaden entonces. Los gráficos se dibujan con primitivas y los sonidos se sintetizan, sin archivos externos.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| El navegador borra `localStorage` (modo privado, limpieza de datos, poco espacio) y se pierden los niveles propios | Aviso de copia tras 5 cambios, exportación a JSON, y `navigator.storage.persist()` cuando existe |
| Cambiar el nombre del sitio de Netlify cambia el origen y deja los datos atrás | Nombre fijo desde el primer despliegue, y exportar antes de cualquier cambio de nombre |
| Un archivo JSON importado es malicioso o está corrupto | El validador rechaza lo que no cumple el esquema, nunca se evalúa como código, y se limita el tamaño del archivo |
| El móvil sigue con una versión vieja del service worker | Versión visible, aviso en el menú y botón para forzar la actualización |
| El rebote no se siente como el arcade | Valores en `config.js`, calibración jugando y un test que fija que la comprobación de seguridad no actúa en rebotes normales |
| El alcance crece más de lo previsto | Entrega por hitos con criterios de salida, y recortes previstos: fases del jefe y edición táctil |
| El navegador del móvil no permite el audio hasta un gesto | El audio se activa con el primer gesto y hay un botón de silencio |

## Alternatives Considered

### Alternative A: Python con pygame

*   **Pros**: Lenguaje sencillo y bucle de juego directo.
*   **Cons**: No corre en el móvil. Exige instalar Python y las dependencias en el PC.
*   **Reason for Rejection**: Rejected by author: pygame no tiene exportación a móvil mantenida y el requisito de jugar en el móvil se perdería. Un editor de niveles en el móvil tampoco sería posible.

### Alternative B: Godot

*   **Pros**: Exporta a Windows y a Android. Trae física, escenas y un editor visual.
*   **Cons**: Añade un motor y un flujo de trabajo pesados para un juego pequeño. El editor de niveles propio sería más costoso que en una página web.
*   **Reason for Rejection**: Rejected by author: la complejidad no se justifica para este alcance.

### Alternative C: Aplicación de escritorio (.exe)

*   **Pros**: Se ejecuta sin navegador y sin hosting.
*   **Cons**: No funciona en el móvil. Habría que mantener una segunda versión para el móvil, con un código distinto.
*   **Reason for Rejection**: Rejected by author: dos versiones duplican el trabajo para un único autor. Una web cubre PC y móvil con el mismo código.

### Alternative D: Web con Phaser u otro motor web

*   **Pros**: Trae escenas, entrada y física ya hechas.
*   **Cons**: Añade una dependencia y una física genérica. El juego necesita colisiones propias para parecerse al arcade, así que el motor ahorra poco.
*   **Reason for Rejection**: Rejected by author: JavaScript sin librerías, para mantener "sin compilación ni instalación" y controlar la física.

### Alternative E: Solo `file://` o servidor local en la red Wi-Fi

*   **Pros**: Sin hosting ni cuenta de terceros.
*   **Cons**: Con `file://` fallan los módulos ES, `fetch` de archivos locales y el service worker. Por eso los niveles fijos van dentro de un módulo (`std-levels.js`) y no se cargan con `fetch`. `http://192.168.x.x` no es un contexto seguro, y el móvil no puede instalar la PWA ni usarla sin conexión.
*   **Reason for Rejection**: Rejected by author: el móvil necesita HTTPS para la PWA.

### Alternative F: IndexedDB para los niveles propios

*   **Pros**: Más cuota y almacenamiento persistente solicitable.
*   **Cons**: API asíncrona y más estados de error. Más difícil de probar sin navegador.
*   **Reason for Rejection**: Rejected by author: localStorage basta para el tamaño de los datos, con copia de seguridad en archivo.

### Alternative G: Colisión continua (barrido)

*   **Pros**: La bola no atraviesa nada a ninguna velocidad.
*   **Cons**: Más código y más casos de borde (esquinas, dos ladrillos a la vez). Un error produce rebotes raros difíciles de reproducir.
*   **Reason for Rejection**: Rejected by author: con la velocidad máxima de 300 px/s y subpasos de 4 px como máximo, la bola no atraviesa ladrillos de 8 px de lado menor. El barrido solo aportaría garantía a velocidades que el juego no usa, a cambio de más casos de borde.

### Alternative H: GitHub Pages o Cloudflare Pages en lugar de Netlify

*   **Pros**: GitHub Pages publica con cada `git push`. Cloudflare Pages no tiene límite práctico de ancho de banda para un sitio pequeño.
*   **Cons**: GitHub Pages exige un repositorio público en el plan gratuito, y Cloudflare Pages tiene más pasos de configuración inicial.
*   **Reason for Rejection**: Rejected by author: Netlify permite publicar arrastrando una carpeta, sin git, que encaja con el flujo del autor. Los tres cambian el origen si se renombra el sitio, así que ninguno ofrece ventaja de durabilidad.

### Alternative I: Dibujar con DOM o SVG en lugar de canvas

*   **Pros**: Cada ladrillo es un elemento con estilos y accesibilidad propios.
*   **Cons**: Con unas 70 entidades en movimiento, el coste de actualizar el DOM por fotograma es mayor y menos predecible en el móvil que redibujar un canvas.
*   **Reason for Rejection**: Rejected by author: el canvas con sprites prerenderizados da un coste por fotograma estable.

### Alternative J: Un solo archivo sin módulos ES

*   **Pros**: Funciona con doble clic (`file://`).
*   **Cons**: Obliga a un paso de empaquetado o a un archivo único grande y difícil de mantener.
*   **Reason for Rejection**: Rejected by author: se prioriza el código separado en módulos sobre el doble clic. En el PC se juega desde la dirección de Netlify.

## Detailed Implementation Plan

Decisiones de producto que fijan este plan: el jefe es móvil con tres fases, y el editor funciona también con toque (paleta, pintar arrastrando, borrar y deshacer). No hay código en este documento. Los valores, reglas y formatos están en [arkanoid-rules-spec.md](./arkanoid-rules-spec.md), y se ajustan en `config.js` al calibrar.

### Orden de entrega (hitos)

| Hito | Contenido | Archivos | Criterio de salida |
| --- | --- | --- | --- |
| 1. Núcleo | Bucle de paso fijo, pala, bola, ladrillos de colores, colisiones, entrada de teclado y ratón, niveles `std-01` a `std-03` | 1, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 24, 25 (3 niveles), 30, `tests/collision.test.js`, `tests/levels.test.js` | Se juegan 3 niveles en el PC con servidor local, y pasan `collision.test.js` y `levels.test.js` |
| 2. Reglas del arcade | Cápsulas, plateados y dorados, enemigos, vidas y puntuación | 20, 21, 23, `tests/capsules.test.js` | Se juega una partida con todas las cápsulas y enemigos, y pasa `capsules.test.js` |
| 3. Táctil, sonido y PWA | Pointer Events, WebAudio, service worker, despliegue en Netlify | 2, 3, 4, 5, 13, 28, 31, `src/version.js`, `tests/precache.test.js` | La PWA se instala en el móvil, funciona sin conexión y pasa `precache.test.js` |
| 4. Los 20 niveles | Niveles `std-04` a `std-20` (sin jefe) y bot de humo | 25 (completo), 27, `tests/bot.test.js` | Los 20 niveles pasan el validador y el bot limpia los niveles 1 a 19 |
| 5. Editor | Editor con toque, guardar, exportar e importar | 14, 26, `tests/storage.test.js` | El recorrido de los CUJ 2 y 3 funciona en PC y móvil |
| 6. Jefe | Jefe del nivel 20 y cierre del juego | 22, `tests/boss.test.js` | El bot derrota al jefe y se llega a la escena `ending` |

Los números de archivo son los de la lista siguiente. Recortes previstos si el alcance se desborda: fases del jefe (una sola fase basta para cerrar el juego) y edición táctil del editor.

### Target Files to Create/Modify

#### 1. `./index.html` (Create)

*   **Type / Scope**: Página de entrada.
*   **Proposed Changes**: Un `<canvas>`, la capa de interfaz (menús, paleta del editor, botón de silencio, versión visible) y la carga de `src/main.js` como módulo. Metaetiquetas de `viewport` sin zoom, `theme-color` y enlace al manifiesto.

#### 2. `./manifest.webmanifest` (Create)

*   **Type / Scope**: Manifiesto PWA.
*   **Proposed Changes**: `name` "Arkanoid local", `short_name` "Arkanoid", `start_url` y `scope` `"/"`, `display` `"fullscreen"` con `display_override` `["fullscreen", "standalone"]`, `orientation` `"portrait"`, `background_color` y `theme_color` `#0b0f1f`, e iconos de 192 y 512 píxeles (más la variante `maskable`). Es necesario para que el móvil ofrezca "Instalar".

#### 3. `./sw.js` (Create)

*   **Type / Scope**: Service worker.
*   **Proposed Changes**: Constante `VERSION` (la misma que `src/version.js`) y una lista fija de archivos a precachear, bajo una caché `arkanoid-<VERSION>`. En `activate` borra las cachés de otras versiones. Responde primero desde la caché. Avisa a la página de que hay una versión nueva, que la ofrece en el menú, y acepta un mensaje para activarla. Nunca se activa durante una partida. Flujo en la sección 12 de la especificación.

#### 4. `./netlify.toml` (Create)

*   **Type / Scope**: Configuración de despliegue.
*   **Proposed Changes**: `[build] publish = "."`. Cabeceras `Cache-Control: no-cache` para `/sw.js` y `/index.html`, y `Content-Type: application/manifest+json` para `/manifest.webmanifest`. Sin redirecciones ni funciones.

#### 5. `./icons/icon-192.png`, `./icons/icon-512.png`, `./icons/icon-maskable-512.png` (Create)

*   **Type / Scope**: Iconos.
*   **Proposed Changes**: Un dibujo propio (pala, bola y ladrillos sobre el fondo `#0b0f1f`), exportado una sola vez a los tres PNG y versionado. La variante `maskable` deja un margen de seguridad del 20 %.

#### 6. (Eliminado)

*   **Type / Scope**: Se eliminó la herramienta `tools/make-icons.html`: tres PNG no justifican una herramienta propia. La numeración se conserva para no cambiar las referencias de los hitos.

#### 7. `./src/main.js` (Create)

*   **Type / Scope**: Arranque y bucle.
*   **Proposed Changes**: Acumulador de paso fijo (frecuencia de `config.js`), con un tope de pasos por fotograma para evitar la "espiral de la muerte" tras una pausa larga. Interpolación visual entre estados. Pausa con `visibilitychange`. Registra el service worker solo si la página está en un contexto seguro. Gestiona la máquina de escenas.

#### 8. `./src/config.js` (Create)

*   **Type / Scope**: Parámetros de ajuste.
*   **Proposed Changes**: Todos los valores de las secciones 2 a 6, 10 y 11 de la especificación, con sus valores iniciales: frecuencia, resolución, bola, pala, puntos, vidas, cápsulas, enemigos, jefe, umbral de aviso de copia y tope de pasos del bot. Solo datos, sin lógica.

#### 9. `./src/scenes.js` (Create)

*   **Type / Scope**: Máquina de estados.
*   **Proposed Changes**: Las ocho escenas de la sección 7 de la especificación, con sus transiciones en una tabla. Cada escena se activa, se actualiza, se dibuja y se desactiva.

#### 10. `./src/input.js` (Create)

*   **Type / Scope**: Entrada.
*   **Proposed Changes**: Pointer Events con `touch-action: none` y teclado. Produce el objeto `input` del contrato, con el mapa de teclas y los gestos de la sección 10 de la especificación. Reanuda el audio en el primer gesto.

#### 11. `./src/render.js` (Create)

*   **Type / Scope**: Dibujo.
*   **Proposed Changes**: Escala el canvas lógico al tamaño de pantalla con `devicePixelRatio` acotado. Dibuja el estado interpolado usando los sprites prerenderizados. Interfaz de juego: vidas, puntos, récord, cápsula activa.

#### 12. `./src/sprites.js` (Create)

*   **Type / Scope**: Gráficos.
*   **Proposed Changes**: Genera una vez, en un canvas fuera de pantalla, los ladrillos, la pala (tres anchos), la bola, las cápsulas (una por código), los enemigos (`cono` y `orbe`) y el jefe con primitivas y degradados. Usa la paleta de la sección 13 de la especificación. Sin `shadowBlur` por fotograma.

#### 13. `./src/audio.js` (Create)

*   **Type / Scope**: Sonido.
*   **Proposed Changes**: Los nueve efectos sintetizados con WebAudio de la sección 13 de la especificación (ondas, frecuencias y duraciones allí). Botón de silencio y volumen guardados en las preferencias. Sin música ni archivos.

#### 14. `./src/storage.js` (Create)

*   **Type / Scope**: Almacenamiento.
*   **Proposed Changes**: Lee y escribe en `localStorage` con las cuatro claves de la sección 11 de la especificación, con `try/catch` para cuota llena y modo privado. Cuenta cambios y avisa para exportar a los 5. Exporta un JSON con formato y versión. Importa fusionando, omite los niveles inválidos, regenera los `id` duplicados y muestra el resultado. Pide `navigator.storage.persist()` cuando está disponible.

#### 15. `./src/sim/rng.js` (Create)

*   **Type / Scope**: Números aleatorios.
*   **Proposed Changes**: Generador con semilla. Se usa para los tiempos de aparición de los enemigos y del jefe, de modo que el bot y los tests repitan partidas.

#### 16. `./src/sim/world.js` (Create)

*   **Type / Scope**: Estado y paso de simulación.
*   **Proposed Changes**: Contiene bolas, pala, ladrillos, cápsulas, enemigos, balas, jefe y puntuación. Una función `step(world, input, dt)` avanza un paso. No usa DOM, canvas ni audio: devuelve la lista de eventos del contrato, que los módulos de sonido y dibujo consumen.

#### 17. `./src/sim/collision.js` (Create)

*   **Type / Scope**: Colisiones.
*   **Proposed Changes**: Implementa las reglas de colisión de la sección 2 de la especificación: subpasos de como máximo 4 px, círculo contra rectángulo, elección del ladrillo de mayor penetración con desempate por fila y columna, reflejo por el eje de menor penetración, límite de velocidad y comprobación de seguridad.

#### 18. `./src/sim/ball.js`, `./src/sim/paddle.js` (Create)

*   **Type / Scope**: Entidades.
*   **Proposed Changes**: La bola con velocidad, aceleración y estado "pegada" (para atrapar). La pala con ancho variable (normal, expandida, láser) y ángulo de salida según el punto de impacto.

#### 19. `./src/sim/bricks.js` (Create)

*   **Type / Scope**: Ladrillos.
*   **Proposed Changes**: Tabla de tipos: colores con puntos propios, plateado (varios golpes, según nivel), dorado (indestructible) y su efecto al golpearlos. Cuenta los ladrillos destruibles restantes para el objetivo del nivel.

#### 20. `./src/sim/capsules.js` (Create)

*   **Type / Scope**: Cápsulas.
*   **Proposed Changes**: Tabla de las siete cápsulas de la sección 4 de la especificación, con efecto, duración, función de aplicar y de quitar. Grupo de exclusión `L`, `E` y `C`. Modo de pruebas que fuerza cualquier cápsula.

#### 21. `./src/sim/enemies.js` (Create)

*   **Type / Scope**: Enemigos.
*   **Proposed Changes**: Una clase con movimiento parametrizado (descenso con oscilación). Entran por las compuertas del nivel, rebotan contra ladrillos y mueren con un golpe de bola o bala, dando puntos.

#### 22. `./src/sim/boss.js` (Create)

*   **Type / Scope**: Jefe.
*   **Proposed Changes**: Máquina de estados con las tres fases de la sección 6 de la especificación (vida, velocidad lateral, intervalo y número de proyectiles por fase), invulnerabilidad de 0,15 s tras cada golpe y animación de derrota. Al morir, emite `bossDefeated` y la escena de juego pasa a `ending`.

#### 23. `./src/sim/rules.js` (Create)

*   **Type / Scope**: Reglas de partida.
*   **Proposed Changes**: Vidas, puntos, vida extra (20 000, 60 000 y cada 60 000), récord, condiciones de nivel completado (sin ladrillos destruibles o jefe derrotado), "salto de nivel" (10 000 puntos y siguiente nivel, y en el nivel 20 se ignora) y final del juego. Valores en las secciones 3, 4 y 7 de la especificación.

#### 24. `./src/levels/schema.js` y `./src/levels/validate.js` (Create)

*   **Type / Scope**: Formato y validación de niveles.
*   **Proposed Changes**: Definen el formato de la sección 8 de la especificación (13 × 18, `cells`, `capsules`, `enemies`, `objective`, `createdAt`). El validador aplica sus cuatro reglas, incluido el recorrido de alcanzabilidad, y rechaza el objetivo `boss` fuera de `std-20`. Funciones de migración hacia delante.

#### 25. `./src/levels/std-levels.js` (Create)

*   **Type / Scope**: Datos de los 20 niveles fijos.
*   **Proposed Changes**: Un módulo que exporta los 20 niveles (`std-01`..`std-20`) con el mismo esquema que los propios, siguiendo la tabla de dificultad y motivos de la sección 9 de la especificación. Los diseños son propios y no copian los del arcade. El nivel 20 tiene el objetivo "derrotar al jefe". Se incluyen en el módulo, sin `fetch`.

#### 26. `./src/editor/editor.js` y `./src/editor/palette.js` (Create)

*   **Type / Scope**: Editor de niveles.
*   **Proposed Changes**: Rejilla de 13 × 18, el mismo tamaño que el juego. Paleta con los tipos de ladrillo, cápsulas y enemigos. Con ratón y con toque se pinta arrastrando, y hay borrador y deshacer (hasta 50 pasos). Botones: guardar, cargar, duplicar, borrar, exportar, importar y probar. "Probar" abre la escena `test` con el nivel sin guardar y, al terminar o salir, vuelve al editor. El editor usa el validador y muestra los errores. "Mis niveles" lista los niveles propios por `createdAt` y se juegan cada uno por separado (sección 7 de la especificación).

#### 27. `./src/bot.js` (Create)

*   **Type / Scope**: Jugador automático.
*   **Proposed Changes**: Mueve la pala hacia la x prevista de aterrizaje de la bola, lanza y dispara, y recoge cápsulas cercanas. Funciona sobre `step`, sin dibujar. Se usa en los tests y en el atajo de autoplay del modo `?debug=1`. Criterio de aprobación del bot en la sección 14 de la especificación.

#### 28. `./src/debug.js` (Create)

*   **Type / Scope**: Depuración.
*   **Proposed Changes**: Con `?debug=1`: FPS, número de bolas, errores capturados con `window.onerror`, y atajos para saltar de nivel, vidas infinitas, forzar cápsula y activar el bot.

#### 29. `./tests/*.test.js` (Create)

*   **Type / Scope**: Pruebas con el ejecutor de Node (`node --test`), sin dependencias.
*   **Proposed Changes**:
    *   `collision.test.js`: la bola no atraviesa ladrillos a 300 px/s; esquinas y dos ladrillos a la vez con el desempate de la especificación; la comprobación de seguridad saca la bola cuando queda dentro y no actúa en rebotes normales.
    *   `levels.test.js`: los 20 niveles fijos pasan el validador; casos inválidos (código desconocido, sin destruibles, ladrillo encerrado por dorados, `boss` en nivel `usr-`) se rechazan.
    *   `capsules.test.js`: cada cápsula se aplica y se quita; el grupo `L`, `E`, `C`; multibola y pérdida de la última bola.
    *   `boss.test.js`: transición entre las tres fases, invulnerabilidad y derrota.
    *   `storage.test.js`: exportar e importar, fusión, `id` duplicado, nivel inválido omitido, cuota llena y archivo corrupto, con un `localStorage` simulado.
    *   `bot.test.js`: con una semilla fija el bot cumple el criterio de la sección 14 de la especificación.
    *   `precache.test.js`: todo archivo de `index.html`, `manifest.webmanifest`, `icons/` y `src/` está en la lista de `sw.js`, y `VERSION` coincide en `sw.js` y `src/version.js`.

#### 30. `./package.json` (Create)

*   **Type / Scope**: Configuración de pruebas.
*   **Proposed Changes**: Solo `"type": "module"` (para que Node trate los archivos como módulos ES, igual que el navegador), el script `test` (`node --test`) y `"engines": { "node": ">=20" }`. Sin dependencias. No se usa para compilar el juego.

#### 31. `./README.md` (Create)

*   **Type / Scope**: Documentación.
*   **Proposed Changes**: Cómo servir el juego en local con un servidor estático para desarrollo, cómo publicar en Netlify, cómo exportar la copia de seguridad, y el significado del modo `?debug=1`. Incluye el nombre del sitio, el modelo del móvil de referencia y el aviso de que cambiar el nombre cambia el origen y pierde los datos.

#### 32. `./src/version.js` (Create)

*   **Type / Scope**: Versión de la aplicación.
*   **Proposed Changes**: Una constante `VERSION` que se muestra en el menú. Debe coincidir con la de `sw.js`, y `precache.test.js` lo comprueba.

#### 33. `./docs/designs/arkanoid-rules-spec.md` (Create, ya creado)

*   **Type / Scope**: Especificación de valores y reglas.
*   **Proposed Changes**: Reúne los valores iniciales, reglas, formatos y criterios de verificación a los que este documento remite. Es la fuente de `src/config.js`.

### Verification Plan

*   **Compilation/Build**: No hay paso de compilación. Servir la carpeta con un servidor estático y abrir en el navegador.
*   **Unit Tests**: `node --test` (Node 20 o superior) ejecuta todas las pruebas de `tests/`.
*   **Static Analysis & Linting**: Ninguno obligatorio.
*   **Test Coverage Requirement**: Las colisiones, validador, cápsulas, jefe, almacenamiento y precaché tienen pruebas propias. No se fija un porcentaje.
*   **E2E/Integration**: Sin navegador sin interfaz. Se usa el bot de humo en Node, el contador de errores y los fps del panel `?debug=1`, y la prueba manual en el PC y el móvil de la sección 14 de la especificación.

--------------------------------------------------------------------------------

*Drafted with EGM*
