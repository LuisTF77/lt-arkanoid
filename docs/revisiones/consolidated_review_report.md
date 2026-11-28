# Informe de revisión consolidado

**Documento:** `docs/designs/arkanoid-local.md`
**Modo:** informe consolidado con todos los criterios (etapas 5 a 9).
**Corte:** FeatureRange = líneas 1..183, DetailedRange = líneas 184..fin.

## Veredicto

La arquitectura de alto nivel se sostiene: simulación sin DOM, formato único de nivel y APIs estándar. Los problemas están en lo que falta: el documento no es todavía implementable sin tomar decisiones de peso. Hay **6 Blockers**, **13 Major** consolidados y varios Nits.

Nota de recuento: `implementation_readiness_report.md` dice "6 / 9 / 12" en su línea de resumen. El recuento real de ese informe es 6 Blocker, 10 Major y 11 Nit.

## Estado de los revisores

Todos los revisores de las cinco etapas terminaron: zoom-out, inventive-catalyst, comprehension, design, structural, style, implementation-readiness, codebase-details. Ninguno quedó sin ejecutar.

## 🔴 Blockers

| # | Hallazgo | Qué falta |
| --- | --- | --- |
| B1 | **`config.js` sin valores iniciales** | Frecuencia de paso, velocidad inicial y máxima de la bola, subpasos, vidas, puntos, tope de pasos, umbral de vida extra y contador de cambios. Hace falta un valor provisional por defecto para no bloquear los hitos. |
| B2 | **Jefe sin especificar** | Vida total, umbrales de las tres fases, proyectiles, patrón y daño. Las Open Questions y el plan (línea 186) se contradicen sobre si está decidido. |
| B3 | **Esquema de nivel sin definir** | Tamaño de rejilla, codificación de celdas, campos de enemigos y cápsulas, `version`, `createdAt`, e identificadores. La regla de "alcanzable" solo se define en parte. |
| B4 | **Los 20 niveles fijos sin contenido ni criterio de dificultad** | Cómo se diseñan, quién los diseña y cómo crece la dificultad. |
| B5 | **Reglas del arcade sin especificar** | Ángulos de rebote, aceleración, puntos, golpes del plateado, comportamiento de enemigos, efecto y exclusiones de las siete cápsulas. No hay fuente de referencia ni criterio de aceptación para "fiel". |
| B6 | **Decisiones abiertas que bloquean el plan** | Herramienta del E2E (navegador sin interfaz) y nombre del sitio de Netlify. |

## 🟡 Major

| # | Hallazgo | Acción propuesta |
| --- | --- | --- |
| M1 | **El modelo de colisión contradice la Alternativa G.** "Contacto más temprano del subpaso" es un barrido, que se rechazó. La corrección de empuje puede alterar el rebote del arcade. | Elegir un solo modelo y describirlo: subpasos más cortos que el lado menor del ladrillo, desempate determinista en esquinas y dos ladrillos. Añadir casos de prueba. |
| M2 | **"Sin fallos" y el bot no son medibles.** 60 fps sin dispositivo ni método. Un bot que sigue la bola no supera dorados, enemigos ni jefe. Sin tope de pasos. | Definir el bot como prueba de humo con presupuesto de pasos. Fijar el móvil de referencia y cómo se mide. |
| M3 | **Persistencia y datos.** Solo `localStorage` con aviso pasivo, sin claves ni esquema guardado. No se explica por qué cambiar el nombre del sitio pierde datos. Importación sin política (archivo mixto, colisión de ids, fusión o reemplazo). | Definir claves, migración, política de importación y explicar el riesgo de origen. |
| M4 | **Alcance y hitos sin mapa.** Los 31 archivos no están asignados a hitos. El hito 1 pide 3 niveles sin origen. Faltan criterios de salida. Hay pools de objetos como optimización prematura. | Asignar cada archivo a un hito, marcar lo recortable (fases del jefe, edición táctil) y quitar los pools hasta medir. |
| M5 | **Altura de detalle contradictoria entre revisores.** Zoom-out pide reducir el plan a responsabilidades. Implementation-readiness pide más valores y contratos. | Decisión del autor: mover valores y reglas a un documento de especificación aparte, y dejar el diseño a nivel de arquitectura. |
| M6 | **Contratos sin definir.** Mecanismo de eventos, forma de `input` en `step`, lista de escenas (difiere entre secciones) y paso de un nivel sin guardar a "Probar". | Fijar `step` devuelve una lista de eventos, `input` es un objeto de pala y acciones, y una lista única de escenas. |
| M7 | **Falta una sección de Riesgos y Mitigaciones.** No cubre expulsión de `localStorage`, importación de JSON malicioso, service worker obsoleto ni origen de Netlify. | Añadir la sección. |
| M8 | **Alternativas.** "Rejected by author" en las siete sin razón propia, y faltan alternativas (hosting, render, almacenamiento, módulos ES). | Redactar razones técnicas concretas y añadir las alternativas ausentes. |
| M9 | **Service worker y PWA.** Lista de precaché, quién sube la versión, flujo de actualización, y `manifest.webmanifest` y `netlify.toml` incompletos. | Especificar el flujo y completar ambos archivos. Añadir una prueba que verifique el precaché. |
| M10 | **Entrada táctil y teclado sin valores.** Desfase del dedo, sensibilidad, mapa de teclas. | Fijar valores iniciales y el mapa de teclas. |
| M11 | **Editor sin especificar.** Tamaño de rejilla, pintura, deshacer, orden de "Mis niveles", progresión tras el nivel 20, y objetivo jefe en niveles propios. | Fijar política mínima de cada caso. |
| M12 | **Contenido visual y sonoro sin catálogo.** Paleta, lista de sprites y parámetros de cada sonido. | Añadir un catálogo mínimo. |
| M13 | **Redacción imprecisa.** Afirmación de mercado sin respaldo, una verificación pendiente mezclada con decisiones tomadas, valores vagos (`devicePixelRatio`, pools). | Quitar o respaldar la afirmación, separar lo pendiente y dar números. |

## 🟢 Nits

*   Abstracciones genéricas para pocos casos (tablas de cápsulas y escenas).
*   `tools/make-icons.html` para tres PNG: generarlos una vez y versionarlos.
*   `storage.js` mezcla persistencia, contador y política de aviso. Captura de errores duplicada entre `debug.js` y el E2E.
*   Inconsistencias de nombres (`levels/` frente a `std-levels.js`, `editor/` frente a dos archivos, diagrama incompleto) y de idioma en encabezados.
*   Términos sin definir: "feel", "compuertas", "pegada", "zona de pala", "brief".
*   Panel `?debug=1` en producción, párrafo denso de PWA, Open Questions sin responsable, "uso personal" frente a hosting público.
*   Fuente de las siete cápsulas, versión de Node y globs de la lista de archivos.
*   Prueba manual sin pasos ni criterios de aprobación.

## Matriz de trazabilidad

Los números se refieren a los hallazgos de cada informe.

| Consolidado | Etapa 5 (`zoom_out_report.md`) | Etapa 6 (`comprehension_report.md`) | Etapa 7 (`critic_report.md`) | Etapa 8 (`intermediate_zoom_out_report.md`) | Etapa 9 (`implementation_readiness_report.md`) |
| --- | --- | --- | --- | --- | --- |
| B1 | | 2 | 9 | M1 | 1, 20 |
| B2 | | 3 | 11 | | 2 |
| B3 | | 4 | 8 | M3 | 3, 24 |
| B4 | | | | | 4 |
| B5 | | 1 | 4, 18 | M1 | 5, 27 |
| B6 | 9 | | | M8 | 6 |
| M1 | 1 | 5 | | M2 | 8 |
| M2 | 2 | 12, 16, 18 | 5 | M5 | 15, 23 |
| M3 | 3 | 8, 13 | 10 | M3, M8 | 13 |
| M4 | 5 | 11 | | M4 | 7 |
| M5 | 4 | | | M6 | (contrario) 1 a 16 |
| M6 | | 9, 10 | | M7 | 9 |
| M7 | | | 1 | | |
| M8 | | 17 | 2, 3 | | |
| M9 | 10 | 6 | 13 | M8 | 10, 11 |
| M10 | | | | | 12 |
| M11 | | 3, 9, 13 | 11 | M3 | 14 |
| M12 | | | | | 16 |
| M13 | | 14 | 6, 7, 9 | | 21 |
| Nits | 6, 7, 8 | 14, 15, 16, 17, 18 | 12 a 17 | Nit | 17 a 19, 21 a 27 |

## Orden sugerido para resolver

1.  Decidir M5: dónde viven los valores y reglas (en el diseño o en una especificación aparte). De ello depende cómo se cierran B1, B2, B3 y B5.
2.  Cerrar B6 y M1, que cambian la arquitectura.
3.  Cerrar B1 a B5 con valores provisionales.
4.  Resolver el resto de Major y los Nits.
