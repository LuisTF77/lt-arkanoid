# Informe de revisión Goldfish

**Objetivo:** `D:\GESTION\Programacion\Proyectos\Arkanoid\docs\designs\arkanoid-local.md` (líneas 1-183)

Estándar aplicado a `egm-design` y `egm-structural`: `feature-spec-standard.md`.

## Estado de los revisores

| Revisor | Estado |
| --- | --- |
| `egm-design` | completed |
| `egm-structural` | completed |
| `egm-style` | completed |

Resumen de severidad: 0 Blocker, 9 Major, 9 Nit (tras deduplicar).

## Hallazgos priorizados

### Blocker

Ninguno.

### Major

#### 1. Falta la sección de Riesgos y Mitigaciones - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-structural`
* **Affected Scope:** líneas 74-183 (no hay sección entre Technical Plan y Alternatives)
* **Discrepancy Description**: El estándar exige modos de fallo, implicaciones de seguridad, límites de escala y mitigaciones. Los riesgos están dispersos (líneas 44, 78, 79). No se tratan: expulsión de `localStorage` por el sistema en PWAs instaladas, cuota de ~5 MB sin comportamiento ante error, importación de JSON manipulado (validación, tamaño, versión mayor que la soportada, colisión de `uuid`), caché obsoleta del service worker sin ruta de reversión, ni diferencias de audio y `visibilitychange` entre iOS Safari y Chrome.
* **Rationale & Recommendation**: Añadir `## Risks & Mitigations` con riesgo, impacto y mitigación. Definir que una importación con versión mayor se rechaza con mensaje.

#### 2. Atribución "Rejected by author" en todas las alternativas - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-structural`, `egm-style`
* **Affected Scope:** líneas 146, 152, 158, 164, 170, 176, 182
* **Discrepancy Description**: El estándar prohíbe atribuir un rechazo a un mantenedor sin enlazar issue, discusión o PR. Cada rechazo sí da una razón técnica, pero el prefijo es innecesario y está en inglés dentro de texto en español. Algunas razones son débiles: "pesados" (Godot, 151) y "ahorra poco" (Phaser, 163) sin cuantificar; la alternativa G se descarta por coste de código aunque se añaden tres mitigaciones de coste similar.
* **Rationale & Recommendation**: Quitar el prefijo y dejar solo el compromiso técnico, con costes concretos.

#### 3. Alternativas relevantes ausentes - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** líneas 80, 130, 140-182
* **Discrepancy Description**: Hosting (solo Netlify; no se compara GitHub Pages ni Cloudflare Pages), render (canvas 2D frente a WebGL o DOM), almacenamiento (un blob frente a una clave por nivel) y módulos ES frente a scripts clásicos (con coste real: no funciona `file://`).
* **Rationale & Recommendation**: Añadir brevemente cada una con su razón de rechazo.

#### 4. Fidelidad al arcade sin fuente de referencia ni criterio de aceptación - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** líneas 11, 15, 21, 45-46, 54, 78, 178-182
* **Discrepancy Description**: La fidelidad es el objetivo principal, pero frecuencia de paso, velocidad máxima, subpasos, ángulos y puntos se difieren a la calibración. No se nombra la fuente (vídeo, análisis de ROM) ni la prueba. "Replica" (11) sobreestima el estado actual. Sin cotas no se puede verificar la ausencia de atravesamiento a velocidad máxima, que justifica rechazar la colisión continua.
* **Rationale & Recommendation**: Nombrar la fuente, definir el criterio de fidelidad, fijar rangos como restricciones y enunciar el invariante (velocidad máxima x dt menor que la dimensión mínima del ladrillo entre subpasos). Cambiar "replica" por "reproduce las mecánicas listadas en Goals".

#### 5. Criterio de "sin fallos" poco medible - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** líneas 28-32, 54
* **Discrepancy Description**: El título sobreafirma. "60 fps" no indica dispositivo (en 54 ni siquiera el calificador de 30), método ni tolerancia. "Sin errores en consola" no tiene escenario. "Se pueden superar" solapa con el bot, que no sustituye la jugabilidad humana ni cubre al jefe sin parámetros.
* **Rationale & Recommendation**: Renombrar a "Criterios de aceptación", definir métrica (p. ej. p95 del tiempo de fotograma), semilla y criterio del bot, y la prueba del jefe.

#### 6. Afirmación de mercado sin respaldo - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** línea 15
* **Discrepancy Description**: "No hay una versión que cumpla las tres cosas" no está respaldada.
* **Rationale & Recommendation**: Reformular como requisito del autor ("El autor no encontró...").

#### 7. Verificación pendiente dentro de "Decisiones tomadas" - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** línea 78 (y 76)
* **Discrepancy Description**: "Hay que comprobar que esta corrección no cambia el rebote..." es una tarea abierta; "casos normales" no está definido y no hay plan de verificación.
* **Rationale & Recommendation**: Mover a Open Questions o a un plan de pruebas y definir los casos.

#### 8. "Alcanzable" sin definir - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** líneas 60, 116
* **Discrepancy Description**: No se define si es por flood-fill o por simulación. Ladrillos tras dorados indestructibles pueden ser inalcanzables según el ángulo. Afecta a coste y corrección del validador.
* **Rationale & Recommendation**: Definir el chequeo en una frase.

#### 9. Valores vagos donde se esperan números - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** líneas 105-106, 138
* **Discrepancy Description**: `devicePixelRatio` "acotado" y "topes con pools" no dan valores.
* **Rationale & Recommendation**: Dar cifras o trasladarlas a Open Questions.

### Nit

#### 10. Riesgo de pérdida de datos por origen subestimado - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** líneas 44, 80
* **Discrepancy Description**: Renombrar el sitio Netlify pierde todos los niveles; no se evalúan los términos del plan gratuito.
* **Rationale & Recommendation**: Fijar el nombre antes del primer lanzamiento y documentar exportar antes de cambiar el origen; valorar dominio propio.

#### 11. Jefe y salto de nivel sin especificar - Severity: Nit
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** líneas 68-72, 122, 46, 134
* **Discrepancy Description**: Sin fases ni ataques. No se aclara si la cápsula de salto o el salto de depuración cuentan para "superó 19 niveles". "Patrón" (122) no está en Open Questions (46) y la frase duplica esa sección.
* **Rationale & Recommendation**: Armonizar ambas listas y aclarar la regla.

#### 12. Panel `?debug=1` en producción - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** línea 134
* **Discrepancy Description**: Vidas infinitas y salto de nivel afectan a la puntuación máxima.
* **Rationale & Recommendation**: Excluir puntuaciones con flags de depuración o desactivar el panel en el despliegue.

#### 13. Párrafo de PWA denso y decisión diferida - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** línea 130
* **Discrepancy Description**: Más de 8 decisiones en un párrafo; cita un "brief" que el lector puede no tener; el navegador sin interfaz se elige "al implementar" sin figurar en Open Questions.
* **Rationale & Recommendation**: Dividir en viñetas, citar o eliminar la referencia al brief y mover la decisión diferida.

#### 14. Coherencia de idioma, encabezados y formato - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** líneas 3-5, 7, 52-54, 74, 102, y etiquetas de Alternatives
* **Discrepancy Description**: Mezcla de H2 en inglés y H3 en español; etiquetas en inglés sobre texto en español; dos estilos de dos puntos en negrita; "Technical Plan (Architecture)" frente a "Proposed Architecture" del estándar; regla horizontal usada una sola vez.
* **Rationale & Recommendation**: Elegir una convención y aplicarla.

#### 15. Open Questions sin responsable ni bloqueo - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-design`
* **Affected Scope:** líneas 42-46
* **Discrepancy Description**: No indican responsable, fecha ni cuáles bloquean la implementación.
* **Rationale & Recommendation**: Añadir esos campos.

#### 16. Términos subjetivos y redundancias - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** líneas 17, 27, 54
* **Discrepancy Description**: "De estilo moderno" no es medible; la línea 17 repite el Overview y la arquitectura.
* **Rationale & Recommendation**: Definir o eliminar el término y recortar la repetición.

#### 17. Coherencia "uso personal" frente a hosting público - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** línea 11
* **Discrepancy Description**: Se dice "uso personal" pero se publica en una URL pública.
* **Rationale & Recommendation**: Declarar si lo público es intencional.

#### 18. Fuente de las siete cápsulas - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** línea 21
* **Discrepancy Description**: El conjunto de cápsulas varía según la versión del arcade.
* **Rationale & Recommendation**: Citar la versión de referencia.
