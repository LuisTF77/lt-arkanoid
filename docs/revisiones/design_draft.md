# Arkanoid local

*   **Author:** LuisTF
*   **Status:** Draft
*   **Date:** 2026-11-28

--------------------------------------------------------------------------------

## Overview

Un clon de Arkanoid para uso personal. Es una aplicación web estática (HTML, JavaScript y canvas, sin librerías ni compilación) que replica las mecánicas del arcade de 1986. Se juega con teclado, ratón o arrastre táctil, en un PC con Windows y en el móvil. Se publica en un hosting estático gratuito con HTTPS para que el móvil pueda instalarla como PWA y usarla sin conexión. Incluye 20 niveles fijos, un jefe en el nivel 20 y un editor para crear y jugar niveles propios.

## The Problem

El autor quiere jugar a un Arkanoid fiel al arcade original, en el PC y en el móvil, con niveles propios además de los incluidos. No hay una versión que cumpla las tres cosas a la vez: fidelidad al arcade de 1986, juego en PC y móvil sin instalar un programa, y un editor de niveles integrado.

La solución es una web estática con una simulación determinista de paso fijo, separada del dibujo, que se sirve desde un hosting HTTPS gratuito. Los 20 niveles fijos y los propios comparten un único formato, y la copia de seguridad se hace exportando e importando archivos JSON.

## Goals

*   **Fidelidad al arcade de 1986:** pala, bola, ladrillos de colores, plateados y dorados, enemigos que bajan, y las siete cápsulas (láser, expandir, atrapar, ralentizar, multibola, salto de nivel, vida extra). Las reglas concretas (ángulo de rebote, aceleración de la bola, puntos, golpes del plateado, comportamiento de cada enemigo) se fijan con ese arcade como guía.
*   **20 niveles fijos**, con el jefe en el nivel 20.
*   **Editor de niveles:** colocar ladrillos y tipos, guardar, cargar, probar, y jugar los niveles propios junto a los 20 fijos.
*   **PC y móvil:** funciona en Windows desde el navegador y en el móvil como PWA instalada, con el mismo código.
*   **Entrada:** teclado, ratón y arrastre táctil.
*   **Sonido:** efectos de sonido, sin música.
*   **Gráficos propios** de estilo moderno, sin archivos externos.
*   **Criterio de "sin fallos"**, medible:
    *   sin errores en la consola del navegador;
    *   60 fps en el móvil del autor;
    *   los 20 niveles se pueden superar;
    *   un bot sin canvas termina los 20 niveles.

## Non-Goals

*   Multijugador, juego en línea y ranking en red.
*   Música.
*   Sprites, sonidos o diseños de nivel originales de Taito.
*   Sincronización automática de niveles entre dispositivos. Solo exportar e importar JSON.
*   Frameworks, motores de juego (Phaser, Godot) y herramientas de compilación.

## Open Questions

*   **Nombre del sitio en Netlify:** ¿qué nombre se usa para `nombre.netlify.app`? Cambiarlo después cambia el origen y se pierden los datos guardados.
*   **Valores de física:** ¿qué frecuencia de paso fijo (por ejemplo 120 Hz), velocidad máxima y número de subpasos se usan? Se fijan al calibrar contra el arcade.
*   **Valores del jefe:** vida total, ritmo de disparos y daño por fase. Se calibran jugando, con los parámetros en `config.js`.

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

*   **Colisiones:** paso fijo con subpasos, límite de velocidad de la bola y una comprobación de seguridad. Si tras un paso la bola queda dentro de un ladrillo, se la saca por el lado de menor penetración. Hay que comprobar que esta corrección no cambia el rebote del arcade en los casos normales.
*   **Almacenamiento:** `localStorage` con copia de seguridad en archivo. La aplicación muestra un aviso para exportar un JSON tras un número de cambios, y muestra la fecha de la última copia.
*   **Hosting:** Netlify, con un nombre de sitio fijo.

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
  (mover, lanzar,  levels/ (JSON std-01..20, schema, validador)
  disparar,        storage.js (localStorage, exportar e importar)
  pausa)           editor/ (rejilla, paleta, probar)
```

### Bucle y simulación

*   **Paso fijo con acumulador.** La simulación avanza a una frecuencia fija, independiente de los Hz de la pantalla. El dibujo interpola entre dos estados.
*   **Resolución lógica fija** escalada al tamaño de la pantalla, con `devicePixelRatio` acotado.
*   **Parámetros de "feel"** (velocidad inicial, aceleración, ángulos de rebote, duración de cápsulas) en `config.js`, separados de los datos de nivel.
*   **RNG con semilla** para las cápsulas, de modo que el bot y los tests repitan partidas.

### Escenas

Máquina de estados con escenas: menú, juego, pausa, game over, fin de juego, editor y probar nivel. La pausa también se activa con `visibilitychange`.

### Formato de nivel

Un único esquema JSON para los 20 niveles fijos y los propios, con `version`, rejilla fija, tipo de ladrillo con IDs estables, cápsula opcional por ladrillo, enemigos y objetivo del nivel (limpiar ladrillos o derrotar al jefe). Un solo cargador y un validador (al menos un ladrillo destruible y alcanzable) en la carga y en el editor. Los fijos se llaman `std-01`..`std-20` y son de solo lectura. Los propios se llaman `usr-<uuid>` y van en `localStorage`. Las migraciones solo van hacia delante.

### Cápsulas, ladrillos y enemigos

*   Las cápsulas y los tipos de ladrillo son tablas de datos con efecto, duración, exclusiones y apilado, con funciones de aplicar y quitar. Un modo de pruebas fuerza cualquier combinación.
*   Los enemigos son una sola clase con movimiento parametrizado.
*   El jefe es una entidad aparte con su propia máquina de estados. Su vida y su patrón quedan por definir (ver Open Questions).

### Entrada

Una capa con Pointer Events y `touch-action: none` convierte teclado, ratón y táctil en una posición objetivo de la pala y en acciones (lanzar, disparar, pausa). En táctil la pala usa un desfase respecto al dedo para que no quede tapada. El audio se activa con el primer gesto del jugador, y hay un botón de silencio.

### PWA y versiones

El juego usa módulos ES, así que no funciona con doble clic (`file://`): en el PC se juega desde la dirección de Netlify, y para desarrollar se sirve la carpeta con un servidor estático. Esta decisión sustituye la idea del brief de un `index.html` que se abra con doble clic. Las pruebas usan Node.js solo como herramienta de desarrollo, y el navegador sin interfaz de la prueba de extremo a extremo se elige al implementarla. La capa PWA (service worker y manifiesto) se registra solo en un contexto seguro. La caché lleva versión, el evento `activate` borra las cachés viejas, se avisa de una nueva versión, y la versión se ve en pantalla con un botón para forzar la actualización.

### Depuración

Con `?debug=1` aparece un panel con FPS, número de bolas, errores capturados con `window.onerror` y atajos (saltar de nivel, vidas infinitas, forzar cápsula, autoplay del bot).

### Rendimiento

Sprites prerenderizados en un canvas fuera de pantalla, sin `shadowBlur` por fotograma. Topes con pools para bolas, balas y partículas. Los gráficos se dibujan con primitivas y los sonidos se sintetizan, sin archivos externos.

## Alternatives Considered

### Alternative A: Python con pygame

*   **Pros**: Lenguaje sencillo y bucle de juego directo.
*   **Cons**: No corre en el móvil. Exige instalar Python y las dependencias en el PC.
*   **Reason for Rejection**: Rejected by author: no cubre el requisito de jugar en el móvil.

### Alternative B: Godot

*   **Pros**: Exporta a Windows y a Android. Trae física, escenas y un editor visual.
*   **Cons**: Añade un motor y un flujo de trabajo pesados para un juego pequeño. El editor de niveles propio sería más costoso que en una página web.
*   **Reason for Rejection**: Rejected by author: la complejidad no se justifica para este alcance.

### Alternative C: Aplicación de escritorio (.exe)

*   **Pros**: Se ejecuta sin navegador y sin hosting.
*   **Cons**: No funciona en el móvil.
*   **Reason for Rejection**: Rejected by author: no cubre el móvil.

### Alternative D: Web con Phaser u otro motor web

*   **Pros**: Trae escenas, entrada y física ya hechas.
*   **Cons**: Añade una dependencia y una física genérica. El juego necesita colisiones propias para parecerse al arcade, así que el motor ahorra poco.
*   **Reason for Rejection**: Rejected by author: JavaScript sin librerías, para mantener "sin compilación ni instalación" y controlar la física.

### Alternative E: Solo `file://` o servidor local en la red Wi-Fi

*   **Pros**: Sin hosting ni cuenta de terceros.
*   **Cons**: Con `file://` fallan los módulos ES, `fetch` local y el service worker. `http://192.168.x.x` no es un contexto seguro, y el móvil no puede instalar la PWA ni usarla sin conexión.
*   **Reason for Rejection**: Rejected by author: el móvil necesita HTTPS para la PWA.

### Alternative F: IndexedDB para los niveles propios

*   **Pros**: Más cuota y almacenamiento persistente solicitable.
*   **Cons**: API asíncrona y más estados de error. Más difícil de probar sin navegador.
*   **Reason for Rejection**: Rejected by author: localStorage basta para el tamaño de los datos, con copia de seguridad en archivo.

### Alternative G: Colisión continua (barrido)

*   **Pros**: La bola no atraviesa nada a ninguna velocidad.
*   **Cons**: Más código y más casos de borde (esquinas, dos ladrillos a la vez). Un error produce rebotes raros difíciles de reproducir.
*   **Reason for Rejection**: Rejected by author: se prefiere subpasos con límite de velocidad y comprobación de seguridad.

## Detailed Implementation Plan

Decisiones de producto que fijan este plan: el jefe es móvil con tres fases, y el editor funciona también con toque (paleta, pintar arrastrando, borrar y deshacer). No hay código en este documento. Los valores numéricos se ajustan en `config.js` al calibrar contra el arcade.

### Orden de entrega (hitos)

1.  **Núcleo:** bucle de paso fijo, pala, bola, ladrillos, colisiones, 3 niveles, entrada de teclado y ratón.
2.  **Reglas del arcade:** cápsulas, ladrillos plateados y dorados, enemigos, vidas y puntuación.
3.  **Táctil, sonido y PWA:** Pointer Events, WebAudio, service worker y despliegue en Netlify.
4.  **Los 20 niveles fijos** y el bot de pruebas.
5.  **Editor** con toque, guardar, exportar e importar.
6.  **Jefe** (nivel 20) y cierre del juego.

### Target Files to Create/Modify

#### 1. `./index.html` (Create)

*   **Type / Scope**: Página de entrada.
*   **Proposed Changes**: Un `<canvas>`, la capa de interfaz (menús, paleta del editor, botón de silencio, versión visible) y la carga de `src/main.js` como módulo. Metaetiquetas de `viewport` sin zoom, `theme-color` y enlace al manifiesto.

#### 2. `./manifest.webmanifest` (Create)

*   **Type / Scope**: Manifiesto PWA.
*   **Proposed Changes**: Nombre, `display: fullscreen`, orientación vertical, colores e iconos de 192 y 512 píxeles (con variante `maskable`). Es necesario para que el móvil ofrezca "Instalar".

#### 3. `./sw.js` (Create)

*   **Type / Scope**: Service worker.
*   **Proposed Changes**: Precachea todos los archivos de la aplicación bajo una caché con versión (`arkanoid-vN`). En `activate` borra las cachés de otras versiones. Responde primero desde la caché. Avisa a la página de que hay una versión nueva y acepta un mensaje para activarla de inmediato.

#### 4. `./netlify.toml` (Create)

*   **Type / Scope**: Configuración de despliegue.
*   **Proposed Changes**: Publica la raíz como sitio estático. Cabeceras `Cache-Control: no-cache` para `sw.js` y `index.html`, para que las versiones nuevas se vean sin esperar a que caduque la caché del navegador.

#### 5. `./icons/icon-192.png`, `./icons/icon-512.png`, `./icons/icon-maskable-512.png` (Create)

*   **Type / Scope**: Iconos.
*   **Proposed Changes**: Generados con `tools/make-icons.html` a partir de un dibujo propio.

#### 6. `./tools/make-icons.html` (Create)

*   **Type / Scope**: Herramienta de desarrollo.
*   **Proposed Changes**: Página que dibuja el icono en un canvas y ofrece descargar los PNG. No forma parte de la caché del service worker.

#### 7. `./src/main.js` (Create)

*   **Type / Scope**: Arranque y bucle.
*   **Proposed Changes**: Acumulador de paso fijo (frecuencia de `config.js`), con un tope de pasos por fotograma para evitar la "espiral de la muerte" tras una pausa larga. Interpolación visual entre estados. Pausa con `visibilitychange`. Registra el service worker solo si la página está en un contexto seguro. Gestiona la máquina de escenas.

#### 8. `./src/config.js` (Create)

*   **Type / Scope**: Parámetros de ajuste.
*   **Proposed Changes**: Frecuencia de simulación, resolución lógica, velocidad inicial y máxima de la bola, aceleración, tabla de ángulos de rebote por zona de pala, número de subpasos, vidas iniciales, puntos por ladrillo, golpes del plateado, duración de cápsulas, tope de bolas, balas y partículas, y parámetros del jefe por fase. Solo datos, sin lógica.

#### 9. `./src/scenes.js` (Create)

*   **Type / Scope**: Máquina de estados.
*   **Proposed Changes**: Escenas: menú, selección de nivel, juego, pausa, game over, fin de juego, editor y probar nivel. Cada escena expone `enter`, `update`, `draw` y `exit`. Las transiciones están en una tabla.

#### 10. `./src/input.js` (Create)

*   **Type / Scope**: Entrada.
*   **Proposed Changes**: Pointer Events con `touch-action: none` y teclado. Emite una posición objetivo de la pala y las acciones lanzar, disparar y pausa. En táctil, la pala sigue el movimiento relativo del dedo con un desfase para no quedar tapada. Toque corto lanza o dispara. Reanuda el audio en el primer gesto.

#### 11. `./src/render.js` (Create)

*   **Type / Scope**: Dibujo.
*   **Proposed Changes**: Escala el canvas lógico al tamaño de pantalla con `devicePixelRatio` acotado. Dibuja el estado interpolado usando los sprites prerenderizados. Interfaz de juego: vidas, puntos, récord, cápsula activa.

#### 12. `./src/sprites.js` (Create)

*   **Type / Scope**: Gráficos.
*   **Proposed Changes**: Genera una vez, en un canvas fuera de pantalla, los ladrillos, la pala (tres anchos), la bola, las cápsulas, los enemigos y el jefe con primitivas y degradados. Paleta moderna definida en este archivo. Sin `shadowBlur` por fotograma.

#### 13. `./src/audio.js` (Create)

*   **Type / Scope**: Sonido.
*   **Proposed Changes**: Efectos sintetizados con WebAudio (rebote en pala, ladrillo, plateado, cápsula, láser, vida perdida, nivel superado, golpe al jefe). Botón de silencio y volumen guardados en las preferencias. Sin música ni archivos.

#### 14. `./src/storage.js` (Create)

*   **Type / Scope**: Almacenamiento.
*   **Proposed Changes**: Lee y escribe en `localStorage`, con `try/catch` para cuota llena y modo privado. Guarda niveles propios (`usr-<uuid>`), récord, preferencias y la fecha de la última copia. Cuenta cambios y avisa para exportar tras un número configurable. Exporta e importa un JSON con `version`, y rechaza archivos que no pasan el validador. Pide `navigator.storage.persist()` cuando está disponible.

#### 15. `./src/sim/rng.js` (Create)

*   **Type / Scope**: Números aleatorios.
*   **Proposed Changes**: Generador con semilla (mulberry32). Se usa para las cápsulas y la elección de enemigos, de modo que el bot y los tests repitan partidas.

#### 16. `./src/sim/world.js` (Create)

*   **Type / Scope**: Estado y paso de simulación.
*   **Proposed Changes**: Contiene bolas, pala, ladrillos, cápsulas, enemigos, balas, jefe y puntuación. Una función `step(world, input, dt)` avanza un paso. No usa DOM, canvas ni audio: emite eventos (`brickHit`, `capsuleCaught`, `ballLost`) que los módulos de sonido y dibujo escuchan.

#### 17. `./src/sim/collision.js` (Create)

*   **Type / Scope**: Colisiones.
*   **Proposed Changes**: Divide el movimiento de la bola en subpasos más cortos que el lado menor de un ladrillo. Tras cada subpaso comprueba círculo contra rectángulo y refleja por el eje de menor penetración. Aplica el límite de velocidad. Comprobación de seguridad: si la bola termina dentro de un ladrillo, la saca por el lado de menor penetración sin cambiar su velocidad. Resuelve esquinas y dos ladrillos a la vez eligiendo el contacto más temprano del subpaso.

#### 18. `./src/sim/ball.js`, `./src/sim/paddle.js` (Create)

*   **Type / Scope**: Entidades.
*   **Proposed Changes**: La bola con velocidad, aceleración y estado "pegada" (para atrapar). La pala con ancho variable (normal, expandida, láser) y ángulo de salida según el punto de impacto.

#### 19. `./src/sim/bricks.js` (Create)

*   **Type / Scope**: Ladrillos.
*   **Proposed Changes**: Tabla de tipos: colores con puntos propios, plateado (varios golpes, según nivel), dorado (indestructible) y su efecto al golpearlos. Cuenta los ladrillos destruibles restantes para el objetivo del nivel.

#### 20. `./src/sim/capsules.js` (Create)

*   **Type / Scope**: Cápsulas.
*   **Proposed Changes**: Tabla de las siete cápsulas con efecto, duración, función de aplicar y de quitar. Reglas de exclusión: láser y atrapar y expandir se reemplazan entre sí. Multibola divide las bolas existentes. Ralentizar reduce la velocidad temporalmente sin superar el límite. Perder la última bola quita los efectos. Vida extra respeta un tope de vidas. Modo de pruebas que fuerza cualquier cápsula.

#### 21. `./src/sim/enemies.js` (Create)

*   **Type / Scope**: Enemigos.
*   **Proposed Changes**: Una clase con movimiento parametrizado (descenso con oscilación). Entran por las compuertas del nivel, rebotan contra ladrillos y mueren con un golpe de bola o bala, dando puntos.

#### 22. `./src/sim/boss.js` (Create)

*   **Type / Scope**: Jefe.
*   **Proposed Changes**: Máquina de estados con tres fases según la vida restante (fase 1: un disparo, fase 2: dos, fase 3: tres), desplazamiento lateral, invulnerabilidad breve tras cada golpe y animación de derrota. Parámetros en `config.js`. Al morir, emite `bossDefeated` y la escena de juego termina la partida.

#### 23. `./src/sim/rules.js` (Create)

*   **Type / Scope**: Reglas de partida.
*   **Proposed Changes**: Vidas, puntos, vida extra por puntuación, récord, condiciones de nivel completado (sin ladrillos destruibles o jefe derrotado), efecto de "salto de nivel" (pasa al siguiente nivel, y en el nivel 20 se ignora) y final del juego.

#### 24. `./src/levels/schema.js` y `./src/levels/validate.js` (Create)

*   **Type / Scope**: Formato y validación de niveles.
*   **Proposed Changes**: Define el formato: `version`, `id`, `name`, rejilla de tamaño fijo, tipo de ladrillo por celda, cápsula opcional por ladrillo, enemigos y objetivo. El validador comprueba tipos y límites, que haya al menos un ladrillo destruible, y que todos los destruibles sean alcanzables (no rodeados solo por dorados). Funciones de migración hacia delante.

#### 25. `./src/levels/std-levels.js` (Create)

*   **Type / Scope**: Datos de los 20 niveles fijos.
*   **Proposed Changes**: Un módulo que exporta los 20 niveles (`std-01`..`std-20`) con el mismo esquema que los propios, con dificultad creciente. Los diseños son propios y no copian los del arcade. El nivel 20 tiene el objetivo "derrotar al jefe". Se incluyen en el módulo, sin `fetch`.

#### 26. `./src/editor/editor.js` y `./src/editor/palette.js` (Create)

*   **Type / Scope**: Editor de niveles.
*   **Proposed Changes**: Rejilla del mismo tamaño que el juego. Paleta con los tipos de ladrillo, cápsulas y enemigos. Con ratón y con toque se pinta arrastrando, y hay borrador y deshacer. Botones: guardar, cargar, duplicar, borrar, exportar, importar y probar. "Probar" abre la escena de juego con el nivel y, al terminar o salir, vuelve al editor. El editor usa el validador y muestra los errores. La lista de niveles propios se ordena por fecha de creación y se pueden jugar tras el 20 desde "Mis niveles".

#### 27. `./src/bot.js` (Create)

*   **Type / Scope**: Jugador automático.
*   **Proposed Changes**: Mueve la pala hacia la bola sin dibujar nada. Se usa en los tests y en el atajo de autoplay del modo `?debug=1`.

#### 28. `./src/debug.js` (Create)

*   **Type / Scope**: Depuración.
*   **Proposed Changes**: Con `?debug=1`: FPS, número de bolas, errores capturados con `window.onerror`, y atajos para saltar de nivel, vidas infinitas, forzar cápsula y activar el bot.

#### 29. `./tests/*.test.js` (Create)

*   **Type / Scope**: Pruebas con el ejecutor de Node (`node --test`), sin dependencias.
*   **Proposed Changes**:
    *   `collision.test.js`: la bola no atraviesa ladrillos a la velocidad máxima; la comprobación de seguridad saca la bola; esquinas y dos ladrillos a la vez.
    *   `levels.test.js`: los 20 niveles fijos pasan el validador; casos inválidos se rechazan.
    *   `capsules.test.js`: cada cápsula se aplica y se quita; exclusiones; multibola.
    *   `boss.test.js`: transición entre fases y derrota.
    *   `storage.test.js`: exportar e importar, cuota llena y archivo inválido, con un `localStorage` simulado.
    *   `bot.test.js`: con una semilla fija el bot completa los 20 niveles sin pasos infinitos.

#### 30. `./package.json` (Create)

*   **Type / Scope**: Configuración de pruebas.
*   **Proposed Changes**: Solo `"type": "module"` y el script `test` (`node --test`). Sin dependencias. No se usa para compilar el juego.

#### 31. `./README.md` (Create)

*   **Type / Scope**: Documentación.
*   **Proposed Changes**: Cómo servir el juego en local con un servidor estático para desarrollo, cómo publicar en Netlify, cómo exportar la copia de seguridad, y el significado del modo `?debug=1`. Incluye el nombre del sitio y avisa de que cambiarlo cambia el origen y pierde los datos.

### Verification Plan

*   **Compilation/Build**: No hay paso de compilación. Servir la carpeta con un servidor estático y abrir en el navegador.
*   **Unit Tests**: `node --test` ejecuta todas las pruebas de `tests/`.
*   **Static Analysis & Linting**: Ninguno obligatorio. Revisar la consola del navegador sin errores en una partida completa.
*   **Test Coverage Requirement**: Las colisiones, validador, cápsulas, jefe y almacenamiento tienen pruebas propias. No se fija un porcentaje.
*   **E2E/Integration**: Un navegador sin interfaz carga el juego, ejecuta el bot en `?debug=1` hasta terminar los 20 niveles y verifica que no hay errores de consola. Prueba manual en el móvil del autor: instalar la PWA, jugar con el dedo, comprobar 60 fps y la copia de seguridad entre PC y móvil.

--------------------------------------------------------------------------------

*Drafted with EGM*
