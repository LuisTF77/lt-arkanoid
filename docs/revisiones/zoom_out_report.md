# Informe de revisión Zoom Out

**Objetivo:** `D:\GESTION\Programacion\Proyectos\Arkanoid\docs\designs\arkanoid-local.md` (archivo completo, líneas 1-371)

**Estándar aplicado:** `zoom-out-standard.md`

## Estado de los revisores

| Revisor | Estado |
| --- | --- |
| `egm-zoom-out` | completado |
| `egm-inventive-catalyst` | completado |

Resultado: el documento supera la comprobación de suficiencia de contexto. No hay Blockers. Hay 5 Major y 5 Nit.

Nota: el proyecto es nuevo (no hay código que reutilizar). No se leyeron `concepts_brief.md` ni `design_draft.md`, así que la alineación con el brief no está verificada.

## Hallazgos priorizados

### Blocker

Ninguno.

### Major

#### 1. Modelo de colisión contradictorio con la Alternativa G
* **Revisores:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Ámbito:** "Decisiones tomadas por el autor / Colisiones", Alternativa G, ítem 17 (`collision.js`), ítem 29 (`collision.test.js`)
* **Descripción:** El ítem 17 dice que se resuelven esquinas y dos ladrillos "eligiendo el contacto más temprano del subpaso". Eso es un cálculo de barrido (tiempo de impacto). La Alternativa G rechazó el barrido por sus casos de borde. El documento paga el coste del barrido sin obtener su garantía. Además, la corrección de empuje hacia fuera puede alterar el rebote del arcade, y el propio documento pide comprobarlo. La seguridad contra el túnel depende de la velocidad máxima, que sigue abierta en Open Questions.
* **Recomendación:** Fijar un único modelo. Opción A: subpasos más cortos que el lado menor del ladrillo, resolución por menor penetración y sin selección del contacto más temprano. Opción B: admitir un barrido acotado (círculo contra rectángulo inflado, con rayo contra caja), separar "buscar el primer contacto" de "responder al contacto" y actualizar la Alternativa G. En ambos casos, definir un desempate determinista para esquinas. Cubrir esquinas y dos ladrillos en `collision.test.js`. Si se mantiene la corrección de empuje, usarla como invariante que falla de forma visible en depuración y pruebas.

#### 2. Criterio "un bot termina los 20 niveles" frágil y mal acotado
* **Revisores:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Ámbito:** Goals ("Criterio de sin fallos"), ítems 27 y 29 (`bot.js`, `bot.test.js`), Verification Plan, Open Questions (física y jefe)
* **Descripción:** Un bot que solo sigue la bola es un mal indicador de que un humano puede superar un nivel. Puede quedarse en bucle con ladrillos dorados y no gestiona cápsulas ni enemigos. La prueba no define un límite de pasos. Depende de valores de física y de jefe que aún están abiertos, así que recalibrar `config.js` puede romperla.
* **Recomendación:** Separar las invariantes. La validez y la alcanzabilidad son estáticas (validador). El bot comprueba "sin fallos ni bucles infinitos" con un presupuesto explícito de pasos por nivel e informa de qué nivel falla. Ejecutarlo contra una instantánea de configuración o con valores por defecto del jefe, para que el hito 6 no quede bloqueado. Sacar el ajuste del "feel" de las pruebas que bloquean.

#### 3. Durabilidad de los datos apoyada solo en `localStorage` y en un aviso pasivo
* **Revisor:** `egm-inventive-catalyst`
* **Ámbito:** "Almacenamiento", ítem 14 (`storage.js`), CUJ 3, Open Question del nombre en Netlify
* **Descripción:** Los niveles propios dependen del origen. Cambiar el nombre del sitio, o que el navegador expulse los datos aunque se pida `persist()`, los pierde. La mitigación es un aviso tras N cambios. El nombre del sitio figura como pregunta abierta, pero "Decisiones" ya dice que es fijo.
* **Recomendación:** Cerrar el nombre del sitio antes del hito 3. Añadir una detección al arrancar: si el almacén está vacío pero hay metadatos de copia previa, ofrecer importar. Ofrecer exportar o compartir al guardar un nivel (descarga o Web Share en móvil). Opcional: una interfaz fina de almacenamiento con un doble en memoria, para cambiar a IndexedDB sin tocar a los llamadores. Evitar el acoplamiento de que cambiar el origen sea irreversible, por ejemplo con un flujo de migración exportar/importar.

#### 4. Altura de abstracción: el plan de implementación baja a detalle de código
* **Revisor:** `egm-zoom-out`
* **Ámbito:** Detailed Implementation Plan, ítems 8, 17, 18, 20, 21, 22, 26 y 29
* **Descripción:** Se enumeran la lista completa de parámetros de `config.js`, las firmas `enter/update/draw/exit`, "mulberry32", el algoritmo de colisión, las reglas de exclusión de cada cápsula y la lista de botones del editor. Eso es detalle de implementación, no interfaces ni flujo de datos.
* **Recomendación:** Reducir cada ítem a responsabilidad, entradas/salidas y eventos. Conservar solo las decisiones con riesgo: paso fijo con subpasos y simulación desacoplada por eventos. Dejar los valores y los algoritmos para la implementación.

#### 5. Alcance inicial grande y optimización prematura
* **Revisor:** `egm-zoom-out`
* **Ámbito:** Hitos 4 a 6, ítems 22, 25 y 26, sección "Rendimiento"
* **Descripción:** El alcance inicial incluye 20 niveles diseñados a mano con dificultad creciente, un jefe de tres fases y un editor táctil. La sección de rendimiento prescribe pools para bolas, balas y partículas sin un cuello de botella demostrado. Una escena tipo Breakout es barata, y los topes ya salen de `config.js`.
* **Recomendación:** Mantener el orden de hitos. Marcar las fases del jefe y la edición táctil como recortables si el calendario se retrasa. Mantener el prerenderizado de sprites (coste bajo). Quitar los pools hasta que el panel de depuración muestre tirones por recolección de basura.

### Nit

#### 6. Abstracciones genéricas para pocos casos
* **Revisor:** `egm-zoom-out`
* **Ámbito:** "Cápsulas, ladrillos y enemigos", ítem 9 (tabla de transiciones de escenas)
* **Descripción:** Tablas de datos con apilado y funciones de aplicar/quitar para 7 cápsulas, y tabla de transiciones para unas 8 escenas.
* **Recomendación:** Un `switch` o un objeto simple basta. Generalizar solo si aparece un tercer mecanismo.

#### 7. Herramienta de iconos innecesaria
* **Revisor:** `egm-zoom-out`
* **Ámbito:** Ítems 5 y 6 (`tools/make-icons.html`)
* **Descripción:** Una página propia para generar 3 PNG.
* **Recomendación:** Usar PNG estáticos o un SVG hecho a mano, o un script puntual fuera del entregable.

#### 8. Responsabilidades mezcladas en `storage.js` y duplicación de captura de errores
* **Revisor:** `egm-zoom-out`
* **Ámbito:** Ítems 14, 27 y 28
* **Descripción:** `storage.js` mezcla persistencia, contador de cambios y política de aviso de copia. La captura con `window.onerror` está en el panel de depuración y en la prueba E2E.
* **Recomendación:** Mantener la lógica del aviso mínima o moverla a la capa de escenas. Unificar la captura de errores.

#### 9. Dependencia implícita del navegador sin interfaz en E2E
* **Revisor:** `egm-zoom-out`
* **Ámbito:** Goals, Verification Plan, ítem 30
* **Descripción:** El E2E requiere un navegador sin interfaz "que se elige al implementarla", lo que añade una dependencia pese a "sin dependencias".
* **Recomendación:** Registrar la elección de forma explícita, o limitar el E2E a la prueba manual en el móvil más el bot en Node.

#### 10. Versionado manual de la caché del service worker
* **Revisor:** `egm-inventive-catalyst`
* **Ámbito:** "PWA y versiones", ítems 3 y 4 (`sw.js`, `netlify.toml`)
* **Descripción:** El nombre `arkanoid-vN` y la lista de precache se mantienen a mano. Olvidar subir N o añadir un archivo deja versiones obsoletas o incompletas sin error visible. Una actualización a mitad de sesión puede mezclar módulos viejos y nuevos.
* **Recomendación:** Añadir una prueba que verifique que todo archivo de `src/` está en el precache (o un pequeño script que derive la versión de un hash). Aplicar la actualización solo en una frontera de escena (menú).

## Resumen

La arquitectura está bien separada: simulación sin DOM con eventos, un único formato de nivel y primitivas estándar de la plataforma. Las correcciones principales son unificar el modelo de colisión, acotar el criterio del bot, reforzar la durabilidad de los datos y bajar el nivel de detalle del plan.
