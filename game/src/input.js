// Keyboard and mouse input: WASD/arrows walk the gardener, 1–4 pick a
// tool, Space uses it, Q/E cycle seeds, R refills at the well, P pauses,
// M mutes, Enter starts. Clicks hit beds, tools, shop rows and the well.
import { COLS, TOOLS } from './garden.js';
import { CROP_IDS } from './crops.js';
import { W, H, bedRect, toolRect, seedRect, upgradeRect, WELL, START_BTN, AGAIN_BTN } from './render.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, hooks) {
  const keys = new Set();
  let mouse = { x: 0, y: 0 };

  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H,
    };
  }

  function bedAt(x, y) {
    for (let i = 0; i < 24; i += 1) if (inside(x, y, bedRect(i))) return i;
    return -1;
  }

  canvas.addEventListener('pointermove', (ev) => {
    mouse = toGame(ev);
    const bed = bedAt(mouse.x, mouse.y);
    if (bed >= 0) hooks.setCursor(bed);
  });

  canvas.addEventListener('pointerdown', (ev) => {
    hooks.unlockAudio();
    const p = toGame(ev);
    mouse = p;
    const screen = hooks.screen();
    if (screen === 'title') { if (inside(p.x, p.y, START_BTN)) hooks.start(); return; }
    if (screen === 'over') { if (inside(p.x, p.y, AGAIN_BTN)) hooks.start(); return; }
    if (screen === 'paused') { hooks.togglePause(); return; }
    if (inside(p.x, p.y, WELL)) { hooks.refill(); return; }
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(p.x, p.y, toolRect(i))) { hooks.setTool(TOOLS[i]); return; }
    }
    for (let i = 0; i < CROP_IDS.length; i += 1) {
      if (inside(p.x, p.y, seedRect(i))) { hooks.pickSeed(CROP_IDS[i], p.x > seedRect(i).x + 180); return; }
    }
    const upgradeIds = ['bigcan', 'sprinkler', 'scarecrow'];
    for (let i = 0; i < upgradeIds.length; i += 1) {
      if (inside(p.x, p.y, upgradeRect(i))) { hooks.buyUpgrade(upgradeIds[i]); return; }
    }
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) { hooks.setCursor(bed); hooks.act(bed); }
  });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    keys.add(k);
    hooks.unlockAudio();
    const screen = hooks.screen();
    if (k === 'enter' && (screen === 'title' || screen === 'over')) { hooks.start(); return; }
    if (k === 'p' || k === 'escape') { hooks.togglePause(); return; }
    if (k === 'm') { hooks.toggleMute(); return; }
    if (screen !== 'play') return;
    if (k >= '1' && k <= '4') hooks.setTool(TOOLS[Number(k) - 1]);
    else if (k === 'q') hooks.cycleSeed(-1);
    else if (k === 'e') hooks.cycleSeed(1);
    else if (k === ' ') hooks.act(hooks.cursor());
    else if (k === 'r') hooks.refill();
    else if (k === 'b') hooks.buySeed();
  });

  window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

  /** Movement vector from held keys; also nudges the bed cursor with arrows. */
  function moveVector() {
    let dx = 0;
    let dy = 0;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    return { dx, dy };
  }

  return { moveVector, bedAt, mouse: () => mouse, COLS };
}
