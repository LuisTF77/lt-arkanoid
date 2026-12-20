import { CONFIG } from './config.js';
import { bossPhase } from './sim/boss.js';
import { CAPSULES } from './sim/capsules.js';
import { isRamping } from './sim/world.js';
import { createSprites, FLAME, PALETTE } from './sprites.js';

// Dibuja el estado en un canvas lógico de 224 x 256 escalado a la pantalla.
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const V = CONFIG.view;
  const F = CONFIG.field;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dpr = 1;
  let sprites = null;

  const mapper = {
    x(clientX) {
      const rect = canvas.getBoundingClientRect();
      return ((clientX - rect.left) * dpr - offsetX) / scale;
    },
    dx(deltaClientX) {
      return (deltaClientX * dpr) / scale;
    },
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, V.dprMax);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    scale = Math.min(canvas.width / V.width, canvas.height / V.height);
    offsetX = (canvas.width - V.width * scale) / 2;
    offsetY = (canvas.height - V.height * scale) / 2;
    const spriteScale = Math.max(1, Math.ceil(scale));
    if (!sprites || sprites.scale !== spriteScale) sprites = createSprites(spriteScale);
  }
  window.addEventListener('resize', resize);
  resize();

  function beginFrame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.beginPath();
    ctx.rect(0, 0, V.width, V.height);
    ctx.clip();
  }

  function text(str, x, y, opts = {}) {
    ctx.font = `${opts.size ?? 8}px "Courier New", monospace`;
    ctx.fillStyle = opts.color ?? PALETTE.hud;
    ctx.textAlign = opts.align ?? 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }

  function drawFrame() {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, F.top - 8, V.width, 8);
    ctx.fillRect(0, F.top, F.left, V.height - F.top);
    ctx.fillRect(F.right, F.top, V.width - F.right, V.height - F.top);
  }

  function drawHud(world) {
    text(`PUNTOS ${String(world.score).padStart(6, '0')}`, 8, 4);
    text(`VIDAS ${Math.max(0, world.lives)}`, V.width - 8, 4, { align: 'right' });
    text(`NIVEL ${world.levelNumber}`, V.width / 2, 4, { align: 'center' });
    const effects = [];
    if (world.mode) effects.push(CAPSULES[world.mode].name);
    if (world.slow > 0) effects.push(`${CAPSULES.S.name} ${Math.ceil(world.slow)}`);
    if (world.bomb) effects.push(CAPSULES.X.name);
    if (isRamping(world)) effects.push('ACELERA');
    if (effects.length) text(effects.join('  '), 12, 246, { color: '#7f8db3' });
  }

  function drawBoss(boss, world, alpha) {
    if (boss.state === 'dead') return;
    const cfg = boss.cfg;
    const final = cfg.kind === 'final';
    const x = boss.px + (boss.x - boss.px) * alpha;
    const y = boss.py + (boss.y - boss.py) * alpha;
    const phase = Math.max(0, bossPhase(boss.hp, cfg));
    const lastPhase = phase === cfg.phases.length - 1;
    // Parpadea tras un golpe y tiembla al morir.
    const flash = boss.invuln > 0 && Math.floor(world.time * 30) % 2 === 0;
    const shake = boss.state === 'dying' ? Math.sin(world.time * 80) * 2 : 0;
    ctx.save();
    ctx.translate(x + shake, y);
    if (boss.state === 'dying') ctx.globalAlpha = 1 - Math.min(1, boss.dyingT / cfg.dyingSeconds) * 0.6;
    const w = boss.w;
    const h = boss.h;
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, flash ? '#ffffff' : cfg.colors[phase]);
    grad.addColorStop(1, final ? '#2a0f3a' : '#1b2447');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (final) {
      // Jefe final: cuerpo con cuernos y mandíbula dentada.
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(-w / 2 + 8, -h / 2 + 6);
      ctx.lineTo(w / 2 - 8, -h / 2 + 6);
      ctx.lineTo(w / 2, -h / 2);
      ctx.lineTo(w / 2 - 2, h / 2 - 6);
      for (let i = 0; i < 6; i++) {
        const tx = w / 2 - 6 - i * ((w - 12) / 5);
        ctx.lineTo(tx + 3, h / 2 - 6);
        ctx.lineTo(tx, h / 2);
      }
      ctx.lineTo(-w / 2 + 2, h / 2 - 6);
      ctx.closePath();
    } else {
      ctx.roundRect(-w / 2, -h / 2, w, h, 6);
    }
    ctx.fill();
    ctx.strokeStyle = '#e8eefc';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0b0f1f';
    const eye = lastPhase ? '#ff5d5d' : final ? '#ffd83d' : '#e8eefc';
    if (final) {
      // Tres ojos.
      for (const ex of [-18, -4, 10]) ctx.fillRect(ex, -4, 8, 8);
      ctx.fillStyle = eye;
      for (const ex of [-16, -2, 12]) ctx.fillRect(ex, -2, 4, 4);
    } else {
      // Ojos y boca.
      ctx.fillRect(-14, -6, 8, 8);
      ctx.fillRect(6, -6, 8, 8);
      ctx.fillStyle = eye;
      ctx.fillRect(-12, -4, 4, 4);
      ctx.fillRect(8, -4, 4, 4);
      ctx.fillStyle = '#0b0f1f';
      ctx.fillRect(-12, 8, 24, 4);
    }
    ctx.restore();

    ctx.fillStyle = final ? '#ff6bd6' : '#ff5d5d';
    for (const s of boss.shots) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBossBar(boss) {
    const total = V.width - 16;
    ctx.fillStyle = '#1b2447';
    ctx.fillRect(8, 12, total, 3);
    ctx.fillStyle = boss.cfg.colors[Math.max(0, bossPhase(boss.hp, boss.cfg))];
    ctx.fillRect(8, 12, (total * Math.max(0, boss.hp)) / boss.maxHp, 3);
  }

  function drawEnemy(e, alpha) {
    const x = e.px + (e.x - e.px) * alpha;
    const y = e.py + (e.y - e.py) * alpha;
    ctx.save();
    ctx.translate(x, y);
    if (e.type === 'cono') {
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(0, e.h / 2);
      ctx.lineTo(-e.w / 2, -e.h / 2);
      ctx.lineTo(e.w / 2, -e.h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7a4a14';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#d65bff';
      ctx.beginPath();
      ctx.arc(0, 0, e.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, e.w / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Destello de la bomba: un círculo de casillas, que en píxeles es una elipse (las casillas son de 16 x 8).
  function drawExplosion(ex) {
    const k = Math.min(1, ex.t / CONFIG.capsule.bombFlashSeconds);
    const grow = 1 - (1 - k) * (1 - k);
    const cx = ex.x + ex.w / 2;
    const cy = ex.y + ex.h / 2;
    const w = ex.w * (0.4 + 0.6 * grow);
    const h = ex.h * (0.4 + 0.6 * grow);
    ctx.save();
    ctx.globalAlpha = 0.75 * (1 - k);
    ctx.fillStyle = '#ffd83d';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9 * (1 - k);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 4, h / 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorld(world, alpha = 1) {
    drawFrame();
    for (const b of world.bricks.list) {
      if (b.alive) ctx.drawImage(sprites.bricks[b.code], b.x, b.y, b.w, b.h);
    }
    if (world.boss) drawBoss(world.boss, world, alpha);
    for (const c of world.capsules) {
      ctx.drawImage(sprites.capsules[c.code], c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
    }
    for (const e of world.enemies) drawEnemy(e, alpha);
    for (const ex of world.explosions) drawExplosion(ex);
    ctx.fillStyle = '#ffd83d';
    for (const b of world.bullets) {
      ctx.fillRect(b.x - CONFIG.laser.bulletW / 2, b.y - CONFIG.laser.bulletH / 2, CONFIG.laser.bulletW, CONFIG.laser.bulletH);
    }
    const p = world.paddle;
    const px = p.px + (p.x - p.px) * alpha;
    if (world.bomb) {
      // Bomba cargada: pala de fuego, con las llamas cambiando unas 12 veces por segundo.
      const frames = sprites.firePaddles[world.mode] ?? sprites.firePaddles.normal;
      const sprite = frames[Math.floor(world.time * 12) % frames.length];
      ctx.drawImage(sprite, px - p.w / 2, p.y - FLAME, p.w, p.h + FLAME);
    } else {
      const sprite = sprites.paddles[world.mode] ?? sprites.paddles.normal;
      ctx.drawImage(sprite, px - p.w / 2, p.y, p.w, p.h);
    }
    ctx.fillStyle = PALETTE.ball;
    for (const b of world.balls) {
      const bx = b.px + (b.x - b.px) * alpha;
      const by = b.py + (b.y - b.py) * alpha;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    drawHud(world);
    if (world.boss) drawBossBar(world.boss);
  }

  function overlay(lines) {
    ctx.fillStyle = 'rgba(11,15,31,0.72)';
    ctx.fillRect(0, 0, V.width, V.height);
    const start = V.height / 2 - (lines.length * 14) / 2;
    lines.forEach((line, i) => {
      text(line.text, V.width / 2, start + i * 14, { align: 'center', size: line.size ?? 8, color: line.color });
    });
  }

  return { mapper, beginFrame, drawWorld, text, overlay, resize };
}
