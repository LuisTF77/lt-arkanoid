# Goldfish Review Report

**Target:** `D:\GESTION\Programacion\Proyectos\Arkanoid\docs\designs\arkanoid-local.md` (líneas 184-370, "Detailed Implementation Plan")

Proyecto greenfield: no hay código existente, así que los archivos "Create" no se marcan como faltantes. Estándar aplicado a `egm-implementation-readiness` y `egm-codebase-details`: `implementation-readiness-standard`.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-implementation-readiness` | completed |
| `egm-codebase-details` | completed |
| `egm-style` | completed |

**Veredicto:** el plan no cumple la regla de cero decisiones. La estructura de archivos es sólida, pero valores, reglas, esquema y contratos quedan sin fijar.

**Resumen:** 6 Blocker, 9 Major, 12 Nit.

## Hallazgos priorizados (Blocker -> Major -> Nit)

### 1. Valores numéricos sin fijar - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 186, 232, 237 (y 45-46, 251, 267, 312)
* **Discrepancy Description**: `config.js` es "solo datos", pero no hay ni un valor inicial. Faltan estos:
  * frecuencia de simulación, resolución lógica y tamaño de rejilla;
  * velocidad inicial y máxima, aceleración, tabla de ángulos y subpasos;
  * vidas iniciales y tope de vidas;
  * puntos por color y golpes del plateado ("según nivel" sin fórmula);
  * duración de cápsulas y topes de pools;
  * tope de pasos por fotograma, `devicePixelRatio` máximo;
  * número de cambios para el aviso de exportar y umbral de vida extra.
* **Rationale & Recommendation**: sin ellos el implementador inventa valores y no puede escribir `collision.test.js`. Dar una tabla de valores iniciales y declararlos ajustables.

### 2. Jefe sin especificar - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 307, 186, 46 (y 122)
* **Discrepancy Description**: faltan vida total, umbrales de fase, cadencia y velocidad de proyectiles, daño, tamaño, patrón lateral, invulnerabilidad, si los láseres le dañan y qué pasa al impactar a la pala. La línea 186 lo da por resuelto, pero Open Questions (46) y la línea 122 siguen abiertas.
* **Rationale & Recommendation**: `boss.test.js` no puede afirmar transiciones. Dar números y tabla de transiciones. Aclarar qué está fijado (3 fases, 1/2/3 disparos) y qué sigue abierto, y actualizar 46 y 122.

### 3. Esquema de nivel sin definir - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** líneas 314-317 (y 267, 327)
* **Discrepancy Description**: faltan:
  * tamaño de rejilla, IDs de tipos de ladrillo y codificación de celdas;
  * forma de cápsula, enemigos, compuertas y objetivo;
  * valor de `version`, tabla de migración y límites del validador;
  * campo `createdAt`, que el editor necesita para ordenar (línea 327);
  * formato del JSON de exportación.
  
  "Alcanzable" está definido solo como "no rodeado solo por dorados". No dice si la conectividad es de 4 u 8 vecinos ni si cuenta el borde.
* **Rationale & Recommendation**: de este esquema dependen las tareas 14, 24, 25, 26 y 29. Dar el esquema con un ejemplo JSON y el algoritmo de alcanzabilidad.

### 4. Los 20 niveles fijos sin contenido - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** línea 322 (y 193)
* **Discrepancy Description**: solo se pide "dificultad creciente" y "diseños propios". No hay diseños, regla de generación ni criterio de qué crece.
* **Rationale & Recommendation**: es una decisión creativa grande, y "los 20 se pueden superar" no es verificable. Aportar diseños, un generador determinista o una tabla por nivel (plateados, dorados, enemigos, velocidad).

### 5. Reglas del arcade sin especificar - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 288-312
* **Discrepancy Description**: faltan estos datos:
  * ángulo de salida según el impacto, disparador y tope de la aceleración, y efecto del dorado;
  * tipos de enemigo, oscilación, aparición, compuertas y qué pasa al tocar la pala;
  * probabilidad y velocidad de caída de cápsulas, factor de ralentizar, cadencia del láser;
  * liberación de atrapar, anchos de expandir y número de bolas de multibola;
  * efecto del salto de nivel en la puntuación y su comportamiento en niveles propios y en "probar".
  
  La exclusión de la línea 297 es ambigua: no queda claro si gana la última cápsula recogida. "Ralentizar reduce la velocidad sin superar el límite" es contradictorio (probablemente se quiere decir velocidad mínima).
* **Rationale & Recommendation**: añadir una tabla de reglas con valores y reescribir la exclusión como "láser, atrapar y expandir se excluyen mutuamente, gana la última recogida" (si es lo que se decide).

### 6. Herramienta E2E y nombre del sitio sin decidir - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 130, 366, 353, 44, 217, 358
* **Discrepancy Description**:
  * El navegador sin interfaz se "elige al implementarla", pero `package.json` no tiene dependencias y no hay archivo E2E en la lista.
  * El nombre del sitio de Netlify sigue siendo una Open Question, y el README debe incluirlo.
* **Rationale & Recommendation**: nombrar la herramienta, el script y el archivo, o declarar la prueba manual. Fijar el nombre del sitio o un marcador con responsable.

### 7. Hitos sin archivos ni criterios de salida - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 188-195
* **Discrepancy Description**: ningún archivo está asignado a un hito, ni hay criterio de salida verificable. El hito 1 incluye "3 niveles", pero `std-levels.js` es un módulo único con 20. El hito 3 incluye el service worker sin lista final de archivos.
* **Rationale & Recommendation**: mapear archivos a hitos y definir qué pruebas pasan y qué corre al final de cada uno.

### 8. Colisiones: algoritmo ambiguo y sin cobertura - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** línea 282 (y 78, 343)
* **Discrepancy Description**:
  * "Contacto más temprano del subpaso" supone un tiempo de impacto, cercano al barrido rechazado en Alternative G.
  * Faltan desempate por igual penetración, fórmula de subpasos y si se destruyen dos ladrillos a la vez.
  * "Sin cambiar su velocidad" es confuso, porque solo cambia la posición.
  * Las colisiones con muros, pala, enemigos, balas y jefe no tienen archivo asignado.
  * La línea 78 promete verificar que la corrección no altera el rebote del arcade, y no hay prueba para ello.
* **Rationale & Recommendation**: especificar el criterio de selección dentro del subpaso discreto, los desempates y la fórmula. Asignar las demás colisiones a un archivo y añadir la prueba de la línea 78.

### 9. Contratos de escenas, eventos y entrada de `step` - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 242, 277, 307 (y 112, 327)
* **Discrepancy Description**:
  * La tabla de transiciones no se da.
  * "Selección de nivel" no está en la lista de escenas de la línea 112, y "Mis niveles" no tiene escena.
  * Solo hay tres eventos, pero el plan usa `bossDefeated`, láser, nivel superado y golpe al jefe.
  * Faltan mecanismo de eventos, carga útil, forma de `input`, unidades de `dt` y orden de actualización.
  * No se dice cómo "Probar" conserva y restaura el estado del editor.
  * No se dice quién decide el final del juego: `boss.js` o `rules.js`.
* **Rationale & Recommendation**: definir las tablas y los tipos de datos, y nombrar al responsable del final de partida.

### 10. `sw.js`: lista de precaché y versionado - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** línea 212 (y 130)
* **Discrepancy Description**: no hay lista de archivos ni mecanismo de mantenimiento sin paso de compilación. No se dice cómo se incrementa `vN`, ni qué mensajes se usan para avisar y activar la nueva versión. El botón de actualización no tiene archivo asignado.
* **Rationale & Recommendation**: dar el array de recursos, dónde vive la versión (una constante) y el protocolo de mensajes.

### 11. `manifest.webmanifest` y `netlify.toml` incompletos - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 207, 217
* **Discrepancy Description**:
  * Al manifiesto le faltan `name`, `short_name`, `start_url`, `scope`, `id`, colores exactos y `purpose` por icono. No hay alternativa a `display: fullscreen` (por ejemplo `standalone`).
  * Del `netlify.toml` faltan `publish`, la sintaxis de las cabeceras y la decisión de excluir `tests/`, `tools/` y `docs/` del despliegue.
  * No hay cabeceras de caché para los módulos `src/*.js`.
* **Rationale & Recommendation**: dar el contenido de ambos archivos.

### 12. Entrada: teclado, ratón y táctil sin valores - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 247, 126
* **Discrepancy Description**: faltan el desfase y la sensibilidad táctil, el umbral de "toque corto" y las teclas por acción. Tampoco se dice si la pala se mueve al instante o con velocidad máxima, ni cómo se tratan la pérdida de foco y el multitoque.
* **Rationale & Recommendation**: añadir los valores y un mapa de teclas.

### 13. `storage.js` sin claves ni política de importación - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** línea 267
* **Discrepancy Description**: faltan los nombres de las claves y el formato del archivo de exportación. Tampoco se define qué cuenta como "cambio", qué pasa con un `id` repetido al importar, el límite de niveles ni la acción si `persist()` es rechazado. No está claro dónde se muestra la fecha de la última copia. `audio.js` depende de `storage.js` para el volumen, lo que contradice el diagrama (línea 84-85).
* **Rationale & Recommendation**: definir claves, formato de exportación y política de conflictos (sobrescribir, duplicar o rechazar). Aclarar quién guarda las preferencias de audio.

### 14. Editor sin especificar - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** línea 327 (y 26)
* **Discrepancy Description**: faltan:
  * profundidad de "deshacer" y si cubre un trazo completo;
  * cómo se asocian cápsulas a ladrillos y qué pasa si se sobrescribe el ladrillo;
  * cómo se colocan enemigos y compuertas;
  * nombre e ID al guardar (¿`crypto.randomUUID`?), bloqueo de guardado si el nivel es inválido y formato de los errores;
  * diferencia entre "Cargar" y "Mis niveles", y tamaño mínimo de celda en móvil.
  
  La entrada mezcla más de diez funciones en un párrafo.
* **Rationale & Recommendation**: dividir en viñetas y especificar cada comportamiento.

### 15. Bot y plan de pruebas insuficientes - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** líneas 331, 339-349, 365-366
* **Discrepancy Description**:
  * El bot solo "mueve la pala hacia la bola", pero debe lanzar, disparar al jefe en el nivel 20 y manejar la bola atrapada. No hay tope de pasos para "sin pasos infinitos".
  * Faltan pruebas para `rules.js`, `bricks.js`, `enemies.js`, `rng.js`, `paddle.js`, `scenes.js` y el acumulador, y no hay casos de migración ni JSON corrupto.
  * No hay casos concretos con entradas y resultados esperados.
  * El `localStorage` simulado y las utilidades compartidas no tienen archivo.
  * La verificación de "60 fps" y de "consola sin errores" no indica el método (por ejemplo, el contador de `?debug=1`) ni la duración de una "partida completa".
* **Rationale & Recommendation**: especificar el algoritmo del bot y el tope de pasos, ampliar las pruebas con casos concretos y definir el método de medición.

### 16. Contenido visual y sonoro sin catálogo - Severity: Minor-Major (tratado como Major)
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** líneas 219-222, 257, 262
* **Discrepancy Description**: no hay tamaños de sprite, paleta de colores, anchos de pala en píxeles, ni parámetros de síntesis de cada efecto (onda, frecuencia, duración). El diseño del icono tampoco se especifica, ni si los PNG se versionan.
* **Rationale & Recommendation**: dar una paleta y una tabla de efectos, o dejarlo explícitamente como libre.

### 17. Inconsistencias de contexto con el plan - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-style`
* **Affected Scope:** líneas 186 y 122
* **Discrepancy Description**: la línea 122 sigue diciendo que la vida y el patrón del jefe están "por definir", y la 124 no recoge el editor táctil.
* **Rationale & Recommendation**: actualizar el contexto para que coincida con el plan.

### 18. Lista de archivos: globs y faltantes - Severity: Nit
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** líneas 197-358, 339
* **Discrepancy Description**: la tarea 29 usa un glob aunque se conocen los seis nombres. No se menciona un archivo de estilos ni `.gitignore`, ni quién importa `debug.js` y `bot.js` desde `main.js`. No se menciona la estrategia de rutas relativas.
* **Rationale & Recommendation**: listar los archivos exactos y el grafo de importaciones.

### 19. `package.json` y versión de Node - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** líneas 350-353, 363
* **Discrepancy Description**: `node --test` sin argumentos puede descubrir archivos fuera de `tests/`, y no se indica la versión mínima de Node.
* **Rationale & Recommendation**: usar `node --test tests/` y declarar la versión mínima (por ejemplo en `engines` o en el README).

### 20. Lista de valores de `config.js` incompleta - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** línea 237 (y 267, 297, 312)
* **Discrepancy Description**: la lista omite el umbral de vida extra, el tope de vidas y el número de cambios para el aviso de exportar.
* **Rationale & Recommendation**: añadirlos.

### 21. Redacción imprecisa o redundante - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** líneas 207, 217, 232, 257, 297, 302, 358
* **Discrepancy Description**:
  * Línea 207: "necesario para que el móvil ofrezca Instalar" es una justificación incompleta, porque el service worker también cuenta.
  * Línea 217: explicación redundante de la caché.
  * Línea 232: "espiral de la muerte" es jerga.
  * Línea 257: "paleta moderna" es subjetivo.
  * Línea 297: la cadena de "y" es ambigua.
  * Línea 302: no explica en qué se diferencian los enemigos (la línea 21 pide el comportamiento de cada uno).
  * Línea 358: "cambiarlo cambia" repite la palabra.
* **Rationale & Recommendation**: reescribir de forma concreta y breve, por ejemplo "Cache-Control: no-cache en sw.js e index.html".

### 22. Terminología inconsistente - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** líneas 242, 327, 330, 366, 130
* **Discrepancy Description**: "selección de nivel" frente a "Mis niveles"; "navegador sin interfaz" frente a otras formas; el bot no declara qué acciones emite.
* **Rationale & Recommendation**: unificar los nombres.

### 23. Verificación: frases truncadas y sin decisión - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** líneas 362-366
* **Discrepancy Description**: "Ninguno obligatorio" y "No se fija un porcentaje" son ausencias sin decisión. "Test Coverage Requirement" lista lo probado, no un requisito. "Revisar la consola... sin errores" está truncada.
* **Rationale & Recommendation**: usar "No aplica" donde corresponda y reformular la frase de la consola.

### 24. Regla de alcanzabilidad definida solo en parte - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** línea 317
* **Discrepancy Description**: "no rodeados solo por dorados" no cubre otros casos de ladrillos inaccesibles.
* **Rationale & Recommendation**: ver hallazgo 3; formular la regla exacta.

### 25. Iconos: paso manual sin ubicar - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** líneas 219-227
* **Discrepancy Description**: guardar los PNG en `./icons/` es manual y no está en ningún hito.
* **Rationale & Recommendation**: asignarlo a un hito y decir que los PNG se versionan.

### 26. Idioma de los encabezados - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** encabezados del documento
* **Discrepancy Description**: encabezados en inglés con texto en español.
* **Rationale & Recommendation**: solo estilo; si es la plantilla, dejarlo así.

### 27. Aclaraciones menores de reglas - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** líneas 312, 297
* **Discrepancy Description**: no se dice qué ocurre con "salto de nivel" en un nivel propio o en "probar". Tampoco está claro qué módulo decide el final de partida.
* **Rationale & Recommendation**: incluirlo en la tabla de reglas del hallazgo 5.
