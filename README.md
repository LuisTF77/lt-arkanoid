# Arkanoid local

Clon personal del Arkanoid arcade de 1986. Diseño en [docs/designs/arkanoid-local.md](docs/designs/arkanoid-local.md) y valores en [docs/designs/arkanoid-rules-spec.md](docs/designs/arkanoid-rules-spec.md).

## Estado

Los seis hitos del diseño están implementados: núcleo, reglas del arcade, táctil, sonido y PWA, los 20 niveles, el editor con copias de seguridad y el jefe del nivel 20. Los valores de juego (velocidades, vida y disparos del jefe, puntos) son provisionales y se ajustan en `src/config.js`.

## Móvil de referencia

iPhone 15 Pro. Sobre este dispositivo se mide el criterio de 55 fps de media en una partida de 5 minutos.

## Despliegue

Sitio de Netlify: `lt-arkanoid` (`https://lt-arkanoid.netlify.app`). No cambies el nombre del proyecto: cambiaría el origen y se perderían los niveles guardados en el navegador. Exporta una copia de seguridad antes de cualquier cambio de nombre.

Para publicar, prepara la carpeta `dist/` (solo contiene lo que el juego necesita, sin documentos de diseño ni informes) y arrástrala a la página de despliegues del sitio en Netlify:

```powershell
npm run dist
```

El mismo `dist/` se publica también en `https://www.luistf.com/arkanoid/` (la portada de la web personal enlaza a `arkanoid/`). Por eso `manifest.webmanifest` usa rutas relativas (`./`) en `start_url` y `scope`: así la aplicación se instala bien tanto en la raíz de Netlify como en esa subcarpeta. Esa web está en Blumhost (Apache o LiteSpeed), donde no se aplica `netlify.toml`; por eso `dist/` incluye también un `.htaccess` con las mismas cabeceras. Para subirlo, en el Administrador de archivos de cPanel: carga el zip de `dist/` en `public_html/arkanoid` y extráelo sobrescribiendo.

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
