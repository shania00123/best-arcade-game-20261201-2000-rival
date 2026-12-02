// Void Harvest world simulation: ship, enemies, bullets, gems, waves, bosses and the upgrade draft.
import { ENEMIES, FIELD, PLAYER, SCORE, TOTAL_WAVES, UPGRADES, WAVES } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SHOOT = 1;
export const EVENT_HIT = 2;
export const EVENT_KILL = 4;
export const EVENT_HURT = 8;
export const EVENT_GEM = 16;
export const EVENT_DASH = 32;
export const EVENT_WAVE = 64;
export const EVENT_DRAFT = 128;
export const EVENT_OVER = 256;
export const EVENT_WIN = 512;

export function createWorld(random) {
  const state = {
    score: 0, gems: 0, wave: 0, time: 0, shake: 0, over: false, won: false, lives: PLAYER.lives,
    combo: 0, bestCombo: 0, comboTimer: 0, kills: 0,
    player: { x: FIELD.width / 2, y: FIELD.height / 2 + 60, vx: 0, vy: 0, angle: -Math.PI / 2, hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, fireTimer: 0, dashTimer: 0, dashCooldown: 0, invuln: 0 },
    stats: { damage: PLAYER.bulletDamage, fireRate: PLAYER.fireRate, projectiles: 1, pierce: 0, speed: PLAYER.speed, dashCooldown: PLAYER.dashCooldown, magnet: 90 },
    enemies: [], bullets: [], enemyBullets: [], gemsList: [], particles: [], floaters: [],
    spawnQueue: [], spawnTimer: 0, draft: null, waveActive: false,
  };

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const sp = random.range(speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: random.range(0.25, 0.65), age: 0, colour, size: random.range(2, 5) });
    }
  }
  function floater(x, y, text, colour) { state.floaters.push({ x, y, text, colour, age: 0, life: 1.15 }); }
  function spawnEnemy(kind) {
    const def = ENEMIES[kind];
    const edge = random.int(0, 3);
    const x = edge === 0 ? FIELD.wall + 30 : edge === 1 ? FIELD.width - FIELD.wall - 30 : random.range(80, FIELD.width - 80);
    const y = edge === 2 ? FIELD.hudTop + 30 : edge === 3 ? FIELD.height - 40 : random.range(FIELD.hudTop + 40, FIELD.height - 60);
    const hpScale = 1 + state.wave * 0.09;
    state.enemies.push({
      kind, x, y, vx: 0, vy: 0, hp: def.hp * hpScale, maxHp: def.hp * hpScale,
      radius: def.radius, speed: def.speed * random.range(0.88, 1.12), damage: def.damage,
      colour: def.colour, shootTimer: random.range(1, 2.4), wobble: random.range(0, Math.PI * 2), flash: 0,
    });
  }
  function startWave(index) {
    state.wave = index;
    state.waveActive = true;
    state.draft = null;
    const plan = WAVES[index];
    state.spawnQueue = [];
    for (const kind of ['chaser', 'dart', 'spitter', 'splitter', 'tank']) {
      for (let i = 0; i < plan[kind]; i += 1) state.spawnQueue.push(kind);
    }
    // The boss arrives partway through its escort, so reinforcements keep pressure on the boss fight.
    for (let i = 0; i < plan.boss; i += 1) state.spawnQueue.splice(Math.floor(state.spawnQueue.length * 0.6), 0, 'boss');
    state.spawnTimer = 0;
    floater(FIELD.width / 2, 150, `WAVE ${index + 1}`, '#ffe45e');
  }
  function openDraft() {
    const pool = [...UPGRADES];
    const picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(random.int(0, pool.length - 1), 1)[0]);
    state.draft = picks;
  }
  function applyUpgrade(id) {
    const s = state.stats;
    if (id === 'damage') s.damage *= 1.35;
    if (id === 'rate') s.fireRate *= 1.3;
    if (id === 'twin') s.projectiles += 1;
    if (id === 'pierce') s.pierce += 1;
    if (id === 'speed') s.speed *= 1.18;
    if (id === 'hull') { state.player.maxHp += 25; state.player.hp = Math.min(state.player.maxHp, state.player.hp + 40); }
    if (id === 'dash') s.dashCooldown *= 0.65;
    if (id === 'magnet') s.magnet += 90;
  }
  function hurtPlayer(amount) {
    const p = state.player;
    if (p.invuln > 0 || p.dashTimer > 0) return EVENT_NONE;
    p.hp -= amount;
    p.invuln = 0.6;
    state.combo = 0;
    state.shake = 8;
    burst(p.x, p.y, '#ff5470', 12, 260);
    if (p.hp <= 0) {
      // A lost hull spends one life: respawn at centre with brief invulnerability, or end the run.
      state.lives -= 1;
      burst(p.x, p.y, '#ffffff', 36, 380);
      if (state.lives <= 0) { p.hp = 0; state.over = true; return EVENT_HURT | EVENT_OVER; }
      p.hp = p.maxHp;
      p.x = FIELD.width / 2;
      p.y = FIELD.height / 2 + 60;
      p.invuln = 2;
      floater(p.x, p.y - 40, `SHIP LOST — ${state.lives} ${state.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, '#ff5470');
    }
    return EVENT_HURT;
  }
  // A splitter bursts into two fast chasers, so killing it up close trades one threat for two.
  function spawnSplitterChildren(enemy) {
    for (let i = 0; i < 2; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const hp = ENEMIES.chaser.hp * (1 + state.wave * 0.09);
      state.enemies.push({
        kind: 'chaser', x: enemy.x + Math.cos(a) * 18, y: enemy.y + Math.sin(a) * 18,
        vx: 0, vy: 0, hp, maxHp: hp, radius: 14, speed: ENEMIES.chaser.speed * 1.25,
        damage: ENEMIES.chaser.damage, colour: ENEMIES.chaser.colour,
        shootTimer: 0, wobble: random.range(0, Math.PI * 2), flash: 0,
      });
    }
  }
  function killEnemy(enemy) {
    state.kills += 1;
    state.combo += 1;
    state.comboTimer = 3;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = ENEMIES[enemy.kind].score + (state.combo - 1) * 10;
    state.score += gained;
    burst(enemy.x, enemy.y, enemy.colour, enemy.kind === 'boss' ? 60 : 20, 320);
    if (enemy.kind === 'splitter') spawnSplitterChildren(enemy);
    // Show the combo multiplier on the score popup so chained kills visibly pay for the risk.
    floater(enemy.x, enemy.y - enemy.radius, state.combo >= 5 ? `+${gained} x${state.combo}` : `+${gained}`, '#ffe45e');
    const gemCount = enemy.kind === 'boss' ? 10 : enemy.kind === 'tank' ? 3 : 1;
    for (let i = 0; i < gemCount; i += 1) {
      state.gemsList.push({ x: enemy.x + random.range(-16, 16), y: enemy.y + random.range(-16, 16), vx: random.range(-60, 60), vy: random.range(-60, 60) });
    }
  }

  return {
    state,
    reset() {
      state.score = 0; state.gems = 0; state.time = 0; state.over = false; state.won = false; state.lives = PLAYER.lives;
      state.combo = 0; state.bestCombo = 0; state.kills = 0; state.shake = 0;
      state.player = { x: FIELD.width / 2, y: FIELD.height / 2 + 60, vx: 0, vy: 0, angle: -Math.PI / 2, hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, fireTimer: 0, dashTimer: 0, dashCooldown: 0, invuln: 0 };
      state.stats = { damage: PLAYER.bulletDamage, fireRate: PLAYER.fireRate, projectiles: 1, pierce: 0, speed: PLAYER.speed, dashCooldown: PLAYER.dashCooldown, magnet: 90 };
      state.enemies = []; state.bullets = []; state.enemyBullets = []; state.gemsList = [];
      state.particles = []; state.floaters = [];
      startWave(0);
    },
    chooseUpgrade(index) {
      if (!state.draft || !state.draft[index]) return EVENT_NONE;
      const picked = state.draft[index];
      applyUpgrade(picked.id);
      state.draft = null;
      floater(state.player.x, state.player.y - 34, picked.name.toUpperCase(), picked.colour);
      startWave(state.wave + 1);
      return EVENT_WAVE;
    },
    // input: { moveX, moveY, aimX, aimY, fire, dash }
    step(dt, input) {
      let events = EVENT_NONE;
      if (state.over || state.won || state.draft) return events;
      state.time += dt;
      state.shake = Math.max(0, state.shake - dt * 24);
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.combo = 0;
      const p = state.player;
      p.fireTimer = Math.max(0, p.fireTimer - dt);
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.invuln = Math.max(0, p.invuln - dt);
      p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
      let mx = input.moveX || 0;
      let my = input.moveY || 0;
      const len = Math.hypot(mx, my);
      if (len > 1) { mx /= len; my /= len; }
      if (input.dash && p.dashCooldown === 0 && len > 0.1) {
        p.dashTimer = PLAYER.dashTime;
        p.dashCooldown = state.stats.dashCooldown;
        burst(p.x, p.y, '#7ef0e0', 10, 200);
        events |= EVENT_DASH;
      }
      const speed = p.dashTimer > 0 ? PLAYER.dashSpeed : state.stats.speed;
      p.x += mx * speed * dt;
      p.y += my * speed * dt;
      p.x = Math.max(FIELD.wall + PLAYER.radius, Math.min(FIELD.width - FIELD.wall - PLAYER.radius, p.x));
      p.y = Math.max(FIELD.hudTop + PLAYER.radius, Math.min(FIELD.height - PLAYER.radius - 6, p.y));
      if (input.fire && p.fireTimer === 0) {
        p.fireTimer = 1 / state.stats.fireRate;
        const n = state.stats.projectiles;
        for (let i = 0; i < n; i += 1) {
          const spread = (i - (n - 1) / 2) * 0.09;
          const a = p.angle + spread;
          state.bullets.push({ x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * PLAYER.bulletSpeed, vy: Math.sin(a) * PLAYER.bulletSpeed, pierce: state.stats.pierce, hitSet: new Set() });
        }
        events |= EVENT_SHOOT;
      }
      // Spawning trickles in so waves build pressure instead of arriving as one pile, and the
      // trickle quickens every wave so later waves are visibly denser on screen, not just longer.
      state.spawnTimer -= dt;
      if (state.spawnQueue.length && state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = Math.max(0.18, 0.55 - state.wave * 0.045);
      }
      for (const enemy of state.enemies) {
        enemy.flash = Math.max(0, enemy.flash - dt);
        enemy.wobble += dt * 4;
        const dx = p.x - enemy.x;
        const dy = p.y - enemy.y;
        const dist = Math.hypot(dx, dy) || 1;
        let vx = (dx / dist) * enemy.speed;
        let vy = (dy / dist) * enemy.speed;
        if (enemy.kind === 'dart') { vx += Math.cos(enemy.wobble) * 90; vy += Math.sin(enemy.wobble) * 90; }
        if (enemy.kind === 'spitter' && dist < 300) { vx *= -0.4; vy *= -0.4; }
        enemy.x += vx * dt;
        enemy.y += vy * dt;
        const def = ENEMIES[enemy.kind];
        if (def.shootEvery) {
          enemy.shootTimer -= dt;
          if (enemy.shootTimer <= 0) {
            enemy.shootTimer = def.shootEvery * random.range(0.85, 1.15);
            const shots = enemy.kind === 'boss' ? 8 : 1;
            for (let i = 0; i < shots; i += 1) {
              const a = enemy.kind === 'boss' ? (i / shots) * Math.PI * 2 + enemy.wobble * 0.2 : Math.atan2(dy, dx);
              state.enemyBullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(a) * def.bulletSpeed, vy: Math.sin(a) * def.bulletSpeed });
            }
          }
        }
        if (dist < enemy.radius + PLAYER.radius) events |= hurtPlayer(enemy.damage);
      }
      for (const bullet of state.bullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        for (const enemy of state.enemies) {
          if (enemy.hp <= 0 || bullet.hitSet.has(enemy)) continue;
          const dx = enemy.x - bullet.x;
          const dy = enemy.y - bullet.y;
          if (dx * dx + dy * dy > (enemy.radius + 5) * (enemy.radius + 5)) continue;
          bullet.hitSet.add(enemy);
          enemy.hp -= state.stats.damage;
          enemy.flash = 0.1;
          events |= EVENT_HIT;
          if (enemy.hp <= 0) { killEnemy(enemy); events |= EVENT_KILL; }
          if (bullet.pierce > 0) bullet.pierce -= 1;
          else { bullet.dead = true; break; }
        }
      }
      state.bullets = state.bullets.filter((b) => !b.dead && b.x > 0 && b.x < FIELD.width && b.y > FIELD.hudTop && b.y < FIELD.height);
      state.enemies = state.enemies.filter((e) => e.hp > 0);
      for (const bullet of state.enemyBullets) {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        const dx = p.x - bullet.x;
        const dy = p.y - bullet.y;
        if (dx * dx + dy * dy < (PLAYER.radius + 5) * (PLAYER.radius + 5)) {
          bullet.dead = true;
          events |= hurtPlayer(10);
        }
      }
      state.enemyBullets = state.enemyBullets.filter((b) => !b.dead && b.x > 0 && b.x < FIELD.width && b.y > FIELD.hudTop && b.y < FIELD.height);
      for (const gem of state.gemsList) {
        const dx = p.x - gem.x;
        const dy = p.y - gem.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < state.stats.magnet) { gem.x += (dx / dist) * 420 * dt; gem.y += (dy / dist) * 420 * dt; }
        else { gem.x += gem.vx * dt; gem.y += gem.vy * dt; gem.vx *= 0.98; gem.vy *= 0.98; }
        if (dist < PLAYER.radius + 10) {
          gem.dead = true;
          state.gems += 1;
          state.score += SCORE.gem;
          events |= EVENT_GEM;
        }
      }
      state.gemsList = state.gemsList.filter((g) => !g.dead);
      for (const pt of state.particles) { pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
      state.particles = state.particles.filter((pt) => pt.age < pt.life);
      for (const f of state.floaters) { f.age += dt; f.y -= 32 * dt; }
      state.floaters = state.floaters.filter((f) => f.age < f.life);
      if (state.waveActive && !state.spawnQueue.length && !state.enemies.length && !state.over) {
        state.waveActive = false;
        state.score += SCORE.waveBonus;
        events |= EVENT_WAVE;
        if (state.wave + 1 >= TOTAL_WAVES) { state.won = true; events |= EVENT_WIN; }
        else { openDraft(); events |= EVENT_DRAFT; }
      }
      return events;
    },
  };
}
