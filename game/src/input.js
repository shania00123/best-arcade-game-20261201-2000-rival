// Keyboard and mouse input: WASD movement, mouse aim and fire, dash, draft picks and screen intents.
export function createInput(canvas, handlers) {
  const keys = new Set();
  const input = { moveX: 0, moveY: 0, aimX: 640, aimY: 200, fire: false, dash: false };
  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  }
  function refresh() {
    input.moveX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.moveY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.fire = input.fire || keys.has(' ');
    input.dash = keys.has('shift');
  }
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    keys.add(key);
    refresh();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
    if (key === 'enter') handlers.start();
    if (key === 'p') handlers.pause();
    if (key === 'r') handlers.restart();
    if (key === 'm') handlers.mute();
    if (key === '1' || key === '2' || key === '3') handlers.choose(Number(key) - 1);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    if (event.key === ' ') input.fire = false;
    refresh();
  });
  canvas.addEventListener('pointermove', (event) => { const pos = canvasPos(event); input.aimX = pos.x; input.aimY = pos.y; });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = canvasPos(event);
    input.aimX = pos.x; input.aimY = pos.y; input.fire = true;
    handlers.click(pos.x, pos.y);
    handlers.start();
  });
  canvas.addEventListener('pointerup', () => { input.fire = false; });
  canvas.addEventListener('pointerleave', () => { input.fire = false; });
  return input;
}
