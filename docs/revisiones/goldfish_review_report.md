Status: resolved

# Goldfish Annotated Review Report

**Target:** `docs/designs/arkanoid-local.md` (archivo completo)
**Fuente de hallazgos:** `consolidated_review_report.md`
**Modo:** aceptación automática de todas las propuestas, por indicación del usuario ("acepto todas tus recomendaciones").

## Decisión previa (M5)

Los valores, reglas y formatos pasan a una especificación aparte, `docs/designs/arkanoid-rules-spec.md`. El diseño queda a nivel de arquitectura y la remite. Esto resuelve la contradicción entre zoom-out (menos detalle) e implementation-readiness (más detalle).

## Hallazgos

| # | Severidad | Categoría | Resolución |
| --- | --- | --- | --- |
| B1 | Blocker | PROPOSE FIX | Valores iniciales en las secciones 2 a 6 de la especificación. `config.js` los recoge |
| B2 | Blocker | PROPOSE FIX | Jefe especificado en la sección 6: 36 de vida, tres fases, velocidades, intervalos y proyectiles |
| B3 | Blocker | PROPOSE FIX | Esquema de nivel y validador con recorrido de alcanzabilidad en la sección 8 |
| B4 | Blocker | PROPOSE FIX | Tabla de 20 niveles con dificultad y motivos en la sección 9 |
| B5 | Blocker | PROPOSE FIX | Qué es "fiel" (sección 1), ladrillos, puntos, cápsulas y enemigos (secciones 3 a 5) |
| B6 | Blocker | PROPOSE FIX | Se elimina el navegador sin interfaz del E2E. El nombre del sitio queda propuesto (`arkanoid-clasico`) y pendiente de comprobar que está libre |
| M1 | Major | PROPOSE FIX | Un solo modelo de colisión con desempate determinista. La Alternativa G ahora justifica el rechazo con números |
| M2 | Major | PROPOSE FIX | Bot de humo con presupuesto de pasos, 55 fps en 5 minutos y consola medida con el panel `?debug=1` |
| M3 | Major | PROPOSE FIX | Claves, migración, política de importación (fusionar, regenerar `id`) y explicación del origen |
| M4 | Major | PROPOSE FIX | Tabla de hitos con archivos y criterios de salida. Pools eliminados |
| M5 | Major | PROPOSE FIX | Especificación aparte (ver decisión previa) |
| M6 | Major | PROPOSE FIX | Sección "Contratos entre módulos": `step` devuelve eventos, forma de `input`, lista única de escenas |
| M7 | Major | PROPOSE FIX | Sección "Riesgos y mitigaciones" |
| M8 | Major | PROPOSE FIX (parcial) | Razones técnicas concretas en A, C y G, y alternativas H, I y J. **CONTEST** del prefijo "Rejected by author": es el formato que prescribe la plantilla de `egm-draft` |
| M9 | Major | PROPOSE FIX | Sección 12 de la especificación (versión manual, lista fija, test de precaché, actualización solo desde el menú). Manifiesto y `netlify.toml` completados |
| M10 | Major | PROPOSE FIX | Mapa de teclas y gestos en la sección 10 |
| M11 | Major | PROPOSE FIX | Progresión, "Mis niveles", `test`, objetivo `boss` solo en `std-20`, deshacer a 50 pasos |
| M12 | Major | PROPOSE FIX | Paleta y sonidos en la sección 13 |
| M13 | Major | PROPOSE FIX | Afirmación de mercado reformulada, verificación pendiente movida a Open Questions, `devicePixelRatio` máximo 2 y topes numéricos |
| Nit | Nit | PROPOSE FIX | Herramienta de iconos eliminada, nombres del diagrama corregidos, `package.json` explicado y versión de Node fijada, Alternativa E aclarada, términos definidos |
| Nit | Nit | DECLINE | Tabla de cápsulas y de escenas se mantienen como tablas (el modo de pruebas las usa). Panel `?debug=1` solo existe con el parámetro y sin coste. Idioma de los encabezados: son los de la plantilla. `storage.js` se mantiene en un archivo |

## Pendiente de la persona autora

*   Comprobar que `arkanoid-clasico` está libre en Netlify, o elegir otro nombre antes del primer despliegue.
*   Anotar el modelo del móvil de referencia en el README.

## Recuento

*   Aceptadas (PROPOSE FIX): 6 Blockers, 13 Major y la mayoría de los Nits.
*   Contestadas (CONTEST): 1 parte de M8.
*   Escaladas (ESCALATE): 0.
*   Rechazadas (DECLINE): 4 Nits.
*   Sin atender: 0 Blockers ni Major.
