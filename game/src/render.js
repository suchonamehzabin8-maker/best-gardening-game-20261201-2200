// Canvas renderer: sky, fence, 24 beds with staged crops, the gardener
// holding a watering can, the well, and the full HUD (coins, season
// calendar, tools, seed + harvest inventory, shop, can meter).
import { CROPS, CROP_IDS } from './crops.js';
import {
  COLS, ROWS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, COIN_GOAL,
  TOOLS, TOOL_LABELS, UPGRADES, seasonOf, dayOfSeason, stageOf, isRipe, gradeOf,
} from './garden.js';

export const W = 1280;
export const H = 720;
export const BED_X = 24;
export const BED_Y = 118;
export const BED_W = 148;
export const BED_H = 116;
export const BED_GAP = 10;
export const PANEL_X = 984;
export const WELL = { x: 884, y: 548, w: 84, h: 92 };

export function bedRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: BED_X + col * (BED_W + BED_GAP),
    y: BED_Y + row * (BED_H + BED_GAP),
    w: BED_W, h: BED_H,
  };
}

export function toolRect(i) {
  return { x: PANEL_X + 12 + (i % 2) * 132, y: 128 + Math.floor(i / 2) * 58, w: 124, h: 50 };
}

export function seedRect(i) {
  return { x: PANEL_X + 12, y: 292 + i * 34, w: 248, h: 28 };
}

export function upgradeRect(i) {
  return { x: PANEL_X + 12, y: 492 + i * 46, w: 248, h: 40 };
}

export const START_BTN = { x: 490, y: 472, w: 300, h: 58 };
export const AGAIN_BTN = { x: 490, y: 548, w: 300, h: 56 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerp(a, b, t) { return a + (b - a) * t; }

function mixColor(c1, c2, t) {
  return 'rgb(' + Math.round(lerp(c1[0], c2[0], t)) + ',' + Math.round(lerp(c1[1], c2[1], t)) + ',' + Math.round(lerp(c1[2], c2[2], t)) + ')';
}

function skyColors(frac) {
  if (frac < 0.12) return { top: mixColor([58, 64, 110], [120, 180, 235], frac / 0.12), bot: mixColor([240, 180, 120], [190, 225, 250], frac / 0.12), dark: 0.35 * (1 - frac / 0.12) };
  if (frac < 0.7) return { top: 'rgb(120,180,235)', bot: 'rgb(190,225,250)', dark: 0 };
  if (frac < 0.85) { const t = (frac - 0.7) / 0.15; return { top: mixColor([120, 180, 235], [70, 70, 130], t), bot: mixColor([190, 225, 250], [245, 170, 110], t), dark: 0.25 * t }; }
  const t = (frac - 0.85) / 0.15;
  return { top: mixColor([70, 70, 130], [26, 30, 58], t), bot: mixColor([245, 170, 110], [40, 48, 80], t), dark: 0.25 + 0.3 * t };
}

function drawSky(ctx, frac, time) {
  const sky = skyColors(frac);
  const grad = ctx.createLinearGradient(0, 64, 0, 130);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 64, W, 70);
  const sunX = lerp(120, 900, Math.min(1, frac / 0.85));
  const sunY = 104 - Math.sin(Math.min(1, frac / 0.85) * Math.PI) * 26;
  if (frac < 0.85) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sunX, sunY, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath(); ctx.arc(860, 88, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(866, 84, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 86, 1], [520, 78, 0.8], [760, 92, 1.1]]) {
    const drift = ((time * 4 + cx) % 1100) - 60;
    ctx.beginPath();
    ctx.ellipse(drift, cy, 34 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 24 * s, cy + 3, 24 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // fence
  ctx.fillStyle = '#a4713e';
  ctx.fillRect(16, 108, 952, 7);
  for (let x = 30; x < 960; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, 122); ctx.lineTo(x, 96); ctx.lineTo(x + 7, 90); ctx.lineTo(x + 14, 96); ctx.lineTo(x + 14, 122);
    ctx.closePath(); ctx.fill();
  }
  return sky.dark;
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, bed, r, time) {
  const crop = CROPS[bed.crop];
  const stage = stageOf(bed);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 16;
  const sway = Math.sin(time * 1.6 + r.x * 0.05) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-26, 0, 26]) { ctx.beginPath(); ctx.ellipse(cx + dx, base - 4, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('seeded', cx, r.y + 16);
    return;
  }
  const hgt = [0, 22, 40, 56, 62][stage];
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - hgt * 0.6, cx + sway * 1.4, base - hgt);
  ctx.stroke();
  const topX = cx + sway * 1.4;
  const topY = base - hgt;
  drawLeaf(ctx, cx, base - hgt * 0.45, 30, -0.5, crop.leaf);
  drawLeaf(ctx, cx, base - hgt * 0.45, 30, Math.PI + 0.5, crop.leaf);
  if (stage >= 2) {
    drawLeaf(ctx, cx, base - hgt * 0.7, 36, -0.9, crop.leaf);
    drawLeaf(ctx, cx, base - hgt * 0.7, 36, Math.PI + 0.9, crop.leaf);
    drawLeaf(ctx, topX, topY, 26, -1.4, crop.leaf);
    drawLeaf(ctx, topX, topY, 26, Math.PI + 1.4, crop.leaf);
  }
  if (bed.crop === 'carrot' && stage >= 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.4;
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(cx, base - 6);
      ctx.quadraticCurveTo(cx + Math.sin(a) * 22, base - 26, cx + Math.sin(a) * 34, base - 40);
      ctx.stroke();
    }
  }
  if (stage === 3) {
    ctx.fillStyle = crop.flower;
    for (const [dx, dy] of [[-14, -4], [12, -8], [0, -16]]) {
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(topX + dx + Math.cos(a) * 6, topY + dy + Math.sin(a) * 6, 4.4, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2a541';
      ctx.beginPath(); ctx.arc(topX + dx, topY + dy, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.flower;
    }
  }
  if (stage === 4) {
    if (bed.crop === 'tomato') {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy, rad] of [[-16, -2, 10], [14, -6, 11], [0, -20, 12], [-4, 8, 9]]) {
        ctx.beginPath(); ctx.arc(topX + dx, topY + dy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(topX + dx - 3, topY + dy - 3, rad * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    } else if (bed.crop === 'carrot') {
      ctx.fillStyle = crop.fruit;
      for (const dx of [-24, 0, 24]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx - 9, base - 2);
        ctx.lineTo(cx + dx + 9, base - 2);
        ctx.lineTo(cx + dx, base + 10);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(160,80,20,0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx + dx - 6, base + 2); ctx.lineTo(cx + dx + 6, base + 2); ctx.stroke();
      }
    } else if (bed.crop === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(cx, base - 14, 30, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(170,80,20,0.65)';
      ctx.lineWidth = 2.4;
      for (const dx of [-18, -9, 0, 9, 18]) {
        ctx.beginPath(); ctx.ellipse(cx + dx * 0.4, base - 14, Math.abs(dx) * 0.55 + 6, 21, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#4a7c2f';
      ctx.fillRect(cx - 3, base - 42, 7, 10);
    } else {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-16, -4], [14, -8], [0, -20], [-6, 6], [10, 4]]) {
        ctx.beginPath(); ctx.arc(topX + dx, topY + dy, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(topX + dx - 2, topY + dy - 2, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIPE', cx, r.y + 15);
    if (bed.sparkle > 0) {
      ctx.fillStyle = '#fff6a5';
      for (let i = 0; i < 4; i += 1) {
        const sx = cx + Math.sin(time * 3 + i * 1.7) * 34;
        const sy = topY + Math.cos(time * 2.4 + i * 2.1) * 16;
        ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawBed(ctx, bed, index, cursor, time) {
  const r = bedRect(index);
  const wet = bed.moisture;
  ctx.fillStyle = mixColor([156, 106, 62], [104, 66, 38], wet);
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#6d4525';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80,50,25,0.4)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (bed.crop) drawPlant(ctx, bed, r, time);
  if (bed.weed) {
    ctx.strokeStyle = '#3f9e2e';
    ctx.lineWidth = 3;
    for (const dx of [-30, -12, 6, 24, 38]) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 12);
      ctx.quadraticCurveTo(r.x + r.w / 2 + dx + 4, r.y + r.h - 30, r.x + r.w / 2 + dx + (dx % 3) * 3, r.y + r.h - 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#b6ff9e';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('weed!', r.x + r.w / 2, r.y + 15);
  }
  if (bed.aphid) {
    const bx = r.x + r.w / 2 + 22;
    const by = r.y + 40;
    ctx.fillStyle = '#232323';
    ctx.beginPath(); ctx.ellipse(bx, by, 9, 7, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 8, by - 4, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#232323';
    ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) for (const o of [-4, 0, 4]) {
      ctx.beginPath(); ctx.moveTo(bx + o, by + 4); ctx.lineTo(bx + o + s * 6, by + 11); ctx.stroke();
    }
    ctx.fillStyle = '#ffb3b3';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('aphid!', r.x + r.w / 2, r.y + 15);
  }
  // moisture drops
  ctx.fillStyle = wet > 0.3 ? '#7ec8ff' : 'rgba(180,160,140,0.5)';
  for (let i = 0; i < 3; i += 1) {
    const dx = r.x + 14 + i * 13;
    const dy = r.y + r.h - 10;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 6);
    ctx.quadraticCurveTo(dx + 4, dy, dx, dy + 3);
    ctx.quadraticCurveTo(dx - 4, dy, dx, dy - 6);
    ctx.fill();
  }
  if (cursor === index) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3.4;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
}

function drawWell(ctx, garden, time) {
  const { x, y, w, h } = WELL;
  ctx.fillStyle = '#8a8f96';
  rr(ctx, x + 8, y + 34, w - 16, h - 34, 8);
  ctx.fill();
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 44, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 42, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d4525';
  ctx.fillRect(x + 6, y + 18, 7, 30);
  ctx.fillRect(x + w - 13, y + 18, 7, 30);
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 22);
  ctx.lineTo(x + w / 2, y - 6);
  ctx.lineTo(x + w + 4, y + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 20); ctx.lineTo(x + w / 2, y + 36 + Math.sin(time * 2) * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Well — click to refill', x + w / 2, y + h + 14);
  if (garden.can <= 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('CAN EMPTY!', x + w / 2, y - 14);
  }
}

function drawGardener(ctx, player, garden, time) {
  const x = player.x;
  const y = player.y;
  const bob = player.moving ? Math.abs(Math.sin(time * 10)) * 3 : Math.sin(time * 2) * 1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 30, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  // legs + boots
  ctx.fillStyle = '#4a5a8a';
  ctx.fillRect(x - 9, y + 12 - bob * 0.3, 7, 15);
  ctx.fillRect(x + 3, y + 12 - bob * 0.3, 7, 15);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 10, y + 25, 9, 5);
  ctx.fillRect(x + 2, y + 25, 9, 5);
  // shirt
  ctx.fillStyle = '#3f7fd0';
  rr(ctx, x - 12, y - 8 - bob, 24, 22, 6);
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 17 - bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath(); ctx.ellipse(x, y - 23 - bob, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 26 - bob, 10, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(x - 10, y - 25 - bob, 20, 3);
  // watering can in hand (always visible, tilts while watering)
  const tilt = player.watering > 0 ? 0.55 : 0.12;
  ctx.save();
  ctx.translate(x + 18, y + 2 - bob);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5aa7d6';
  rr(ctx, -4, -8, 20, 17, 4);
  ctx.fill();
  ctx.strokeStyle = '#3d7ea6';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(28, -11);
  ctx.stroke();
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath(); ctx.ellipse(29, -12, 4, 3, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.arc(6, -9, 7, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(-2, 2, 16, 5);
  ctx.restore();
  if (player.watering > 0) {
    ctx.fillStyle = '#9fd8ff';
    for (let i = 0; i < 6; i += 1) {
      const dx = x + 38 + (i % 3) * 7;
      const dy = y + 8 + ((time * 90 + i * 9) % 22);
      ctx.beginPath(); ctx.arc(dx, dy, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('You', x, y - 38 - bob);
}

function drawTopBar(ctx, garden, frac, muted) {
  ctx.fillStyle = '#22302a';
  ctx.fillRect(0, 0, W, 64);
  // coins
  ctx.fillStyle = '#f2c531';
  ctx.beginPath(); ctx.arc(32, 32, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 32, 38);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(garden.coins), 54, 41);
  const coinWidth = ctx.measureText(String(garden.coins)).width;
  ctx.fillStyle = '#cfe3d4';
  ctx.font = '13px sans-serif';
  ctx.fillText('coins', 54 + coinWidth + 6, 41);
  // season + calendar
  const season = seasonOf(garden.day);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(season + '  ·  Day ' + dayOfSeason(garden.day) + ' / ' + DAYS_PER_SEASON, 250, 30);
  ctx.fillStyle = '#9fb8a6';
  ctx.font = '12px sans-serif';
  ctx.fillText('Day ' + garden.day + ' of ' + TOTAL_DAYS, 250, 50);
  const calX = 470;
  SEASONS.forEach((name, si) => {
    ctx.fillStyle = name === season ? '#ffd94d' : '#7d9484';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 3), calX + si * 118 + 50, 20);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = si * DAYS_PER_SEASON + d + 1;
      const dx = calX + si * 118 + d * 13;
      ctx.fillStyle = dayNum < garden.day ? '#57b24a' : dayNum === garden.day ? '#ffd94d' : '#46564c';
      ctx.beginPath(); ctx.arc(dx + 6, 38, dayNum === garden.day ? 5.6 : 4.2, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.textAlign = 'left';
  // goal
  ctx.fillStyle = '#cfe3d4';
  ctx.font = '12px sans-serif';
  ctx.fillText('Season goal: ' + COIN_GOAL + 'c', 856, 22);
  ctx.fillStyle = '#46564c';
  rr(ctx, 856, 28, 180, 10, 5); ctx.fill();
  ctx.fillStyle = garden.earned >= COIN_GOAL ? '#57e389' : '#ffd94d';
  rr(ctx, 856, 28, Math.min(180, (garden.earned / COIN_GOAL) * 180), 10, 5); ctx.fill();
  ctx.fillStyle = '#9fb8a6';
  ctx.fillText(garden.earned + ' earned', 856, 54);
  // daytime
  const phase = frac < 0.12 ? 'Dawn' : frac < 0.7 ? 'Daytime' : frac < 0.85 ? 'Dusk' : 'Night';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText((frac < 0.85 ? '☀ ' : '☾ ') + phase, 1076, 26);
  ctx.fillStyle = '#46564c';
  rr(ctx, 1076, 33, 150, 8, 4); ctx.fill();
  ctx.fillStyle = '#7ec8ff';
  rr(ctx, 1076, 33, frac * 150, 8, 4); ctx.fill();
  ctx.fillStyle = '#9fb8a6';
  ctx.font = '11px sans-serif';
  ctx.fillText((muted ? 'M unmute' : 'M mute') + ' · P pause', 1076, 56);
}

function drawPanel(ctx, garden) {
  ctx.fillStyle = '#22302a';
  rr(ctx, PANEL_X, 96, 272, 602, 14);
  ctx.fill();
  ctx.strokeStyle = '#3d5546';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOOLS  (keys 1–4)', PANEL_X + 12, 120);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = garden.tool === tool;
    ctx.fillStyle = active ? '#2f6fb4' : '#33463b';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (active) { ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.4; ctx.stroke(); }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText((i + 1) + ' ' + TOOL_LABELS[tool], r.x + 10, r.y + 22);
    ctx.fillStyle = '#b9cfc0';
    ctx.font = '11px sans-serif';
    const sub = { plant: 'plant', water: 'water', harvest: 'pick ripe', hoe: 'clear weed / pest' }[tool];
    ctx.fillText(sub, r.x + 10, r.y + 39);
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SEEDS — click a row to pick & buy', PANEL_X + 12, 282);
  CROP_IDS.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRect(i);
    const picked = garden.seedPick === id;
    ctx.fillStyle = picked ? '#3d5a46' : '#2b3d33';
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    if (picked) { ctx.strokeStyle = '#57e389'; ctx.lineWidth = 1.8; ctx.stroke(); }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 13, r.y + 14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(crop.name, r.x + 27, r.y + 18);
    ctx.fillStyle = '#b9cfc0';
    ctx.font = '12px sans-serif';
    ctx.fillText('have ' + garden.seeds[id], r.x + 118, r.y + 18);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('buy $' + crop.seedPrice, r.x + 196, r.y + 18);
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Harvest bag', PANEL_X + 12, 446);
  ctx.fillStyle = '#e6f2e9';
  ctx.font = '12.5px sans-serif';
  const bagLine = CROP_IDS.map((id) => CROPS[id].short + ' ' + garden.bag[id]).join('  ·  ');
  ctx.fillText(bagLine, PANEL_X + 12, 466);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SHOP — click to buy', PANEL_X + 12, 486);
  UPGRADES.forEach((up, i) => {
    const r = upgradeRect(i);
    const owned = garden.upgrades[up.id];
    ctx.fillStyle = owned ? '#2e4a38' : '#2b3d33';
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13.5px sans-serif';
    ctx.fillText(up.name, r.x + 10, r.y + 17);
    ctx.fillStyle = '#b9cfc0';
    ctx.font = '11px sans-serif';
    ctx.fillText(up.blurb, r.x + 10, r.y + 32);
    ctx.fillStyle = owned ? '#57e389' : '#ffd94d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'OWNED' : '$' + up.price, r.x + r.w - 10, r.y + 24);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Watering can', PANEL_X + 12, 642);
  ctx.fillStyle = '#46564c';
  rr(ctx, PANEL_X + 12, 650, 248, 12, 6); ctx.fill();
  ctx.fillStyle = garden.can > 0 ? '#5aa7d6' : '#e05a4f';
  rr(ctx, PANEL_X + 12, 650, (garden.can / garden.canMax) * 248, 12, 6); ctx.fill();
  ctx.fillStyle = '#e6f2e9';
  ctx.font = '12px sans-serif';
  ctx.fillText(garden.can + ' / ' + garden.canMax + ' — refill at the well', PANEL_X + 12, 678);
  ctx.fillStyle = '#9fb8a6';
  ctx.fillText('Harvested ' + garden.stats.harvested + ' · planted ' + garden.stats.planted, PANEL_X + 12, 693);
}

function drawBottomBar(ctx, garden) {
  ctx.fillStyle = '#22302a';
  rr(ctx, 24, 648, 810, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14.5px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(garden.messageTime > 0 ? garden.message : 'WASD / arrows move · Click a bed to use the tool · 1–4 tools · Q/E seed · Space act · R refill · Ripe crops sparkle', 40, 672);
  ctx.fillStyle = '#9fb8a6';
  ctx.font = '12px sans-serif';
  ctx.fillText('Water today → growth tonight. Weeds & aphids stall growth — hoe them. In-season crops grow faster and pay more.', 40, 692);
}

function drawTitle(ctx, garden) {
  ctx.fillStyle = 'rgba(16,26,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f2d26';
  rr(ctx, 340, 108, 600, 440, 20); ctx.fill();
  ctx.strokeStyle = '#57e389';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('🌻 BLOOMSTEAD 🌻', 640, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('Grow a garden, beat the season', 640, 232);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#d9eadd';
  const lines = [
    'Plant seeds in the beds, water them every day,',
    'pull weeds, squash aphids — and harvest before',
    'the season ends. Earn 150 coins by the end of',
    'Autumn to win the season.',
    '',
    'Crops: Tomato · Carrot · Pumpkin · Sunberry',
    'Move: WASD / arrows · Tools: 1–4 · Click beds to act',
    'Q/E pick seed · Space use tool · R refill · P pause · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 282 + i * 24));
  ctx.fillStyle = '#2e9e4f';
  rr(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('▶  START GARDENING', 640, START_BTN.y + 38);
  ctx.font = '12.5px sans-serif';
  ctx.fillStyle = '#9fb8a6';
  ctx.fillText('or press Enter', 640, START_BTN.y + 74);
  void garden;
}

function drawEnd(ctx, garden) {
  ctx.fillStyle = 'rgba(16,26,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f2d26';
  rr(ctx, 340, 92, 600, 528, 20); ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('SEASON OVER', 640, 156);
  ctx.fillStyle = '#57e389';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('Grade ' + gradeOf(garden), 640, 234);
  const rows = [
    ['Coins earned', garden.earned + '  (goal ' + COIN_GOAL + ')'],
    ['Crops harvested', String(garden.stats.harvested)],
    ['Seeds planted', String(garden.stats.planted)],
    ['Weeds cleared', String(garden.stats.weeds)],
    ['Aphids squashed', String(garden.stats.aphids)],
    ['Water used', garden.stats.waterUsed + ' cans'],
  ];
  ctx.font = '17px sans-serif';
  rows.forEach(([label, value], i) => {
    ctx.fillStyle = '#d9eadd';
    ctx.textAlign = 'left';
    ctx.fillText(label, 450, 292 + i * 36);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(value, 830, 292 + i * 36);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = garden.earned >= COIN_GOAL ? '#57e389' : '#ffd94d';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(garden.earned >= COIN_GOAL ? 'The garden thrived — season won!' : 'The garden rests. Try a richer crop mix next season.', 640, 522);
  ctx.fillStyle = '#2f6fb4';
  rr(ctx, AGAIN_BTN.x, AGAIN_BTN.y, AGAIN_BTN.w, AGAIN_BTN.h, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('↻  PLAY AGAIN  (Enter)', 640, AGAIN_BTN.y + 37);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16,26,20,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f2d26';
  rr(ctx, 470, 270, 340, 180, 16); ctx.fill();
  ctx.strokeStyle = '#7ec8ff';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#b9cfc0';
  ctx.fillText('Press P or click to keep gardening', 640, 380);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(garden, player, screen, cursor, time, muted) {
    const frac = garden.dayTime / 75;
    ctx.fillStyle = '#5aa24a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#64b054';
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 137) % 960;
      const gy = 140 + ((i * 89) % 480);
      ctx.fillRect(gx, gy, 3, 8);
    }
    const dark = drawSky(ctx, frac, time);
    for (let i = 0; i < COLS * ROWS; i += 1) drawBed(ctx, garden.beds[i], i, cursor, time);
    drawWell(ctx, garden, time);
    drawGardener(ctx, player, garden, time);
    if (dark > 0) {
      ctx.fillStyle = 'rgba(18,22,48,' + dark.toFixed(3) + ')';
      ctx.fillRect(0, 64, 972, H - 64);
    }
    drawTopBar(ctx, garden, frac, muted);
    drawPanel(ctx, garden);
    drawBottomBar(ctx, garden);
    if (screen === 'title') drawTitle(ctx, garden);
    else if (screen === 'over') drawEnd(ctx, garden);
    else if (screen === 'paused') drawPaused(ctx);
  }
  return { draw };
}
