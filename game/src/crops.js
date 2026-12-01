// The crop catalogue: four crops with different pay-off schedules, seed
// prices and favourite seasons. Growth runs through five stages:
// 0 seed, 1 sprout, 2 leafy, 3 flowering, 4 ripe.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Flowering', 'Ripe'];

export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Tomato', short: 'Tom',
    seedPrice: 2, sellPrice: 9, growDays: 3,
    seasons: ['Spring', 'Summer'],
    fruit: '#e63b2e', leaf: '#2e9e4f', flower: '#ffd94d',
    blurb: 'Fast summer classic',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', short: 'Car',
    seedPrice: 1, sellPrice: 6, growDays: 2,
    seasons: ['Spring', 'Summer', 'Autumn'],
    fruit: '#f28c28', leaf: '#57b24a', flower: '#fff3c4',
    blurb: 'Quick and steady',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', short: 'Pum',
    seedPrice: 4, sellPrice: 19, growDays: 5,
    seasons: ['Summer', 'Autumn'],
    fruit: '#f2762e', leaf: '#3f9142', flower: '#ffb347',
    blurb: 'Slow, worth the wait',
  },
  sunberry: {
    id: 'sunberry', name: 'Sunberry', short: 'Sun',
    seedPrice: 3, sellPrice: 14, growDays: 4,
    seasons: ['Spring', 'Autumn'],
    fruit: '#c77dff', leaf: '#46a35e', flower: '#f6e8ff',
    blurb: 'Sweet shoulder-season berry',
  },
};

export const CROP_IDS = ['tomato', 'carrot', 'pumpkin', 'sunberry'];

/** True when the crop is in one of its favourite seasons. */
export function inSeason(crop, seasonName) {
  return crop.seasons.includes(seasonName);
}

/** Growth points a watered, untroubled crop gains at dawn. */
export function dawnGrowth(crop, seasonName) {
  const base = 4 / crop.growDays;
  return inSeason(crop, seasonName) ? base * 1.35 : base * 0.7;
}

/** Coins paid for a ripe crop, with an in-season bonus. */
export function harvestValue(crop, seasonName) {
  return inSeason(crop, seasonName)
    ? Math.round(crop.sellPrice * 1.25)
    : crop.sellPrice;
}
