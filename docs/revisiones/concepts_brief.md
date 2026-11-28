# Arkanoid local

* **Author:** LuisTF
* **Date:** 2026-11-28

## Overview

Un clon de Arkanoid para uso personal. Es una web estática (HTML, JavaScript y canvas) con soporte PWA. Se abre en Windows sin instalar nada y también se puede jugar desde el móvil. Replica las mecánicas del original: pala, bola, ladrillos de colores, plateados y dorados, enemigos que bajan, vidas extra y las siete cápsulas (láser, expandir, atrapar, ralentizar, multibola, salto de nivel, vida extra). Trae 20 niveles fijos y un jefe en el nivel 20. Incluye un editor de niveles para colocar ladrillos, guardar, cargar y probar, y jugar los niveles propios junto a los 20 fijos. Los gráficos son propios y de estilo moderno. Hay efectos de sonido, sin música. Se controla con teclado, ratón y arrastre táctil.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| egm-design | completed |
| egm-codebase-details | completed |
| egm-zoom-out | completed |
| egm-comprehension | completed |
| egm-implementation-readiness | completed |
| egm-structural | completed |
| egm-inventive-catalyst | completed |

## Analysis (hallazgos deduplicados)

Nota: el brief es viable sin librerías. Los 7 revisores coinciden en los mismos puntos de fondo. Se listan por severidad.

### Blockers

1. **Cómo llega el juego al móvil y qué es "PWA" aquí** (design, comprehension, zoom-out, structural, inventive, implementation-readiness, codebase-details).
   * Un service worker y la instalación de PWA exigen HTTPS o `localhost`. Con doble clic (`file://`) no funcionan, y los módulos ES (`type="module"`) y `fetch` de JSON local también fallan.
   * `http://192.168.x.x` en la red local no es contexto seguro: el móvil no podrá instalar la PWA ni usarla offline.
   * Esto choca con "sin instalar nada" y con el riesgo ya visto "servir al móvil desde el PC".
   * Opciones: (a) hosting estático HTTPS gratis (GitHub Pages, Netlify, Cloudflare Pages); (b) servidor local mínimo con un `.bat` y HTTP en LAN, sin service worker en el móvil; (c) certificado local de confianza (mkcert) o túnel; (d) juego en un solo HTML sin módulos ni fetch, con niveles embebidos, que funcione con `file://`, y la capa PWA que se registre solo si el protocolo lo permite.
   * Hay que decidirlo antes de escribir código y fijar un origen estable. El almacenamiento es por origen: si cambia, se pierden niveles y progreso.
2. **Bucle y física sin diseño** (design, zoom-out, structural, inventive, codebase-details).
   * Sin paso de tiempo fijo, el juego va distinto a 60, 120 y 144 Hz. La bola rápida atraviesa ladrillos (efecto túnel).
   * Requisito: paso fijo con acumulador (p. ej. 120 Hz), subpasos o colisión continua, velocidad máxima, resolución lógica fija escalada, `devicePixelRatio` acotado, y parámetros de ajuste ("feel") en un archivo de configuración aparte de los datos de nivel.
3. **Criterio de éxito no verificable** (design, comprehension, zoom-out, structural, inventive).
   * "Se siente como el original" y "sin fallos" son subjetivos. Falta fijar la versión de referencia (arcade 1986, NES, DOH) y listar reglas concretas: ángulo de rebote según el punto de la pala, aceleración de la bola, puntos, golpes del plateado, comportamiento de cada enemigo.
   * Definir "fallo" de forma medible: sin errores de consola, 60 fps en el móvil objetivo, los 20 niveles superables, y un bot o simulación sin canvas que los termine.

### Major

4. **Formato de nivel único y versionado** (todos los lectores).
   * Los 20 niveles fijos y los propios deben usar el mismo esquema JSON, con `version`, rejilla fija, tipos de ladrillo con IDs estables, cápsula opcional por ladrillo, enemigos y límites de validación. Un solo cargador y un validador (nivel con al menos un ladrillo destruible y alcanzable) en la carga y en el editor. Migraciones solo hacia delante. Los datos de balance van fuera del nivel.
   * IDs estables: `std-01`, `usr-<uuid>`. Los fijos son de solo lectura y los de usuario van en el almacenamiento.
5. **Persistencia y editor** (todos).
   * Decidir localStorage o IndexedDB. Capturar errores de cuota y de modo privado. Pedir `navigator.storage.persist()`. Exportar e importar JSON como copia de seguridad: es la única vía de pasar niveles entre PC y móvil. Declarar que no hay sincronización.
   * Definir cómo se ordenan y juegan los niveles propios junto a los 20, el botón "probar" con vuelta al editor, y deshacer.
   * Decidir si el editor es solo de escritorio o si tiene ergonomía táctil (tocar para colocar, pintar arrastrando).
6. **Entrada táctil, teclado y ratón** (design, comprehension, structural, inventive, zoom-out).
   * Capa de entrada unificada con Pointer Events y `touch-action: none` que emita acciones (mover pala, lanzar, disparar, pausa). El dedo tapa la pala: usar desfase o control relativo.
   * Definir el gesto de lanzar y de soltar con "atrapar", y el disparo del láser en móvil (toque o botón).
   * Definir orientación, escalado, bloqueo de scroll y zoom, y pausa con `visibilitychange`.
   * El audio móvil exige un gesto previo para iniciarse. Añadir botón de silencio.
7. **Alcance acumulado y jefe del nivel 20** (zoom-out, design, codebase-details, structural).
   * Entregar por fases: núcleo (pala, bola, ladrillos, 3 a 5 niveles), luego cápsulas y enemigos, luego los 20 niveles, luego el editor, y el jefe como último hito.
   * El jefe es una entidad con su propio módulo y máquina de estados. Hay que definir vida, patrón de ataque, qué ocurre al derrotarlo (fin del juego), y qué hace "salto de nivel" en el nivel 20. El nivel declara su objetivo (limpiar ladrillos o derrotar al jefe).
   * Enemigos: una sola clase con movimiento parametrizado.
8. **Cápsulas y tipos de ladrillo como tablas de efectos** (design, structural, inventive, comprehension).
   * Definir efecto, duración, reglas de exclusión y apilado: láser con atrapar, expandir con multibola, ralentizar con multibola, qué pasa al perder una bola en multibola, límite de vidas.
   * Tabla de datos con aplicar y quitar, y un modo de pruebas que fuerce cada cápsula.
9. **Estructura del código y estados** (structural, design).
   * Máquina de estados explícita con escenas (menú, juego, editor, probar, jefe, pausa, game over). La simulación no depende del DOM ni del render.
   * Estado de juego: vidas iniciales, puntuación, récord, continuar y elección de nivel.
10. **Caché del service worker y versiones** (implementation-readiness, codebase-details, structural, inventive).
    * Caché versionada, limpiar cachés viejas en `activate`, aviso de "nueva versión", versión visible en pantalla y botón de forzar actualización. Sin esto, el móvil corre una versión vieja sin que se note.
11. **Depuración y observabilidad en cliente** (codebase-details, zoom-out).
    * Panel de depuración con `?debug=1`: captura de `window.onerror`, FPS, número de bolas, bola atascada. RNG con semilla para cápsulas. Atajos de prueba: saltar de nivel, vidas infinitas, forzar cápsula, autoplay. Test automático que cargue los 20 niveles.
12. **Rendimiento y recursos** (design, inventive).
    * Evitar `shadowBlur` por fotograma: sprites prerenderizados en un canvas fuera de pantalla. Topes de bolas, balas y partículas con pools. Sonido sintetizado con WebAudio y gráficos con primitivas (sin archivos), lo que además evita licencias.

### Nits

* "Gráficos de estilo moderno" es vago: fijar paleta y estilo mínimo.
* El brief menciona "vidas extra" y la cápsula de vida extra: aclarar si hay más fuentes de vida (puntos).
* Marca: si algún día se publica, cambiar el nombre "Arkanoid" y no copiar los diseños de nivel originales.
* Faltan en el brief: sección de decisiones sobre almacenamiento y distribución, y la alternativa web con motor (Phaser) en "Alternatives Weighed". Evitar frameworks y bundlers por el principio de "sin instalar nada".
* Tests sin canvas y de lógica pura de colisiones.

## Contradicciones y resoluciones inventivas

* **"Sin instalar nada" frente a "PWA"**: separar el núcleo de la capa PWA. Un `index.html` autocontenido que funciona con doble clic, y la capa PWA que se activa solo en un contexto seguro (hosting HTTPS para el móvil).
* **"Se siente como el original" frente a PC y móvil con distintos Hz**: simulación determinista de paso fijo, desacoplada del render, con interpolación visual. Permite tests y repeticiones.
* **"Editor potente" frente a "20 niveles fijos"**: los niveles fijos son "niveles propios incluidos de serie", con el mismo formato y validador.
* **Persistencia local frente a "sin servidor"**: exportar e importar un nivel como texto (JSON en archivo o portapapeles) entre dispositivos.
* **Un código para tres entradas frente a precisión de la pala**: toda entrada produce una "posición objetivo de la pala", con desfase en táctil.
* **7 cápsulas combinables frente a "sin fallos"**: tabla de reglas y modo que fuerza todas las combinaciones.

## Goals vs. Non-Goals

* **In-Scope Goals:** Mecánicas del original, 20 niveles, jefe, editor de niveles, sonido sin música, teclado, ratón y táctil, juego en PC y móvil.
* **Out-of-Scope Non-Goals:** Multijugador, online, ranking en red, música, uso de sprites o sonidos originales de Taito.

## Alternatives Weighed

* Python + pygame: rechazado por el autor porque no corre en móvil.
* Godot: rechazado por añadir complejidad para un juego pequeño.
* App de escritorio (.exe): rechazada porque no cubre el móvil.
* (Sugerida por la revisión) Phaser u otro motor web: descartada de entrada, porque añade dependencias y el juego arcade necesita física propia. JS vanilla.

## Key Decisions & Staging for Next Steps

* Plataforma: web estática con PWA.
* Éxito: jugar los 20 niveles sin fallos y que se sienta como el original.
* **Decidido:** distribución por hosting estático gratuito con HTTPS (GitHub Pages, Netlify o Cloudflare Pages). Esto habilita service worker y PWA en el móvil. El origen debe ser estable porque el almacenamiento es por origen. Sigue pendiente elegir proveedor y dominio.
* **Decidido:** la versión de referencia es el arcade de 1986. Las reglas (ángulo de rebote, aceleración, puntos, golpes del plateado, enemigos) se fijarán con esa versión como guía. "Sin fallos" se medirá con: sin errores de consola, 60 fps en el móvil, los 20 niveles superables y un bot sin canvas que los termine.
* **Pendientes de decidir antes de codificar:** (2) paso fijo y parámetros de física (blocker 2); (3) versión de referencia y criterios medibles (blocker 3); (4) esquema de nivel versionado y almacenamiento con exportar e importar; (5) hitos por fases, con el jefe al final.
