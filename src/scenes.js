import { createBot } from './bot.js';
import { CONFIG } from './config.js';
import { STD_LEVELS as ALL_LEVELS } from './levels/std-levels.js';
import { createWorld, step } from './sim/world.js';
import * as storage from './storage.js';

const STD_LEVELS = ALL_LEVELS;

// Máquina de escenas: menu, game, pause, gameOver y editor.
// La escena game sirve para tres modos: std (los niveles fijos), custom (un nivel propio)
// y test (probar desde el editor: vidas infinitas, sin puntos ni récord).
export function createScenes({ renderer, audio, onSceneChange, hooks }) {
  const V = CONFIG.view;
  let current = null;
  let currentName = '';
  let autoplay = false;

  const scenes = {
    menu: {
      enter() {},
      update(dt, acts) {
        if (acts.launch) go('game', { mode: 'std', index: 0, score: 0, lives: CONFIG.lives.start });
      },
      draw() {
        renderer.text('ARKANOID', V.width / 2, 50, { align: 'center', size: 24 });
        renderer.text('Toca o pulsa ESPACIO', V.width / 2, 100, { align: 'center' });
        renderer.text('para empezar', V.width / 2, 112, { align: 'center' });
        renderer.text(`Récord: ${storage.getHi()}`, V.width / 2, 135, { align: 'center', color: '#ffd83d' });
        renderer.text(`${STD_LEVELS.length} niveles, 2 jefes y los tuyos`, V.width / 2, 152, {
          align: 'center',
          color: '#7f8db3',
        });
      },
    },

    game: {
      enter(params) {
        this.params = params;
        this.mode = params.mode ?? 'std';
        this.levels = params.levels ?? STD_LEVELS;
        this.index = params.index ?? 0;
        this.wait = 0;
        this.bot = null;
        // Los niveles propios y las pruebas usan el nivel 1 para los plateados y los puntos.
        const prefs = storage.getPrefs();
        this.world = createWorld(this.levels[this.index], {
          levelNumber: this.mode === 'std' ? this.index + 1 : 1,
          seed: this.index + 1,
          score: params.score ?? 0,
          lives: params.lives ?? CONFIG.lives.start,
          // Aceleración por rebotes: se configura en Ajustes.
          ramp: { after: prefs.rampAfter, step: prefs.rampStep },
        });
        if (this.mode === 'test') this.world.infiniteLives = true;
        document.body.dataset.mode = this.mode;
      },
      update(dt, acts) {
        if (acts.pause && this.world.phase !== 'cleared') {
          go('pause', { game: this });
          return;
        }
        // Autoplay del modo desarrollador (Mayús+B): el bot sustituye a la entrada.
        let input = acts;
        if (autoplay) {
          this.bot ??= createBot(this.index + 1);
          input = { ...acts, ...this.bot(this.world, dt) };
        }
        audio?.handle(step(this.world, input, dt));
        if (this.world.phase === 'cleared' || this.world.phase === 'gameOver') {
          this.wait += dt;
          if (this.wait > 1.5) this.finishLevel();
        }
      },
      finishLevel() {
        const w = this.world;
        const won = w.phase === 'cleared';
        // Superar un nivel fijo desbloquea el siguiente en la pantalla de niveles.
        if (won && this.mode === 'std') storage.markCleared(this.index + 1);
        if (this.mode === 'test') {
          go('editor', {});
        } else if (this.mode === 'custom') {
          go('gameOver', { score: w.score, won, mode: 'custom' });
        } else if (won && this.index + 1 < this.levels.length) {
          go('game', { mode: 'std', index: this.index + 1, score: w.score, lives: w.lives });
        } else {
          const record = storage.setHi(w.score);
          // Derrotar al jefe del último nivel termina el juego.
          if (won) go('ending', { score: w.score, record });
          else go('gameOver', { score: w.score, won, mode: 'std' });
        }
      },
      draw(alpha) {
        renderer.drawWorld(this.world, alpha);
        if (this.mode === 'test') renderer.text('PRUEBA', V.width / 2, 24, { align: 'center', color: '#ffd83d' });
        if (this.world.phase === 'ready') {
          renderer.text('Toca o ESPACIO para lanzar', V.width / 2, 190, { align: 'center', color: '#7f8db3' });
        }
        if (this.world.phase === 'cleared') {
          renderer.overlay([{ text: 'NIVEL SUPERADO', size: 16 }]);
        }
      },
    },

    pause: {
      enter(params) {
        this.game = params.game;
      },
      update(dt, acts) {
        if (acts.pause || acts.launch) {
          current = this.game;
          currentName = 'game';
          onSceneChange?.('game');
        }
      },
      draw() {
        renderer.drawWorld(this.game.world, 1);
        renderer.overlay([{ text: 'PAUSA', size: 16 }, { text: 'Toca o pulsa P para seguir' }]);
      },
    },

    gameOver: {
      enter(params) {
        this.params = params;
        this.wait = 0;
      },
      update(dt, acts) {
        this.wait += dt;
        if (this.wait > 0.5 && acts.launch) go('menu');
      },
      draw() {
        const { won, mode, score } = this.params;
        const title = mode === 'custom' ? (won ? 'NIVEL SUPERADO' : 'FIN DE LA PARTIDA') : won ? 'FIN DE LOS NIVELES' : 'FIN DE LA PARTIDA';
        renderer.text(title, V.width / 2, 100, { align: 'center', size: 16 });
        renderer.text(`Puntos: ${score}`, V.width / 2, 130, { align: 'center' });
        if (mode === 'std') renderer.text(`Récord: ${storage.getHi()}`, V.width / 2, 146, { align: 'center', color: '#ffd83d' });
        renderer.text('Toca o pulsa ESPACIO', V.width / 2, 180, { align: 'center', color: '#7f8db3' });
      },
    },

    // Final del juego: tras derrotar al jefe final del último nivel.
    ending: {
      enter(params) {
        this.params = params;
        this.wait = 0;
      },
      update(dt, acts) {
        this.wait += dt;
        if (this.wait > 1 && acts.launch) go('menu');
      },
      draw() {
        const { score, record } = this.params;
        renderer.text('¡ENHORABUENA!', V.width / 2, 70, { align: 'center', size: 18, color: '#ffd83d' });
        renderer.text('Has derrotado al jefe final', V.width / 2, 100, { align: 'center' });
        renderer.text(`y completado los ${STD_LEVELS.length} niveles`, V.width / 2, 112, { align: 'center' });
        renderer.text(`Puntos: ${score}`, V.width / 2, 140, { align: 'center' });
        renderer.text(record ? '¡Nuevo récord!' : `Récord: ${storage.getHi()}`, V.width / 2, 156, {
          align: 'center',
          color: '#ffd83d',
        });
        renderer.text('Toca o pulsa ESPACIO', V.width / 2, 190, { align: 'center', color: '#7f8db3' });
      },
    },

    // El editor vive en el DOM; esta escena solo lo abre y lo cierra.
    editor: {
      enter(params) {
        hooks.editor().open(params?.level);
      },
      update() {},
      draw() {},
      exit() {
        hooks.editor().close();
      },
    },
  };

  function go(name, params) {
    current?.exit?.();
    if (name !== 'game' && name !== 'pause') document.body.dataset.mode = '';
    currentName = name;
    current = scenes[name];
    current.enter(params);
    onSceneChange?.(name);
  }

  go('menu');

  return {
    go,
    // Probar un nivel del editor: vidas infinitas, sin puntos ni récord. Al acabar vuelve al editor.
    startTest(level) {
      go('game', { mode: 'test', levels: [level], index: 0, score: 0, lives: 3 });
    },
    // Botón «Salir» durante una prueba o un nivel propio.
    exitCurrent() {
      if (currentName !== 'game' && currentName !== 'pause') return;
      const game = currentName === 'pause' ? current.game : current;
      go(game.mode === 'test' ? 'editor' : 'menu', {});
    },
    // Solo para el modo desarrollador: permite inspeccionar y forzar el estado.
    debugState: () => ({ name: currentName, scene: current }),
    toggleAutoplay() {
      autoplay = !autoplay;
      return autoplay;
    },
    // Atajo de depuración: da el nivel por superado.
    debugSkip() {
      if (currentName !== 'game') return;
      current.world.phase = 'cleared';
      current.wait = 2;
    },
    update(dt, acts) {
      current.update(dt, acts);
    },
    draw(alpha) {
      current.draw(alpha);
    },
    // La pausa también se activa al ocultar la página.
    onHidden() {
      if (currentName === 'game' && current.world.phase === 'playing') go('pause', { game: current });
    },
  };
}
