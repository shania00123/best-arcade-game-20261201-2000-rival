// Void Harvest entry: fixed-step game loop, screen flow, sound hooks and screenshot staging.
import { STEP } from './config.js';
import { createRandom, seedFromQuery } from './random.js';
import { createWorld, EVENT_DASH, EVENT_DRAFT, EVENT_GEM, EVENT_HIT, EVENT_HURT, EVENT_KILL, EVENT_OVER, EVENT_SHOOT, EVENT_WAVE, EVENT_WIN } from './world.js';
import { drawGame, SCREEN_DRAFT, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const random = createRandom(seedFromQuery(window.location.search));
const world = createWorld(random);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(window.localStorage.getItem('void-harvest-best')) || 0; } catch { best = 0; }

function saveBest() {
  best = Math.max(best, world.state.score);
  try { window.localStorage.setItem('void-harvest-best', String(best)); } catch { /* storage unavailable */ }
}
function startGame() {
  audio.unlock();
  if (screen === SCREEN_PLAY || screen === SCREEN_DRAFT) return;
  if (screen === SCREEN_PAUSE) { screen = SCREEN_PLAY; return; }
  world.reset();
  screen = SCREEN_PLAY;
  status.textContent = 'Void Harvest started. Wave 1.';
}
const input = createInput(canvas, {
  start: startGame,
  pause() {
    if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSE; status.textContent = 'Paused.'; }
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  },
  restart() { world.reset(); screen = SCREEN_PLAY; },
  mute() { status.textContent = audio.toggleMute() ? 'Sound off.' : 'Sound on.'; },
  choose(index) {
    if (screen !== SCREEN_DRAFT) return;
    world.chooseUpgrade(index);
    screen = SCREEN_PLAY;
    audio.power();
    status.textContent = `Wave ${world.state.wave + 1} started.`;
  },
  click(x, y) {
    if (screen !== SCREEN_DRAFT || !world.state.draft) return;
    for (let i = 0; i < world.state.draft.length; i += 1) {
      const cardX = 190 + i * 310;
      if (x >= cardX && x <= cardX + 280 && y >= 280 && y <= 500) {
        world.chooseUpgrade(i);
        screen = SCREEN_PLAY;
        audio.power();
        return;
      }
    }
  },
});

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = Math.max(best, staged.best);
  drawGame(ctx, world.state, screen, best);
} else {
  world.reset();
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (screen === SCREEN_PLAY) {
        const events = world.step(STEP, input);
        if (events & EVENT_SHOOT) audio.laser();
        if (events & EVENT_HIT) audio.wall();
        if (events & EVENT_KILL) audio.brick(world.state.combo);
        if (events & EVENT_GEM) audio.power();
        if (events & EVENT_DASH) audio.paddle();
        if (events & EVENT_HURT) { audio.crack(); status.textContent = `Hull ${Math.ceil(world.state.player.hp)}.`; }
        if (events & EVENT_WAVE) status.textContent = `Wave cleared. Score ${world.state.score}.`;
        if (events & EVENT_DRAFT) { screen = SCREEN_DRAFT; audio.clear(); status.textContent = 'Choose an upgrade with 1, 2 or 3.'; }
        if (events & EVENT_OVER) { audio.over(); screen = SCREEN_OVER; saveBest(); status.textContent = `Ship lost. Score ${world.state.score}.`; }
        if (events & EVENT_WIN) { audio.clear(); screen = SCREEN_WIN; saveBest(); status.textContent = `Void harvested. Score ${world.state.score}.`; }
      }
    }
    drawGame(ctx, world.state, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
