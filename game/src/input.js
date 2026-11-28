// Baste & Bolt — input.js
// Keyboard + mouse. Tracks held keys and edge-triggered presses
// (jump / roll / pepper fire exactly once per keydown).

export function createInput() {
  const keys = new Set();
  const pressed = new Set(); // edge: consumed once per frame by the game
  let click = null;          // {x, y} in canvas coords, consumed by the game
  let anyKey = false;

  const map = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'glide', ShiftRight: 'glide',
    KeyF: 'pepper', KeyX: 'pepper',
    KeyP: 'pause', KeyM: 'mute',
  };

  function onKeyDown(ev) {
    const a = map[ev.code];
    if (!a) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code)) ev.preventDefault();
    if (!ev.repeat) pressed.add(a);
    keys.add(a);
    anyKey = true;
  }
  function onKeyUp(ev) {
    const a = map[ev.code];
    if (a) keys.delete(a);
  }
  function onMouseDown(ev) {
    const r = ev.target.getBoundingClientRect();
    const sx = ev.target.width / r.width, sy = ev.target.height / r.height;
    click = { x: (ev.clientX - r.left) * sx, y: (ev.clientY - r.top) * sy };
    anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    attach(canvas) { canvas.addEventListener('mousedown', onMouseDown); },
    held(a) { return keys.has(a); },
    // True once per physical keydown; call at most once per action per frame.
    wasPressed(a) {
      if (pressed.has(a)) { pressed.delete(a); return true; }
      return false;
    },
    takeClick() { const c = click; click = null; return c; },
    consumeAnyKey() { const v = anyKey; anyKey = false; return v; },
    // For the self-test autopilot: inject a synthetic held/pressed set.
    inject(heldSet, pressedSet) {
      keys.clear(); for (const k of heldSet) keys.add(k);
      pressed.clear(); for (const k of pressedSet) pressed.add(k);
    },
  };
}
