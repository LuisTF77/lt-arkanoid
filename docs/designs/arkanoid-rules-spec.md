# Arkanoid local: especificación de reglas y valores

*   **Author:** LuisTF
*   **Status:** Draft
*   **Date:** 2026-11-28
*   **Documento de diseño:** [arkanoid-local.md](./arkanoid-local.md)

Este documento reúne los valores, las reglas y los formatos que el diseño deja fuera para mantenerse a nivel de arquitectura. **Todos los valores numéricos son provisionales.** Parten del arcade de 1986 como referencia y se calibran jugando. Cada valor vive en `src/config.js`, y la lista de este documento es su valor inicial. Un cambio de valor no exige tocar el diseño.

--------------------------------------------------------------------------------

## 1. Fidelidad al arcade: qué significa "fiel"

*   **Obligatorio:** las mecánicas reconocibles del arcade de 1986. Pala y bola con ángulo según el punto de impacto, ladrillos de colores con puntos distintos, plateados de varios golpes, dorados indestructibles, las siete cápsulas, enemigos que bajan, vidas extra por puntuación y jefe final.
*   **Aproximado (aceptado):** velocidades exactas, patrones exactos de enemigos, tiempos exactos de las cápsulas, diseños de nivel y gráficos. No se busca paridad exacta con el original.
*   **Fuente de referencia:** el arcade de 1986 jugado por el autor. No se usan sprites, sonidos ni diseños de nivel de Taito.

## 2. Simulación y física

| Parámetro | Valor inicial |
| --- | --- |
| Frecuencia de paso | 120 Hz |
| Tope de pasos por fotograma | 10 (si se supera, se descarta el tiempo sobrante) |
| Resolución lógica | 224 × 256 (vertical, como el arcade) |
| `devicePixelRatio` máximo | 2 |
| Zona de juego | 13 columnas de 16 px (208 px), paredes de 8 px a cada lado |
| Ladrillo | 16 × 8 px |
| Rejilla de nivel | 13 columnas × 18 filas. Los ladrillos ocupan las filas 2 a 15 |
| Pala | 32 px normal, 48 px expandida, 32 px con láser |
| Velocidad máxima de la pala (teclado) | 220 px/s |
| Bola: radio | 3 px |
| Bola: velocidad inicial | 120 px/s; desde el nivel 21, 2 px/s más por nivel (hasta 160) |
| Bola: velocidad máxima | 300 px/s |
| Bola: aceleración | +8 px/s cada 10 ladrillos golpeados, hasta el máximo |
| Bola: aceleración por rebotes | Tras 200 rebotes (paredes, pala y ladrillos, contados desde que se lanza la bola), la bola gana 1 px/s en cada rebote, hasta 480 px/s. Se reinicia al perder una vida. El número de rebotes (0 a 5000, 0 = nunca) y el aumento (0 a 20 px/s, 0 = nada) se configuran en Ajustes del menú y se guardan en `arkanoid.v1.prefs` (`rampAfter`, `rampStep`) |
| Subpasos | Los necesarios para que cada subpaso mueva la bola como máximo 4 px (la mitad del lado menor del ladrillo) |
| Ángulo de salida de la pala | `ángulo = (desplazamiento / mitad de la pala) × 60°` respecto a la vertical, limitado a ±60°. La componente vertical nunca baja del 25 % de la velocidad |
| Tiempo de pausa máximo recuperable | La simulación no avanza durante la pausa |

### Reglas de colisión (un solo modelo)

1.  Por cada subpaso se mueve la bola y se buscan ladrillos que solapan con ella.
2.  Si solapa con varios, se elige el de mayor penetración. En empate, el de menor fila y luego el de menor columna. Solo ese ladrillo recibe el golpe en este subpaso.
3.  La bola se refleja por el eje de menor penetración. En una esquina exacta se invierten los dos ejes.
4.  Comprobación de seguridad: si tras el subpaso la bola sigue dentro de un ladrillo, se la saca por el lado de menor penetración sin cambiar su velocidad. Esta regla solo actúa si hay solape tras reflejar. Un test fija que, en los casos normales de rebote, esta regla no se activa.
5.  No hay barrido continuo. Si algún día hace falta, se revisa la Alternativa G.

## 3. Ladrillos y puntuación

| Tipo | Código en el nivel | Golpes | Puntos |
| --- | --- | --- | --- |
| Blanco | `w` | 1 | 50 |
| Naranja | `o` | 1 | 60 |
| Cian | `c` | 1 | 70 |
| Verde | `g` | 1 | 80 |
| Rojo | `r` | 1 | 90 |
| Azul | `b` | 1 | 100 |
| Magenta | `m` | 1 | 110 |
| Amarillo | `y` | 1 | 120 |
| Plateado | `s` | 2 en niveles 1-7, 3 en 8-15, 4 en 16-30, 5 en 31-40 | 50 × número de nivel |
| Dorado | `G` | indestructible | 0 |

*   **Vidas iniciales:** 3. **Tope de vidas:** 6.
*   **Vida extra por puntuación:** a los 20 000 y a los 60 000 puntos, y después cada 60 000.
*   **Récord:** la puntuación máxima de partidas completas o terminadas. Las pruebas del editor no lo modifican.

## 4. Cápsulas

Las cápsulas se definen **en el nivel**, por ladrillo. No hay azar en tiempo de ejecución. Caen a 60 px/s y se recogen con la pala.

| Código | Cápsula | Efecto | Duración |
| --- | --- | --- | --- |
| `L` | Láser | La pala dispara. Hasta 2 balas a la vez, cadencia de 4 disparos por segundo al mantener pulsado | Hasta perder una vida o recoger otra de `L`, `E` o `C` |
| `E` | Expandir | La pala pasa a 48 px | Igual que `L` |
| `C` | Atrapar | La bola se queda pegada a la pala al tocarla y sale al lanzar | Igual que `L` |
| `S` | Ralentizar | La velocidad de la bola baja al 60 % | 15 s, o hasta perder la última bola |
| `D` | Multibola | La bola actual se divide en 3 bolas con ángulos separados 20° | Hasta quedar una bola |
| `B` | Salto de nivel | Completa el nivel actual al instante. Otorga 10 000 puntos. En el nivel 20 se ignora | Instantáneo |
| `P` | Vida extra | +1 vida, respetando el tope | Instantáneo |
| `X` | Bomba | Queda cargada. Al pulsar lanzar (espacio o toque), la bola explota: rompe todos los ladrillos a 3 casillas o menos a su alrededor (en círculo: entran las casillas cuyo centro está a menos de 3,5 casillas; 37 casillas, 7 de ancho y 7 de alto), plateados incluidos y dorados no, y se divide en 5 bolas en abanico hacia arriba, separadas 20° | Hasta pulsar lanzar o perder la última bola |

*   **Exclusión:** `L`, `E` y `C` son un grupo. Recoger una quita las otras dos. El resto se acumula con cualquiera.
*   **Multibola:** perder una bola cuando quedan otras no cuesta vida. Perder la última bola cuesta una vida y quita todos los efectos.
*   **Atrapar:** es un estado de la pala. La bola pegada se lanza con el botón de lanzar.
*   **Bomba:** si hay bolas pegadas (atrapar), el botón de lanzar las suelta primero; la bomba explota en la siguiente pulsación. Explota la primera bola en juego. Los ladrillos rotos dan sus puntos y sueltan sus cápsulas. Con el tope de 8 bolas, la división se queda en las que quepan. Aparece en los niveles 4, 8, 11, 14 y 17.
*   **Topes:** 8 bolas, 6 balas y 40 partículas a la vez. Sin pools.

## 5. Enemigos

*   **Tipos:** `cono` (desciende oscilando de lado a lado) y `orbe` (se desplaza en diagonal y rebota en las paredes y los ladrillos).
*   **Entrada:** por dos compuertas en la fila superior, en las columnas indicadas por el nivel (`gates`). Aparece un enemigo cada 8 a 12 s, tras los primeros 5 s del nivel, con el máximo que indique el nivel (`maxEnemies`, de 0 a 3). La semilla del generador aleatorio fija estos tiempos.
*   **Muerte:** un golpe de bola o de bala. Da 100 puntos. La bola rebota contra el enemigo al destruirlo.
*   **Si llega al fondo:** desaparece sin efecto. **Si toca la pala:** desaparece sin efecto.

## 6. Jefe del nivel 20

*   **Objetivo del nivel:** derrotar al jefe. Los ladrillos no cuentan para completar el nivel.
*   **Vida total:** 36 golpes de bola. Una bala del láser vale 1 golpe cada 4 balas.
*   **Fases por vida restante:**

| Fase | Vida restante | Velocidad lateral | Intervalo de disparo | Proyectiles por disparo |
| --- | --- | --- | --- | --- |
| 1 | más de 24 | 40 px/s | 2,8 s | 1 |
| 2 | de 12 a 24 | 60 px/s | 2,2 s | 2 (separados 40 px) |
| 3 | menos de 12 | 80 px/s | 1,8 s | 2 (separados 40 px) |

*   **Movimiento:** de lado a lado dentro de la zona de juego, rebotando en las paredes.
*   **Posición:** el jefe (48 × 32 px) toca el techo. Así no queda hueco entre el techo y el jefe donde la bola pueda quedar atrapada o golpearlo en rebotes seguidos.
*   **Proyectil:** baja a 65 px/s. Si toca la pala, se pierde una vida. La pala no puede destruirlos. Con 40 px entre dos proyectiles, la pala (32 px) cabe por el hueco.
*   **Invulnerabilidad:** 0,15 s tras cada golpe.
*   **Derrota:** animación de 2 s, 50 000 puntos, pantalla de fin de juego y guardado del récord.
*   **Nivel 20:** incluye dos columnas de ladrillos plateados laterales (filas 7 a 11) que protegen los flancos del jefe, y dos cápsulas de vida extra.
*   **Ajuste (hito 6):** los valores iniciales de esta tabla (1, 2 y 3 proyectiles separados 24 px, a 70 px/s, cada 3,0, 2,2 y 1,6 s) los vencía el bot de pruebas en solo el 22 % de las partidas, una vez corregido el hueco bajo el techo. Una primera versión más fácil (proyectiles a 55 px/s; 1, 1 y 2 proyectiles; cada 3,2, 2,6 y 2,2 s) lo dejaba en torno al 80 %. Los valores actuales, pedidos más difíciles por el autor, lo dejan en torno al 58 % (100 partidas del bot).

## 6 bis. Jefe final del nivel 40

Mismas reglas que el jefe del nivel 20 salvo lo que cambia aquí. Valores en `CONFIG.bossFinal`.

*   **Vida total:** 50 golpes de bola. Una bala del láser vale 1 golpe cada 6 balas.
*   **Tamaño:** 56 × 32 px, también tocando el techo. Aspecto distinto: cuernos, tres ojos y mandíbula dentada.
*   **Fases por vida restante:**

| Fase | Vida restante | Velocidad lateral | Intervalo de disparo | Proyectiles por disparo | Velocidad del proyectil | Dirigido |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 38 o más | 45 px/s | 2,6 s | 2 | 65 px/s | No |
| 2 | de 25 a 37 | 60 px/s | 2,2 s | 2 | 70 px/s | Sí |
| 3 | de 12 a 24 | 80 px/s | 2,0 s | 2 | 75 px/s | Sí |
| 4 | menos de 12 | 95 px/s | 1,7 s | 3 | 80 px/s | Sí |

*   **Disparo dirigido:** el proyectil de la ráfaga más cercano a la pala sale hacia donde está la pala en ese momento, con una pendiente máxima de 0,4 px en horizontal por px en vertical. Toda la ráfaga lleva la misma dirección, así que el hueco de 40 px entre proyectiles se mantiene.
*   **Derrota:** animación de 2,5 s, 100 000 puntos y pantalla de fin de juego.
*   **Nivel 40:** columnas de plateados con dorados en los flancos, tres enemigos como máximo, dos cápsulas de vida extra.
*   **Ajuste:** el bot de pruebas, que esquiva peor que una persona, lo vence en unas 4 de 20 partidas empezando con 5 vidas (el jefe del 20, en unas 12 de 20 con 3 vidas).

## 7. Escenas y flujo de juego

*   **Lista única de escenas:** `menu`, `levelSelect`, `game`, `pause`, `gameOver`, `ending`, `editor`, `test`.
*   **Progresión:** los niveles `std-01` a `std-40` se juegan en orden. Al derrotar al jefe del 20 se sigue en el 21; al derrotar al jefe final del 40, `ending`. Los niveles propios **no** continúan tras el 40: se juegan desde "Mis niveles", cada uno por separado.
*   **Mis niveles:** ordenados por `createdAt` ascendente.
*   **Probar:** el editor pasa el nivel sin guardar a la escena `test` en memoria. En `test` no se guardan puntos ni récord, y las vidas son infinitas. Al terminar o salir, se vuelve al editor con el contenido intacto.
*   **Perder todas las vidas:** `gameOver` y vuelta al menú. No hay continuar.

## 8. Formato de nivel (versión 1)

```json
{
  "version": 1,
  "id": "std-01",
  "name": "Nombre",
  "createdAt": "2026-11-28T00:00:00Z",
  "cols": 13,
  "rows": 18,
  "cells": ["13 caracteres por fila, 18 filas"],
  "capsules": { "3,5": "L" },
  "enemies": { "gates": [3, 9], "maxEnemies": 2, "types": ["cono", "orbe"] },
  "objective": "clear"
}
```

*   **`cells`:** una cadena de 13 caracteres por fila. `.` es vacío, y los códigos de la sección 3 son los ladrillos.
*   **`capsules`:** clave `"fila,columna"` y código de la sección 4. Solo en ladrillos destruibles.
*   **`objective`:** `"clear"` o `"boss"`. Solo `std-20` y `std-40` pueden ser `"boss"`. El validador rechaza `"boss"` en niveles `usr-`.
*   **`createdAt`:** solo en niveles `usr-`.
*   **Validador:**
    1.  Tipos, longitudes y códigos válidos.
    2.  Al menos un ladrillo destruible.
    3.  **Alcanzable:** se recorren en 4 direcciones las celdas que no son doradas, desde cualquier celda no dorada de la fila 17. Un ladrillo destruible es alcanzable si el recorrido llega hasta él. Los ladrillos de color y plateados no bloquean el recorrido, porque se pueden destruir. Solo los dorados lo bloquean. (Corregido al implementar: la primera redacción exigía una celda vacía vecina y rechazaba bloques macizos de colores.)
    4.  Cápsulas solo sobre ladrillos destruibles.
*   **Migraciones:** `version` aumenta con cada cambio incompatible. Solo hay migraciones hacia delante.

## 9. Los 40 niveles fijos

Diseños propios, sin copiar los del arcade. Cada nivel se valida con el validador de la sección 8.

| Nivel | Ladrillos aprox. | Plateados | Dorados | Enemigos (máx.) | Motivo |
| --- | --- | --- | --- | --- | --- |
| 1 | 30 | 0 | 0 | 0 | Filas de colores |
| 2 | 36 | 0 | 0 | 0 | Pirámide |
| 3 | 42 | 4 | 0 | 0 | Rombo |
| 4 | 44 | 6 | 0 | 1 | Muro con huecos |
| 5 | 48 | 8 | 0 | 1 | Ondas |
| 6 | 50 | 10 | 4 | 1 | Dos torres |
| 7 | 52 | 8 | 6 | 1 | Escalera |
| 8 | 54 | 10 | 8 | 2 | Cruz |
| 9 | 56 | 12 | 8 | 2 | Marcos |
| 10 | 58 | 12 | 10 | 2 | Ajedrez |
| 11 | 60 | 14 | 10 | 2 | Arco |
| 12 | 62 | 14 | 12 | 2 | Zigzag |
| 13 | 64 | 16 | 12 | 3 | Corazón |
| 14 | 66 | 16 | 14 | 3 | Espiral |
| 15 | 68 | 18 | 14 | 3 | Fortaleza |
| 16 | 70 | 18 | 16 | 3 | Ventanas |
| 17 | 72 | 20 | 16 | 3 | Túneles |
| 18 | 74 | 20 | 18 | 3 | Laberinto |
| 19 | 76 | 22 | 18 | 3 | Doble muro |
| 20 | 20 (flancos plateados) | 20 | 0 | 2 | Jefe |

Cada nivel reparte entre 2 y 6 cápsulas, con al menos una de las siete del arcade en los niveles 1-5. La bomba (`X`), propia de esta versión, aparece en los niveles 4, 8, 11, 14 y 17.

**Segunda parte (21 a 40).** Más plateados y dorados, tres enemigos en todos los niveles, la bola sale más rápida en cada nivel y los plateados aguantan 4 golpes hasta el 30 y 5 desde el 31. Ladrillos contados con los plateados, sin los dorados.

| Nivel | Ladrillos | Plateados | Dorados | Enemigos (máx.) | Motivo |
| --- | --- | --- | --- | --- | --- |
| 21 | 71 | 26 | 3 | 3 | Colmena |
| 22 | 58 | 6 | 14 | 3 | Cuadrícula |
| 23 | 39 | 24 | 3 | 3 | Diamantes |
| 24 | 78 | 26 | 17 | 3 | Persianas |
| 25 | 48 | 11 | 24 | 3 | Pinza |
| 26 | 80 | 30 | 16 | 3 | Cuevas |
| 27 | 78 | 26 | 26 | 3 | Murallas |
| 28 | 71 | 34 | 9 | 3 | Calavera |
| 29 | 56 | 24 | 14 | 3 | Engranaje |
| 30 | 52 | 26 | 26 | 3 | Tablero dorado |
| 31 | 65 | 20 | 16 | 3 | Remolino |
| 32 | 75 | 38 | 20 | 3 | Fortín doble |
| 33 | 70 | 21 | 24 | 3 | Cascada |
| 34 | 66 | 28 | 16 | 3 | Ojo |
| 35 | 63 | 38 | 35 | 3 | Rejas |
| 36 | 77 | 40 | 32 | 3 | Bastión |
| 37 | 81 | 34 | 24 | 3 | Tormenta |
| 38 | 74 | 56 | 37 | 3 | Ciudadela |
| 39 | 117 | 39 | 20 | 3 | Muro final |
| 40 | 16 (flancos plateados) | 16 | 4 | 3 | Jefe final |

La bomba aparece en los niveles 22, 26, 28, 31, 33, 35, 37, 38 y 39.

## 10. Entrada

| Acción | Teclado | Ratón | Táctil |
| --- | --- | --- | --- |
| Mover la pala | Flechas o A y D, 220 px/s | La pala sigue la posición horizontal del puntero | Arrastre relativo: el desplazamiento del dedo se aplica 1 a 1 a la pala, sin importar dónde empiece el dedo |
| Lanzar bola | Espacio | Clic | Toque corto (menos de 200 ms y menos de 10 px de movimiento) |
| Disparar láser | Espacio | Clic | Toque corto, o mantener el dedo apoyado para ráfaga |
| Pausa | `P` o `Esc` | Botón en pantalla | Botón en pantalla |
| Silencio | `M` | Botón en pantalla | Botón en pantalla |

*   Se bloquean scroll y zoom con `touch-action: none` y la etiqueta `viewport`.
*   El audio se inicia con el primer gesto del jugador.
*   La orientación es vertical. En horizontal se muestra un aviso para girar el móvil.

## 11. Almacenamiento y copias de seguridad

| Clave de `localStorage` | Contenido |
| --- | --- |
| `arkanoid.v1.levels` | Lista de niveles `usr-` |
| `arkanoid.v1.prefs` | Volumen, silencio |
| `arkanoid.v1.hi` | Récord |
| `arkanoid.v1.backup` | Fecha de la última exportación y número de cambios desde entonces |

*   **Aviso de copia:** tras 5 cambios (crear, editar o borrar un nivel) sin exportar, se muestra un aviso en el menú.
*   **Exportar:** un archivo JSON `{ "format": "arkanoid-backup", "version": 1, "levels": [...] }`.
*   **Importar:** se **fusiona** con los niveles existentes. Un nivel inválido se omite y se lista al final. Si un `id` ya existe, el nivel importado recibe un `id` nuevo. Tras importar se muestra cuántos niveles se añadieron y cuántos se omitieron. La importación no cambia la fecha de "última copia".
*   **Migración de lo guardado:** cada clave guarda su versión. Al arrancar se migra hacia delante y, si falla, se conserva el valor original y se avisa.
*   **Por qué se pierden datos al cambiar el sitio:** `localStorage` pertenece al origen (protocolo, dominio y puerto). Otro nombre de sitio es otro origen y no ve los datos del anterior.

## 12. Service worker y versiones

*   **Versión:** una constante `VERSION` en `sw.js` y la misma en `src/version.js`. Se sube a mano antes de cada despliegue. Un test comprueba que ambas coinciden.
*   **Precaché:** una lista fija en `sw.js` con todos los archivos de `index.html`, `manifest.webmanifest`, `icons/` y `src/`. Un test comprueba que todo archivo de esas rutas está en la lista.
*   **Actualización:** el service worker nuevo se instala y espera. La página muestra en el menú "Hay una versión nueva: Actualizar". Al pulsarlo se activa y se recarga. Nunca se recarga durante una partida.
*   **Botón de forzar:** en el menú, borra las cachés y recarga.

## 13. Gráficos y sonido

*   **Paleta:** fondo `#0b0f1f`, pala `#e8eefc` con borde `#5aa9ff`, bola `#ffffff`, y ladrillos: blanco `#e8eefc`, naranja `#ff9f43`, cian `#2ed3e6`, verde `#4cd964`, rojo `#ff5d5d`, azul `#4d7cff`, magenta `#d65bff`, amarillo `#ffd83d`, plateado `#b9c3d6`, dorado `#d4a017`.
*   **Estilo:** formas planas con degradado suave y borde claro. Sin `shadowBlur` por fotograma.
*   **Sonidos** (WebAudio, onda y duración): rebote en pala (cuadrada 220 Hz, 60 ms), ladrillo (cuadrada 440 Hz, 50 ms), plateado (triangular 330 Hz, 80 ms), dorado (sierra 180 Hz, 80 ms), cápsula (seno 660→990 Hz, 150 ms), láser (sierra 1200→400 Hz, 100 ms), vida perdida (sierra 300→80 Hz, 500 ms), nivel superado (tres notas seno 523, 659, 784 Hz, 120 ms cada una), golpe al jefe (cuadrada 120 Hz, 100 ms).
*   **Volumen inicial:** 0,5.

## 14. Verificación

*   **Pruebas de Node (`node --test`):** colisiones, validador (los 40 niveles fijos y casos inválidos), cápsulas, jefe, almacenamiento (con `localStorage` simulado), precaché y versión.
*   **Bot de humo:** con la semilla fija, el bot recorre los niveles sin jefe (1 a 19 y 21 a 39) y los dos jefes. Pasa si no hay excepciones, ningún nivel supera 600 s de tiempo simulado (72 000 pasos), y el bot destruye todos los ladrillos destruibles de cada nivel de la lista. Si falla, el test informa qué nivel y por qué.
*   **Consola sin errores:** se mide con el contador de errores del panel `?debug=1`. Se comprueba jugando los niveles 1, 10 y 20 en el PC y en el móvil.
*   **60 fps:** el panel `?debug=1` muestra los fps medios de los últimos 60 s. Pasa con 55 fps o más de media en una partida de 5 minutos en el móvil del autor. El modelo del móvil se anota en el README al probar.
*   **Prueba manual en el móvil:** (1) abrir `https://www.luistf.com/arkanoid/` en el navegador del móvil, (2) instalar la PWA, (3) jugar el nivel 1 con el dedo, (4) pausar al cambiar de aplicación y volver, (5) exportar niveles en el PC e importarlos en el móvil, (6) desconectar la red y abrir la PWA instalada.
