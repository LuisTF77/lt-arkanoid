# Informe Zoom Out intermedio (Etapa 8)

**Objetivo:** `docs/designs/arkanoid-local.md` (archivo completo, 371 líneas).
**Estándar:** `zoom-out-standard.md`.
**Insumos:** `zoom_out_report.md` (etapa 5) y `comprehension_report.md` (etapa 6).

## Veredicto

- El documento dice qué se construye y por qué: un Arkanoid fiel al arcade, en PC y móvil, con editor propio.
- La arquitectura de alto nivel sigue en pie: simulación determinista sin DOM, cuatro módulos que tocan la plataforma, un único formato de nivel, APIs estándar y sin dependencias.
- No hay Blockers. Los problemas son de alcance sin acotar, complejidad recortable y altitud de detalle.
- Proyecto nuevo (todo "Create"): no hay código que reutilizar.

## Blocker

Ninguno.

## Major

1. **La meta principal ("fidelidad al arcade") no se puede comprobar.** Ámbito: Goals (línea 21), Open Questions (44-46), ítems 8 y 23. Las reglas del arcade no se escriben en ninguna parte y todo se delega a "calibrar". La calibración puede alargar los hitos 1 y 2 sin fin. Recomendación: añadir una lista corta de reglas obligatorias, fijar valores provisionales (frecuencia, velocidad máxima, subpasos, jefe) y aclarar si "fiel" significa mecánicas reconocibles o paridad exacta.
2. **El modelo de colisión se contradice con la Alternativa G.** "Contacto más temprano del subpaso" es un cálculo de barrido, que la Alternativa G rechazó. Es el componente de mayor riesgo, y la corrección de empuje puede alterar el rebote del arcade. Recomendación: elegir un solo modelo (subpasos más cortos que el lado menor del ladrillo con desempate determinista, o barrido acotado justificando el cambio en la Alternativa G).
3. **La progresión de niveles y las fronteras de alcance no están definidas.** Orden entre fijos y propios, si un nivel `usr-` puede tener objetivo jefe, puntuación y récord en "Probar", paso de un nivel sin guardar entre escenas, importación (fusión o reemplazo, colisión de identificadores) y lista de escenas inconsistente. Recomendación: fijar la política mínima de cada caso (por ejemplo: importar fusiona y regenera el id si hay colisión; "Probar" no toca el récord; los niveles propios no admiten el objetivo jefe).
4. **El alcance es grande y con ruta de recorte poco clara.** Hitos 4 a 6, ítems 22, 25 a 28 y "Rendimiento". No hay mapa entre los 31 archivos y los hitos. Recomendación: asignar cada archivo a un hito, marcar como recortables las fases del jefe y la edición táctil, y quitar los pools hasta que haya tirones medidos. Los sprites prerenderizados sí se justifican.
5. **El criterio "un bot termina los 20 niveles" es frágil.** Un bot que sigue la bola no gestiona dorados, enemigos ni jefe, y no hay tope de pasos. Recomendación: definirlo como prueba de humo (sin excepciones ni bucles, con presupuesto de pasos, indicando qué nivel falla). La alcanzabilidad la cubre el validador. Para el jefe, un caso aparte.
6. **El plan baja demasiado al detalle de código.** Ítems 8, 9, 15, 17, 18, 20, 21, 22, 26 y 29 (parámetros de config, `enter/update/draw/exit`, `mulberry32`, reglas de exclusión, botones del editor). Recomendación: reducir cada ítem a responsabilidad, entradas/salidas y eventos.
7. **La interfaz entre la simulación y los módulos no está definida.** `step(world, input, dt)` y los eventos no tienen mecanismo ni forma. De ella dependen los tests y el bot. Recomendación: `step` devuelve una lista de eventos, `input` es un objeto con posición objetivo de la pala y acciones, y ni el dibujo ni el audio devuelven nada a la simulación.
8. **Las decisiones de datos y despliegue siguen abiertas, aunque la arquitectura las da por tomadas.** Nombre del sitio de Netlify, flujo de actualización del service worker, quién sube `arkanoid-vN`, esquema guardado y contador de cambios fuera de `config.js`. Recomendación: cerrar el nombre del sitio antes del hito 3, describir qué ve el usuario ante una nueva versión y añadir una prueba que verifique que todo archivo de `src/` está en el precache.

## Nit

- Abstracciones para pocos casos: tablas con apilado y aplicar/quitar para 7 cápsulas y tabla de transiciones para unas 8 escenas. Basta un `switch` o un objeto simple.
- `tools/make-icons.html`: herramienta propia para 3 PNG. Es más simple generarlos una vez y versionarlos.
- `storage.js` mezcla persistencia, contador de cambios, política de aviso y exportación. La captura de errores está duplicada entre `debug.js` y el E2E.
- El navegador sin interfaz del E2E "se elige al implementarla", lo que contradice "sin dependencias". Registrarlo o limitar la verificación al bot en Node más la prueba manual en el móvil.
- Inconsistencias de nombres: `levels/ (JSON ...)` frente a `std-levels.js`; el diagrama omite varios archivos; el editor aparece como `editor/` y como dos archivos.
- Términos y metas vagos: "feel", "compuertas", "pegada", "60 fps en el móvil del autor" sin dispositivo ni método, "estilo moderno".
- Alternativas con razones de rechazo reducidas a "Rejected by author". La Alternativa E dice "`fetch` local" cuando se refiere a `file://`.
- Verificación: la prueba manual no tiene pasos ni criterios, y `"type": "module"` no se explica.
- Cápsulas ambiguas: exclusiones entre láser, atrapar y expandir, y qué pasa con ralentizar y multibola al perder la última bola.
- Validador de alcanzabilidad: "no rodeado solo por dorados" bastaría como primera versión.

## ¿Sigue valiendo la arquitectura de alto nivel?

Sí. La simulación pura con eventos, el formato único de nivel y el uso de Pointer Events, WebAudio, `localStorage` y service worker son simples y coherentes con el objetivo. Pasar a IndexedDB o a barrido continuo no obligaría a rehacer la estructura. El riesgo principal no es estructural: las metas (fidelidad, "sin fallos") no se pueden comprobar y los hitos 4 a 6 no tienen ruta de recorte. Antes de implementar conviene cerrar los Major 1, 2, 3 y 7.

## Limitaciones

- No se leyeron `concepts_brief.md` ni `design_draft.md`, así que la alineación con el brief no está verificada.
- No hay `README.md` ni `context.md` del proyecto que contrastar.
