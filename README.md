# Arkanoid local

Clon personal del Arkanoid arcade de 1986. Diseño en [docs/designs/arkanoid-local.md](docs/designs/arkanoid-local.md) y valores en [docs/designs/arkanoid-rules-spec.md](docs/designs/arkanoid-rules-spec.md).

## Estado

Los seis hitos del diseño están implementados: núcleo, reglas del arcade, táctil, sonido y PWA, los niveles, el editor con copias de seguridad y los jefes. Hay 40 niveles fijos: el 20 tiene un jefe y el 40, el jefe final, más difícil. Del 21 al 40 la dificultad sube: más plateados y dorados, plateados más duros, tres enemigos y la bola sale más rápida en cada nivel. Los valores de juego (velocidades, vida y disparos de los jefes, puntos) se ajustan en `src/config.js`.

## Móvil de referencia

iPhone 15 Pro. Sobre este dispositivo se mide el criterio de 55 fps de media en una partida de 5 minutos.

## Despliegue

El juego se publica solo en `https://www.luistf.com/arkanoid/`, alojado en Blumhost (Apache o LiteSpeed); la portada de la web personal enlaza a `arkanoid/`. Ya no se publica en Netlify.

Prepara la carpeta `dist/` (solo contiene lo que el juego necesita, sin documentos de diseño ni informes):

```powershell
npm run dist
```

Para subirla, en el Administrador de archivos de cPanel: carga el zip de `dist/` en `public_html/arkanoid` y extráelo sobrescribiendo. `dist/` incluye un `.htaccess` para que el servidor no guarde en caché el service worker ni la página. `manifest.webmanifest` usa rutas relativas (`./`) en `start_url` y `scope`, así que la aplicación se instala bien en esa subcarpeta. No cambies la dirección: cambiaría el origen y se perderían los niveles guardados en el navegador. Exporta una copia de seguridad antes de cualquier cambio.

Antes de cada despliegue con cambios, sube `VERSION` en `sw.js` y en `src/version.js` (deben coincidir; `npm test` lo comprueba). Si no la subes, los móviles que ya tienen la aplicación instalada no verán la versión nueva.

Una versión nueva no se aplica sola: el service worker la descarga y la deja esperando. En el menú aparece el botón «Hay una versión nueva: actualizar», que la activa. «Forzar actualización» borra las cachés y recarga, por si algo se queda atascado.

## Desarrollo

El juego usa módulos ES y no funciona con doble clic (`file://`). Sirve la carpeta con un servidor estático:

```powershell
npx --yes serve . -l 8080
```

y abre `http://localhost:8080`. Con la tecla `P` o `Esc` se pausa, con las flechas o `A` y `D` se mueve la pala, y con el espacio se lanza la bola (o explota la bomba, si se ha recogido la cápsula `X`).

## Niveles y progreso

El botón «Niveles» del menú muestra un botón por cada nivel fijo. Se pueden jugar los niveles ya superados y el siguiente pendiente; los demás aparecen con candado. El progreso se guarda en el navegador (`arkanoid.v1.progress`) y no va en la copia de seguridad. Empezar desde un nivel da 3 vidas y 0 puntos.

El modo desarrollador (panel de FPS y atajos con Mayús, y todos los niveles abiertos) se activa de forma oculta desde el menú; ya no existe `?debug=1`.

## Pruebas

```powershell
npm test
```

Requiere Node 20 o superior. No hay dependencias.
