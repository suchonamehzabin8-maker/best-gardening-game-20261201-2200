// The garden itself: 24 beds, the calendar, tools, threats, coins and
// shop upgrades. Pure game rules — no drawing and no input live here.
import { CROPS, CROP_IDS, dawnGrowth, harvestValue } from './crops.js';

export const COLS = 6;
export const ROWS = 4;
export const BED_COUNT = COLS * ROWS;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const DAYS_PER_SEASON = 8;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;
export const DAY_SECONDS = 75;
export const COIN_GOAL = 150;
export const TOOLS = ['plant', 'water', 'harvest', 'hoe'];
export const TOOL_LABELS = { plant: 'Seeds', water: 'Water', harvest: 'Harvest', hoe: 'Hoe' };

export const UPGRADES = [
  { id: 'bigcan', name: 'Big Can', price: 30, blurb: '+10 water capacity' },
  { id: 'sprinkler', name: 'Sprinkler', price: 60, blurb: 'waters a row each dawn' },
  { id: 'scarecrow', name: 'Scarecrow', price: 40, blurb: 'fewer pests & weeds' },
];

function emptyBed() {
  return { crop: null, growth: 0, moisture: 0.35, weed: false, aphid: false, sparkle: 0 };
}

export function createGarden(random) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) beds.push(emptyBed());
  return {
    beds,
    day: 1, dayTime: 0,
    coins: 30, earned: 0,
    seeds: { tomato: 3, carrot: 3, pumpkin: 1, sunberry: 1 },
    bag: { tomato: 0, carrot: 0, pumpkin: 0, sunberry: 0 },
    tool: 'water', seedPick: 'tomato',
    can: 10, canMax: 10,
    upgrades: { bigcan: false, sprinkler: false, scarecrow: false },
    stats: { planted: 0, harvested: 0, weeds: 0, aphids: 0, waterUsed: 0 },
    message: 'Pick the Seeds tool and click a bed to plant.',
    messageTime: 6,
    over: false,
    random,
  };
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayOfSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** 0 at dawn, 0.5 at midday, 1 at nightfall. */
export function dayFraction(garden) {
  return garden.dayTime / DAY_SECONDS;
}

export function stageOf(bed) {
  if (!bed.crop) return -1;
  return Math.min(4, Math.floor(bed.growth));
}

export function isRipe(bed) {
  return bed.crop !== null && bed.growth >= 4;
}

function say(garden, text) {
  garden.message = text;
  garden.messageTime = 4.5;
}

/** Apply the current tool to a bed. Returns an event name for sound/feedback. */
export function applyTool(garden, index) {
  const bed = garden.beds[index];
  if (!bed || garden.over) return 'none';
  if (garden.tool === 'plant') return plantBed(garden, bed);
  if (garden.tool === 'water') return waterBed(garden, bed);
  if (garden.tool === 'harvest') return harvestBed(garden, bed);
  return hoeBed(garden, bed);
}

function plantBed(garden, bed) {
  if (bed.crop) { say(garden, 'That bed is already growing.'); return 'error'; }
  if (bed.weed) { say(garden, 'Hoe the weed out first.'); return 'error'; }
  const id = garden.seedPick;
  if (garden.seeds[id] <= 0) { say(garden, 'No ' + CROPS[id].name + ' seeds — buy more in the shop.'); return 'error'; }
  garden.seeds[id] -= 1;
  bed.crop = id;
  bed.growth = 0;
  garden.stats.planted += 1;
  say(garden, 'Planted ' + CROPS[id].name + '. Water it today so it grows tonight.');
  return 'plant';
}

function waterBed(garden, bed) {
  if (garden.can <= 0) { say(garden, 'The can is empty — refill it at the well.'); return 'error'; }
  if (bed.moisture >= 0.98) { say(garden, 'That soil is already soaked.'); return 'error'; }
  garden.can -= 1;
  garden.stats.waterUsed += 1;
  bed.moisture = Math.min(1, bed.moisture + 0.55);
  say(garden, bed.crop ? 'Watered. Moist soil grows tonight.' : 'Watered the empty bed.');
  return 'water';
}

function harvestBed(garden, bed) {
  if (!bed.crop) { say(garden, 'Nothing to harvest there yet.'); return 'error'; }
  if (!isRipe(bed)) { say(garden, CROPS[bed.crop].name + ' is not ripe yet — keep it watered.'); return 'error'; }
  const crop = CROPS[bed.crop];
  const value = harvestValue(crop, seasonOf(garden.day));
  garden.coins += value;
  garden.earned += value;
  garden.bag[bed.crop] += 1;
  garden.stats.harvested += 1;
  if (garden.random() < 0.35) {
    garden.seeds[bed.crop] += 1;
    say(garden, 'Harvested ' + crop.name + ' +' + value + 'c — and saved a seed!');
  } else {
    say(garden, 'Harvested ' + crop.name + ' +' + value + ' coins.');
  }
  bed.crop = null;
  bed.growth = 0;
  bed.aphid = false;
  return 'harvest';
}

function hoeBed(garden, bed) {
  if (bed.weed) {
    bed.weed = false;
    garden.stats.weeds += 1;
    say(garden, 'Weed pulled. The bed can grow freely again.');
    return 'hoe';
  }
  if (bed.aphid) {
    bed.aphid = false;
    garden.stats.aphids += 1;
    say(garden, 'Aphids squashed. The plant breathes again.');
    return 'hoe';
  }
  if (bed.crop && !isRipe(bed)) { say(garden, 'Careful — the hoe would hurt that crop.'); return 'error'; }
  say(garden, 'Nothing to clear there.');
  return 'error';
}

export function refillCan(garden) {
  if (garden.can >= garden.canMax) { say(garden, 'The can is already full.'); return 'error'; }
  garden.can = garden.canMax;
  say(garden, 'Can refilled at the well.');
  return 'refill';
}

export function buySeed(garden, id) {
  const crop = CROPS[id];
  if (garden.coins < crop.seedPrice) { say(garden, 'Not enough coins for ' + crop.name + ' seeds.'); return 'error'; }
  garden.coins -= crop.seedPrice;
  garden.seeds[id] += 1;
  garden.seedPick = id;
  say(garden, 'Bought a ' + crop.name + ' seed.');
  return 'coin';
}

export function buyUpgrade(garden, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || garden.upgrades[id]) return 'error';
  if (garden.coins < up.price) { say(garden, up.name + ' costs ' + up.price + 'c — harvest more first.'); return 'error'; }
  garden.coins -= up.price;
  garden.upgrades[id] = true;
  if (id === 'bigcan') { garden.canMax = 20; garden.can = 20; }
  say(garden, up.name + ' installed: ' + up.blurb + '.');
  return 'coin';
}

/** Advance the clock; at dawn, crops grow and threats arrive. */
export function tickGarden(garden, dt) {
  if (garden.over) return 'none';
  garden.dayTime += dt;
  garden.messageTime = Math.max(0, garden.messageTime - dt);
  for (const bed of garden.beds) {
    bed.sparkle = Math.max(0, bed.sparkle - dt);
    bed.moisture = Math.max(0, bed.moisture - dt * 0.0016);
  }
  if (garden.dayTime < DAY_SECONDS) return 'none';
  garden.dayTime -= DAY_SECONDS;
  if (garden.day >= TOTAL_DAYS) {
    garden.over = true;
    return 'over';
  }
  garden.day += 1;
  dawn(garden);
  return 'dawn';
}

function dawn(garden) {
  const season = seasonOf(garden.day);
  const pestRate = garden.upgrades.scarecrow ? 0.45 : 1;
  let grew = 0;
  for (const bed of garden.beds) {
    if (garden.upgrades.sprinkler) bed.moisture = Math.max(bed.moisture, 0.45);
    if (bed.crop) {
      let gain = 0;
      if (bed.moisture > 0.3) gain = dawnGrowth(CROPS[bed.crop], season);
      if (bed.weed) gain *= 0.35;
      if (bed.aphid) gain *= 0.3;
      if (gain > 0 && bed.growth < 4) { bed.growth = Math.min(4, bed.growth + gain); grew += 1; }
      if (isRipe(bed)) bed.sparkle = 3;
    }
    bed.moisture = Math.max(0, bed.moisture - 0.34);
    if (!bed.weed && garden.random() < 0.055 * pestRate) bed.weed = true;
    if (bed.crop && bed.growth >= 1 && !bed.aphid && garden.random() < 0.045 * pestRate) bed.aphid = true;
  }
  say(garden, season + ' day ' + dayOfSeason(garden.day) + ' — ' + grew + ' crops grew overnight.');
}

export function gradeOf(garden) {
  const e = garden.earned;
  if (e >= 200) return 'S';
  if (e >= COIN_GOAL) return 'A';
  if (e >= 110) return 'B';
  if (e >= 70) return 'C';
  return 'D';
}

export { CROP_IDS };
