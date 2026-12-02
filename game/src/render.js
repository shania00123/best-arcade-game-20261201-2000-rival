// Void Harvest renderer: arena grid, ship, creatures, boss, gems, HUD and draft/end panels.
import { FIELD, PLAYER, TOTAL_WAVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_DRAFT = 'draft';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function text(ctx, value, x, y, size, colour, align, bold) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}
function poly(ctx, points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}
// Layered void nebulae: broad translucent colour fields so the arena reads as deep space at a glance.
function drawNebula(ctx) {
  const clouds = [
    [300, 220, 150, 'rgba(88,52,180,0.13)'], [950, 180, 170, 'rgba(30,90,160,0.12)'],
    [640, 470, 190, 'rgba(150,40,130,0.09)'], [180, 560, 120, 'rgba(20,120,130,0.11)'],
    [1100, 540, 140, 'rgba(90,60,200,0.11)'],
  ];
  for (const [x, y, r, colour] of clouds) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.2, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawArena(ctx) {
  ctx.fillStyle = '#05060d';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#0a0d22';
  ctx.fillRect(FIELD.wall, FIELD.hudTop, FIELD.width - FIELD.wall * 2, FIELD.height - FIELD.hudTop - 8);
  drawNebula(ctx);
  ctx.strokeStyle = '#1b2450';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = FIELD.wall + 80; x < FIELD.width - FIELD.wall; x += 80) { ctx.moveTo(x, FIELD.hudTop); ctx.lineTo(x, FIELD.height - 8); }
  for (let y = FIELD.hudTop + 80; y < FIELD.height - 8; y += 80) { ctx.moveTo(FIELD.wall, y); ctx.lineTo(FIELD.width - FIELD.wall, y); }
  ctx.stroke();
  // Deterministic starfield so the arena reads as deep void, not an empty grid.
  ctx.fillStyle = '#2a3468';
  for (let i = 0; i < 110; i += 1) {
    let h = Math.imul(i + 1, 2654435761) >>> 0;
    h ^= h >> 13;
    h = Math.imul(h, 1274126177) >>> 0;
    h ^= h >> 16;
    const sx = FIELD.wall + 12 + (h % (FIELD.width - FIELD.wall * 2 - 24));
    const sy = FIELD.hudTop + 10 + ((h >>> 9) % (FIELD.height - FIELD.hudTop - 26));
    ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
  }
  ctx.strokeStyle = '#e879ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(FIELD.wall, FIELD.height - 6);
  ctx.lineTo(FIELD.wall, FIELD.hudTop);
  ctx.lineTo(FIELD.width - FIELD.wall, FIELD.hudTop);
  ctx.lineTo(FIELD.width - FIELD.wall, FIELD.height - 6);
  ctx.stroke();
}
function drawShip(ctx, state) {
  const p = state.player;
  if (p.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  const a = p.angle;
  const nose = [p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24];
  const left = [p.x + Math.cos(a + 2.5) * 17, p.y + Math.sin(a + 2.5) * 17];
  const right = [p.x + Math.cos(a - 2.5) * 17, p.y + Math.sin(a - 2.5) * 17];
  poly(ctx, [nose, left, right], '#4dc9ff');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame opposite the nose.
  poly(ctx, [[p.x - Math.cos(a) * 14, p.y - Math.sin(a) * 14],
    [p.x - Math.cos(a) * 30, p.y - Math.sin(a) * 30],
    [p.x - Math.cos(a + 0.4) * 12, p.y - Math.sin(a + 0.4) * 12]], '#ffb347');
  ctx.globalAlpha = 1;
}
function drawEnemy(ctx, enemy) {
  const colour = enemy.flash > 0 ? '#ffffff' : enemy.colour;
  const r = enemy.radius;
  // Soft halo under every creature so threats stay bold and readable against the dark arena.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (enemy.kind === 'chaser') {
    poly(ctx, [[enemy.x, enemy.y - r], [enemy.x + r, enemy.y + r], [enemy.x - r, enemy.y + r]], colour);
  } else if (enemy.kind === 'dart') {
    poly(ctx, [[enemy.x + r, enemy.y], [enemy.x - r, enemy.y - r * 0.6], [enemy.x - r * 0.4, enemy.y], [enemy.x - r, enemy.y + r * 0.6]], colour);
  } else if (enemy.kind === 'splitter') {
    // Splitter: a bright diamond shell around a twin core, telegraphing the two chasers inside.
    poly(ctx, [[enemy.x, enemy.y - r], [enemy.x + r, enemy.y], [enemy.x, enemy.y + r], [enemy.x - r, enemy.y]], colour);
    poly(ctx, [[enemy.x, enemy.y - r * 0.5], [enemy.x + r * 0.5, enemy.y], [enemy.x, enemy.y + r * 0.5], [enemy.x - r * 0.5, enemy.y]], '#05060d');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(enemy.x - r * 0.22, enemy.y, r * 0.16, 0, Math.PI * 2);
    ctx.arc(enemy.x + r * 0.22, enemy.y, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'spitter') {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05060d';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tank and boss: spiked hexagon with a core.
    const points = [];
    const spikes = enemy.kind === 'boss' ? 8 : 6;
    for (let i = 0; i < spikes * 2; i += 1) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + enemy.wobble * 0.15;
      const rr = i % 2 === 0 ? r : r * 0.72;
      points.push([enemy.x + Math.cos(a) * rr, enemy.y + Math.sin(a) * rr]);
    }
    poly(ctx, points, colour);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = '#1b2450';
    ctx.fillRect(enemy.x - r, enemy.y - r - 12, r * 2, 5);
    ctx.fillStyle = '#5ee88a';
    ctx.fillRect(enemy.x - r, enemy.y - r - 12, r * 2 * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }
}
export function drawHud(ctx, state, best) {
  ctx.fillStyle = '#04050c';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudTop);
  // Left corner: title over the wave number, so progress reads at a glance.
  text(ctx, 'VOID HARVEST', 34, 24, 17, '#e879ff', 'left', true);
  text(ctx, `WAVE ${state.wave + 1}/${TOTAL_WAVES}`, 34, 52, 25, '#ffe45e', 'left', true);
  // Lives counted in the corner as ship icons, the classic arcade credit read.
  text(ctx, 'LIVES', 250, 24, 15, '#9fb4d8', 'left', true);
  for (let i = 0; i < state.lives; i += 1) {
    const lx = 262 + i * 30;
    poly(ctx, [[lx, 34], [lx + 10, 50], [lx - 10, 50]], '#4dc9ff');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx, 45, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Top centre: the score, with the persistent best under it.
  text(ctx, `SCORE ${state.score}`, FIELD.width / 2, 38, 30, '#ffffff', 'center', true);
  text(ctx, `BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 58, 14, '#9fb4d8', 'center', false);
  // Harvest count beside the hull corner.
  poly(ctx, [[866, 22], [874, 30], [866, 38], [858, 30]], '#7ef0e0');
  text(ctx, `GEMS ${state.gems}`, 882, 38, 20, '#7ef0e0', 'left', true);
  // Right corner: hull bar, hull numbers and the dash meter.
  ctx.fillStyle = '#1b2450';
  ctx.fillRect(1010, 10, 230, 14);
  ctx.fillStyle = state.player.hp > 30 ? '#5ee88a' : '#ff5470';
  ctx.fillRect(1010, 10, 230 * Math.max(0, state.player.hp / state.player.maxHp), 14);
  text(ctx, `HP ${Math.ceil(state.player.hp)}/${state.player.maxHp}`, 1010, 44, 16, '#e8ecff', 'left', true);
  const dashReady = state.player.dashCooldown === 0;
  text(ctx, dashReady ? 'DASH READY' : 'DASH', 1240, 44, 14, dashReady ? '#7ef0e0' : '#9fb4d8', 'right', false);
  ctx.fillStyle = dashReady ? '#7ef0e0' : '#1b2450';
  ctx.fillRect(1130, 48, 110, 6);
  // Combo meter under the top bar: multiplier plus the three-second decay bar.
  if (state.combo >= 2) {
    text(ctx, `COMBO x${state.combo}`, FIELD.width / 2, 94, 26, '#ffb347', 'center', true);
    ctx.fillStyle = '#1b2450';
    ctx.fillRect(FIELD.width / 2 - 110, 102, 220, 8);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(FIELD.width / 2 - 110, 102, 220 * Math.max(0, Math.min(1, state.comboTimer / 3)), 8);
  }
  const boss = state.enemies.find((e) => e.kind === 'boss');
  if (boss) {
    text(ctx, 'VOID LEVIATHAN', FIELD.width / 2, FIELD.height - 48, 20, '#e879ff', 'center', true);
    ctx.fillStyle = '#1b2450';
    ctx.fillRect(290, FIELD.height - 40, 700, 16);
    ctx.fillStyle = '#e879ff';
    ctx.fillRect(290, FIELD.height - 40, 700 * Math.max(0, boss.hp / boss.maxHp), 16);
    ctx.strokeStyle = '#e8ecff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(290, FIELD.height - 40); ctx.lineTo(990, FIELD.height - 40); ctx.lineTo(990, FIELD.height - 24); ctx.lineTo(290, FIELD.height - 24); ctx.closePath();
    ctx.stroke();
  }
  text(ctx, `ENEMIES ${state.enemies.length + state.spawnQueue.length}`, FIELD.width - 40, FIELD.height - 18, 18, '#9fb4d8', 'right', false);
}
function panel(ctx, title, lines, colour) {
  ctx.fillStyle = 'rgba(4,5,14,0.84)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#0a0d22';
  ctx.fillRect(290, 170, 700, 380);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(290, 170); ctx.lineTo(990, 170); ctx.lineTo(990, 550); ctx.lineTo(290, 550); ctx.closePath();
  ctx.stroke();
  text(ctx, title, FIELD.width / 2, 262, 56, colour, 'center', true);
  lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 322 + i * 36, 23, '#e8ecff', 'center', false));
}
function drawDraft(ctx, state) {
  ctx.fillStyle = 'rgba(4,5,14,0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, `WAVE ${state.wave + 1} CLEARED — CHOOSE AN UPGRADE`, FIELD.width / 2, 190, 34, '#ffe45e', 'center', true);
  text(ctx, 'Press 1, 2 or 3, or click a card', FIELD.width / 2, 232, 21, '#9fb4d8', 'center', false);
  // The run's build so far, so the draft reads as a real decision, not a menu.
  const s = state.stats;
  text(ctx, `BUILD  damage ${Math.round(s.damage)}  ·  fire rate ${s.fireRate.toFixed(1)}/s  ·  projectiles ${s.projectiles}  ·  pierce ${s.pierce}  ·  lives ${state.lives}`, FIELD.width / 2, 560, 21, '#7ef0e0', 'center', true);
  state.draft.forEach((up, i) => {
    const x = 190 + i * 310;
    ctx.fillStyle = '#0a0d22';
    ctx.fillRect(x, 280, 280, 220);
    ctx.strokeStyle = up.colour;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 280); ctx.lineTo(x + 280, 280); ctx.lineTo(x + 280, 500); ctx.lineTo(x, 500); ctx.closePath();
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 140, 340, 44, up.colour, 'center', true);
    text(ctx, up.name, x + 140, 396, 26, '#ffffff', 'center', true);
    text(ctx, up.text, x + 140, 438, 20, '#c9d4f2', 'center', false);
  });
}
export function drawGame(ctx, state, screen, best) {
  ctx.save();
  if (state.shake > 0) ctx.translate((state.shake % 3) - 1.5, (state.shake % 2) - 1);
  drawArena(ctx);
  for (const gem of state.gemsList) {
    poly(ctx, [[gem.x, gem.y - 10], [gem.x + 8, gem.y], [gem.x, gem.y + 10], [gem.x - 8, gem.y]], '#7ef0e0');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gem.x, gem.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const enemy of state.enemies) drawEnemy(ctx, enemy);
  ctx.fillStyle = '#ffe45e';
  for (const b of state.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#b06bff';
  for (const b of state.enemyBullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); }
  drawShip(ctx, state);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.colour;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    // Keep score popups inside the arena so a kill at the wall never clips its number.
    const fx = Math.max(95, Math.min(FIELD.width - 95, f.x));
    text(ctx, f.text, fx, f.y, 22, f.colour, 'center', true);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, state, best);
  if (screen === SCREEN_TITLE) {
    panel(ctx, 'VOID HARVEST', [
      'Survive 10 waves and harvest the void.',
      'Move: WASD or arrow keys    Aim: mouse',
      'Fire: hold mouse or Space    Dash: Shift',
      'Pause: P    Restart: R    Mute: M',
      'Clear a wave, then draft 1 of 3 upgrades.',
      'Bosses guard waves 5 and 10.',
      'Press Enter or click to play',
    ], '#e879ff');
  } else if (screen === SCREEN_PAUSE) {
    panel(ctx, 'PAUSED', [`Score ${state.score}   Wave ${state.wave + 1}`, 'Press P to resume'], '#ffe45e');
  } else if (screen === SCREEN_DRAFT && state.draft) {
    drawDraft(ctx, state);
  } else if (screen === SCREEN_OVER) {
    panel(ctx, 'SHIP LOST', [
      `Final score ${state.score}   Gems ${state.gems}`,
      `Kills ${state.kills}   Best combo x${state.bestCombo}`,
      `Fell on wave ${state.wave + 1}`,
      'Press Enter or click to play again',
    ], '#ff5470');
  } else if (screen === SCREEN_WIN) {
    panel(ctx, 'VOID HARVESTED', [
      `You cleared all ${TOTAL_WAVES} waves. Final score ${state.score}`,
      `Gems ${state.gems}   Kills ${state.kills}   Best combo x${state.bestCombo}`,
      'Press Enter or click to play again',
    ], '#5ee88a');
  }
}
