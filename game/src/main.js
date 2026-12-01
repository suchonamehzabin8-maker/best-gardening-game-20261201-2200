// Boot and the one loop: Bloomstead moves between title, play, paused
// and season-over screens. The gardener walks the paths between beds;
// tools act on the highlighted bed. ?shot=play|harvest|title|end stages
// a screenshot scene and sets window.__shotReady when painted.
import { createGarden, applyTool, refillCan, buySeed, buyUpgrade, tickGarden, TOOLS } from './garden.js';
import { CROP_IDS } from './crops.js';
import { createRenderer, bedRect, WELL } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seedState = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
function random() {
  seedState = (seedState * 1664525 + 1013904223) >>> 0;
  return seedState / 4294967296;
}

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

let garden = createGarden(random);
let screen = 'title';
let cursor = 0;
let player = { x: 540, y: 330, moving: false, watering: 0 };
let time = 0;

function announce(text) { status.textContent = text; }

function startGame() {
  garden = createGarden(random);
  screen = 'play';
  cursor = 0;
  player = { x: 540, y: 330, moving: false, watering: 0 };
  announce('Playing. Spring day 1. Plant seeds and water them.');
}

function cursorBedCenter() {
  const r = bedRect(cursor);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function walkToward(target, dt, speed) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) { player.moving = false; return true; }
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.moving = true;
  return dist < 30;
}

function actOnBed(index) {
  if (screen !== 'play') return;
  cursor = index;
  const center = cursorBedCenter();
  walkToward({ x: center.x, y: center.y + 52 }, 0.25, 900);
  const event = applyTool(garden, index);
  if (event === 'water') player.watering = 0.7;
  audio.play(event);
  announce(garden.message);
}

function nearWell() {
  const cx = WELL.x + WELL.w / 2;
  const cy = WELL.y + WELL.h / 2;
  return Math.hypot(player.x - cx, player.y - cy) < 190;
}

const input = createInput(canvas, {
  screen: () => screen,
  cursor: () => cursor,
  setCursor: (i) => { cursor = i; },
  unlockAudio: () => audio.unlock(),
  start: startGame,
  togglePause: () => {
    if (screen === 'play') screen = 'paused';
    else if (screen === 'paused') screen = 'play';
  },
  toggleMute: () => { announce(audio.toggleMute() ? 'Sound muted.' : 'Sound on.'); },
  setTool: (tool) => { garden.tool = tool; },
  act: actOnBed,
  refill: () => {
    if (screen !== 'play') return;
    player.x = WELL.x + WELL.w / 2 - 30;
    player.y = WELL.y + WELL.h - 6;
    audio.play(refillCan(garden));
    announce(garden.message);
  },
  pickSeed: (id, buy) => {
    garden.seedPick = id;
    garden.tool = 'plant';
    if (buy) audio.play(buySeed(garden, id));
  },
  cycleSeed: (dir) => {
    const i = CROP_IDS.indexOf(garden.seedPick);
    garden.seedPick = CROP_IDS[(i + dir + CROP_IDS.length) % CROP_IDS.length];
    garden.tool = 'plant';
  },
  buySeed: () => audio.play(buySeed(garden, garden.seedPick)),
  buyUpgrade: (id) => { audio.play(buyUpgrade(garden, id)); announce(garden.message); },
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  player.watering = Math.max(0, player.watering - dt);
  if (screen === 'play') {
    const vec = input.moveVector();
    if (vec.dx !== 0 || vec.dy !== 0) {
      const len = Math.hypot(vec.dx, vec.dy);
      player.x = Math.min(950, Math.max(30, player.x + (vec.dx / len) * 240 * dt));
      player.y = Math.min(640, Math.max(130, player.y + (vec.dy / len) * 240 * dt));
      player.moving = true;
      const bed = input.bedAt(player.x, player.y - 10);
      if (bed >= 0) cursor = bed;
    } else {
      player.moving = false;
    }
    const event = tickGarden(garden, dt);
    if (event === 'dawn') { audio.play('dawn'); announce(garden.message); }
    if (event === 'over') { screen = 'over'; audio.play('over'); announce('Season over.'); }
    audio.tick(dt, true);
  }
  renderer.draw(garden, player, screen, cursor, time, audio.isMuted());
}

if (shot) {
  const staged = stageShot(shot, random);
  garden = staged.garden;
  screen = staged.screen;
  player = staged.player;
  cursor = staged.cursor;
  time = 3.2;
  let painted = 0;
  function paint() {
    renderer.draw(garden, player, screen, cursor, time, false);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}

void TOOLS;
void nearWell;
