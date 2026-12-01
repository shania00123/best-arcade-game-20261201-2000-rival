// Screenshot scenes: an autopilot flies the real simulation so every frame is genuine play.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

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
function playSeconds(world, seconds, stopAtDraft) {
  let events = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.draft) {
      if (stopAtDraft) break;
      world.chooseUpgrade(0);
    }
    events = world.step(STEP, autopilot(world.state));
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  return events;
}
/** Stage cover (title over live wave), play (mid-wave combat), action (draft or boss pressure) or end (ship lost). */
export function stageShot(name, world) {
  world.reset();
  if (name === 'cover') {
    playSeconds(world, 4, false);
    return { screen: SCREEN_TITLE, best: world.state.score };
  }
  if (name === 'play') {
    // Stop the moment the arena is visibly populated, so the frame shows combat, not a spawn gap.
    for (let i = 0; i < 60 / STEP; i += 1) {
      if (world.state.draft) world.chooseUpgrade(0);
      world.step(STEP, autopilot(world.state));
      if (world.state.enemies.length >= 7 && world.state.bullets.length >= 2 && world.state.score > 0) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'action') {
    // Play until the first draft opens so the frame shows the upgrade choice, a core depth beat.
    playSeconds(world, 90, true);
    if (world.state.draft) return { screen: SCREEN_DRAFT, best: world.state.score };
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: earn a real score first, then fly into the swarm without firing until the ship is lost.
  playSeconds(world, 18, false);
  for (let i = 0; i < 300 / STEP; i += 1) {
    if (world.state.draft) world.chooseUpgrade(0);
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
