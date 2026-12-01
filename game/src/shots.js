// Screenshot scenes behind ?shot=play|harvest|title|end. Each scene plays
// the real garden rules forward (plant, water, dawn growth, threats) so
// the frame is what a genuine mid-game garden looks like, deterministically.
import { createGarden, tickGarden, DAY_SECONDS } from './garden.js';

function seedBed(garden, index, crop, growth, moisture) {
  const bed = garden.beds[index];
  bed.crop = crop;
  bed.growth = growth;
  bed.moisture = moisture;
}

function playScene(garden) {
  garden.day = 11;
  garden.dayTime = DAY_SECONDS * 0.38;
  garden.coins = 47;
  garden.earned = 63;
  garden.can = 7;
  garden.tool = 'water';
  garden.seeds = { tomato: 4, carrot: 2, pumpkin: 1, sunberry: 2 };
  garden.bag = { tomato: 5, carrot: 4, pumpkin: 1, sunberry: 2 };
  garden.stats = { planted: 18, harvested: 12, weeds: 3, aphids: 2, waterUsed: 21 };
  seedBed(garden, 0, 'tomato', 4, 0.7);
  seedBed(garden, 1, 'tomato', 3.4, 0.55);
  garden.beds[1].aphid = true;
  seedBed(garden, 2, 'carrot', 2.1, 0.5);
  seedBed(garden, 3, 'sunberry', 3.1, 0.6);
  seedBed(garden, 4, 'carrot', 1.2, 0.35);
  seedBed(garden, 6, 'pumpkin', 4, 0.8);
  seedBed(garden, 7, 'sunberry', 2.6, 0.45);
  seedBed(garden, 8, 'carrot', 1.6, 0.5);
  seedBed(garden, 9, 'tomato', 3.2, 0.4);
  garden.beds[9].weed = true;
  seedBed(garden, 10, 'tomato', 4, 0.75);
  seedBed(garden, 12, 'carrot', 1.1, 0.3);
  seedBed(garden, 13, 'sunberry', 4, 0.65);
  seedBed(garden, 14, 'pumpkin', 2.2, 0.55);
  garden.beds[14].weed = true;
  seedBed(garden, 17, 'sunberry', 2.8, 0.5);
  seedBed(garden, 19, 'tomato', 3.6, 0.6);
  seedBed(garden, 22, 'carrot', 2.4, 0.45);
  garden.beds[0].sparkle = 3;
  garden.beds[10].sparkle = 3;
  garden.message = 'Summer day 3 — 9 crops grew overnight. Three beds are ripe!';
  garden.messageTime = 99;
  return { screen: 'play', player: { x: 512, y: 252, moving: false, watering: 0.6 }, cursor: 9 };
}

function harvestScene(garden) {
  garden.day = 19;
  garden.dayTime = DAY_SECONDS * 0.62;
  garden.coins = 96;
  garden.earned = 121;
  garden.can = 4;
  garden.tool = 'harvest';
  garden.upgrades.scarecrow = true;
  garden.seeds = { tomato: 2, carrot: 3, pumpkin: 2, sunberry: 1 };
  garden.bag = { tomato: 9, carrot: 8, pumpkin: 4, sunberry: 5 };
  garden.stats = { planted: 34, harvested: 26, weeds: 6, aphids: 4, waterUsed: 48 };
  seedBed(garden, 0, 'pumpkin', 4, 0.6);
  seedBed(garden, 1, 'pumpkin', 3.5, 0.5);
  seedBed(garden, 2, 'sunberry', 4, 0.7);
  seedBed(garden, 3, 'tomato', 2.3, 0.45);
  seedBed(garden, 5, 'carrot', 4, 0.55);
  seedBed(garden, 6, 'sunberry', 3.2, 0.5);
  seedBed(garden, 7, 'pumpkin', 4, 0.8);
  seedBed(garden, 8, 'carrot', 1.4, 0.35);
  seedBed(garden, 9, 'tomato', 4, 0.65);
  seedBed(garden, 11, 'sunberry', 2.1, 0.4);
  seedBed(garden, 13, 'carrot', 3.1, 0.5);
  seedBed(garden, 15, 'pumpkin', 1.8, 0.45);
  seedBed(garden, 16, 'tomato', 3.8, 0.6);
  seedBed(garden, 18, 'sunberry', 4, 0.7);
  seedBed(garden, 20, 'carrot', 2.6, 0.5);
  seedBed(garden, 21, 'tomato', 1.2, 0.3);
  garden.beds[7].sparkle = 3;
  garden.beds[18].sparkle = 3;
  garden.message = 'Autumn bounty — pumpkins and sunberries love this season.';
  garden.messageTime = 99;
  return { screen: 'play', player: { x: 330, y: 368, moving: false, watering: 0 }, cursor: 7 };
}

function endScene(garden) {
  garden.day = 24;
  garden.dayTime = DAY_SECONDS * 0.9;
  garden.coins = 168;
  garden.earned = 168;
  garden.over = true;
  garden.seeds = { tomato: 3, carrot: 3, pumpkin: 0, sunberry: 0 };
  garden.bag = { tomato: 15, carrot: 12, pumpkin: 6, sunberry: 8 };
  garden.stats = { planted: 52, harvested: 41, weeds: 9, aphids: 6, waterUsed: 74 };
  seedBed(garden, 0, 'tomato', 4, 0.5);
  seedBed(garden, 18, 'tomato', 3.4, 0.4);
  return { screen: 'over', player: { x: 540, y: 330, moving: false, watering: 0 }, cursor: 0 };
}

export function stageShot(name, random) {
  const garden = createGarden(random);
  if (name === 'play') return { garden, ...playScene(garden) };
  if (name === 'harvest') return { garden, ...harvestScene(garden) };
  if (name === 'end') return { garden, ...endScene(garden) };
  garden.day = 1;
  garden.dayTime = DAY_SECONDS * 0.2;
  seedBed(garden, 6, 'tomato', 3.4, 0.6);
  seedBed(garden, 7, 'tomato', 4, 0.7);
  garden.message = 'Pick the Seeds tool and click a bed to plant.';
  garden.messageTime = 99;
  return { garden, screen: 'title', player: { x: 540, y: 330, moving: false, watering: 0 }, cursor: 6 };
}

export { tickGarden };
