// Screenshot scenes: an autopilot flies the real simulation so every frame is genuine play.
// The play frame is the densest mid-wave moment the autopilot reaches (several creature kinds,
// gems, bullets and a live combo on screen together); the action frame is a boss wave with the
// Leviathan's health bar up. Both are real moments from one seeded run, never staged by hand.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_WIN } from './render.js';

// Autopilot: keep distance from the nearest creature, aim at it, fire, dash when crowded.
function autopilot(state) {
  const p = state.player;
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
    if (d < nearestDist) { nearestDist = d; nearest = enemy; }
  }
  let moveX = 0;
  let moveY = 0;
  if (nearest) {
    const dx = p.x - nearest.x;
    const dy = p.y - nearest.y;
    const d = Math.hypot(dx, dy) || 1;
    const want = nearestDist < 260 ? 1 : -0.25;
    moveX = (dx / d) * want;
    moveY = (dy / d) * want;
  }
  // Collect gems when no creature is close, so the harvest shows in the frame.
  if (nearestDist > 220 && state.gemsList.length) {
    let gem = state.gemsList[0];
    let gemDist = Infinity;
    for (const g of state.gemsList) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < gemDist) { gemDist = d; gem = g; }
    }
    moveX = (gem.x - p.x) / (gemDist || 1);
    moveY = (gem.y - p.y) / (gemDist || 1);
  }
  // Drift toward the arena centre so the ship stays framed.
  moveX += (FIELD.width / 2 - p.x) / 900;
  moveY += (FIELD.height / 2 - p.y) / 900;
  return {
    moveX, moveY,
    aimX: nearest ? nearest.x : p.x + 100,
    aimY: nearest ? nearest.y : p.y - 100,
    fire: Boolean(nearest),
    dash: nearestDist < 110,
  };
}
// Draft like a player building for the next wave: firepower first, then survival.
const DRAFT_PRIORITY = ['twin', 'damage', 'rate', 'pierce', 'hull', 'dash', 'magnet', 'speed'];
function chooseBestUpgrade(world) {
  const draft = world.state.draft;
  if (!draft) return;
  let best = 0;
  let bestRank = Infinity;
  draft.forEach((up, i) => {
    const rank = DRAFT_PRIORITY.indexOf(up.id);
    if (rank >= 0 && rank < bestRank) { bestRank = rank; best = i; }
  });
  world.chooseUpgrade(best);
}
function playSeconds(world, seconds) {
  let events = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.draft) chooseBestUpgrade(world);
    events = world.step(STEP, autopilot(world.state));
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  return events;
}
function kindCount(state) {
  const kinds = new Set();
  for (const enemy of state.enemies) kinds.add(enemy.kind);
  return kinds.size;
}
// How much of the game one frame proves at a glance: bodies, variety, harvest, fire and combo.
function densityScore(state) {
  return state.enemies.length * 12
    + kindCount(state) * 18
    + state.gemsList.length * 4
    + state.bullets.length * 3
    + state.enemyBullets.length * 3
    + state.floaters.length * 6
    + Math.min(state.combo, 25) * 1.5
    + state.particles.length * 0.3
    - (state.player.hp < 30 ? 20 : 0);
}
// Keep the best genuine moment of the run so the frame can return to it for the render.
function snapshot(state) {
  return typeof structuredClone === 'function' ? structuredClone(state) : null;
}
function restore(state, snap) {
  if (!snap) return;
  for (const key of Object.keys(snap)) state[key] = snap[key];
}
/** Stage cover (densest action), draft (upgrade choice), action (boss wave) or end (ship lost). */
export function stageShot(name, world) {
  world.reset();
  if (name === 'draft') {
    // Fly until a later draft opens, so the frame proves the build decision mid-run.
    for (let i = 0; i < 240 / STEP; i += 1) {
      if (world.state.draft && world.state.wave >= 3) break;
      if (world.state.draft) chooseBestUpgrade(world);
      const events = world.step(STEP, autopilot(world.state));
      if (events & (EVENT_OVER | EVENT_WIN)) break;
    }
    return { screen: SCREEN_DRAFT, best: world.state.score };
  }
  if (name === 'cover' || name === 'play') {
    // The cover is the fullest genuine action frame: every creature kind, gems, fire and combo.
    let best = null;
    let bestScore = -1;
    let excellent = false;
    for (let i = 0; i < 220 / STEP; i += 1) {
      if (world.state.draft) chooseBestUpgrade(world);
      const events = world.step(STEP, autopilot(world.state));
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      const s = world.state;
      if (s.wave < 5 || s.enemies.length < 8) continue;
      const score = densityScore(s);
      if (score > bestScore) { bestScore = score; best = snapshot(s); }
      if (s.enemies.length >= 12 && kindCount(s) >= 5 && s.gemsList.length >= 6
        && s.bullets.length >= 5 && s.combo >= 15 && s.floaters.length >= 2 && s.player.hp >= 40) {
        excellent = true;
        break;
      }
    }
    if (!excellent) restore(world.state, best);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play') {
    // Fly until a later wave fills the screen: four creature kinds, gems, bullets and combo together.
    let best = null;
    let bestScore = -1;
    let excellent = false;
    for (let i = 0; i < 200 / STEP; i += 1) {
      if (world.state.draft) chooseBestUpgrade(world);
      const events = world.step(STEP, autopilot(world.state));
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      const s = world.state;
      if (s.wave < 3 || s.enemies.length < 6) continue;
      const score = densityScore(s);
      if (score > bestScore) { bestScore = score; best = snapshot(s); }
      if (s.enemies.length >= 10 && kindCount(s) >= 4 && s.gemsList.length >= 5
        && s.bullets.length >= 4 && s.combo >= 10 && s.floaters.length >= 2 && s.player.hp >= 40) {
        excellent = true;
        break;
      }
    }
    if (!excellent) restore(world.state, best);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'action') {
    // Fly to the first boss wave and keep its fullest moment: Leviathan, escorts, radial fire, combo.
    let best = null;
    let bestScore = -1;
    let excellent = false;
    for (let i = 0; i < 240 / STEP; i += 1) {
      if (world.state.draft) chooseBestUpgrade(world);
      const events = world.step(STEP, autopilot(world.state));
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      const s = world.state;
      const boss = s.enemies.find((e) => e.kind === 'boss');
      if (!boss) {
        if (best && s.wave >= 5) break; // first boss wave is over; keep its best moment
        continue;
      }
      const frac = boss.hp / boss.maxHp;
      // A boss frame must show the fight in progress: the radial burst spread out, not still
      // hidden in the boss's core, and the hull bar already bitten.
      const spread = s.enemyBullets.filter((b) => Math.hypot(b.x - boss.x, b.y - boss.y) > 80).length;
      const score = s.enemies.length * 12 + kindCount(s) * 15 + s.enemyBullets.length * 4 + spread * 8
        + s.gemsList.length * 3 + s.bullets.length * 2 + s.floaters.length * 5
        + Math.min(s.combo, 20) + (1 - frac) * 40 + (frac >= 0.3 && frac <= 0.9 ? 30 : 0);
      if (score > bestScore) { bestScore = score; best = snapshot(s); }
      if (s.enemies.length >= 5 && kindCount(s) >= 3 && spread >= 4
        && s.gemsList.length >= 3 && s.combo >= 5 && s.floaters.length >= 1
        && frac >= 0.3 && frac <= 0.9) {
        excellent = true;
        break;
      }
    }
    if (!excellent) restore(world.state, best);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: earn a real score first, then fly into the swarm without firing until the ship is lost.
  playSeconds(world, 18);
  for (let i = 0; i < 300 / STEP; i += 1) {
    if (world.state.draft) chooseBestUpgrade(world);
    const p = world.state.player;
    const target = world.state.enemies[0];
    const events = world.step(STEP, {
      moveX: target ? Math.sign(target.x - p.x) : 0,
      moveY: target ? Math.sign(target.y - p.y) : 0,
      aimX: p.x + 100, aimY: p.y, fire: false, dash: false,
    });
    if (events & EVENT_OVER) break;
  }
  return { screen: world.state.won ? SCREEN_WIN : SCREEN_OVER, best: world.state.score };
}
