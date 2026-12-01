// Golden Trowel — A Gardener's Year. config.js: every number the game runs on.
// One clear job: constants only. No drawing, no state, no input.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export const SEASON_COLORS = { spring: 0x8fce6e, summer: 0xf2b134, autumn: 0xe07b39, winter: 0x7fb4d8 };
// Days 1-7 spring, 8-14 summer, 15-21 autumn, 22-28 winter. Day 28 ends at the Harvest Festival.
export const DAYS_PER_SEASON = 7;
export const FESTIVAL_DAY = 28;
export const FESTIVAL_TARGET = 600;

export const CROPS = {
  lettuce:   { name: 'Lettuce',    season: 'spring', days: 2, cost: 5,  sell: 12, leaf: 0x7ec850, fruit: 0xa8e063, flower: 0xd8f7a0 },
  pea:       { name: 'Pea Sprout', season: 'spring', days: 3, cost: 8,  sell: 18, leaf: 0x4da64d, fruit: 0x8ed081, flower: 0xffffff },
  sunflower: { name: 'Sunflower',  season: 'summer', days: 3, cost: 10, sell: 26, leaf: 0x4d8a3d, fruit: 0xf2b134, flower: 0xffd94d, bee: true },
  tomato:    { name: 'Tomato',     season: 'summer', days: 4, cost: 12, sell: 32, leaf: 0x3f7d33, fruit: 0xe23b2e, flower: 0xffd94d },
  carrot:    { name: 'Carrot',     season: 'autumn', days: 4, cost: 9,  sell: 24, leaf: 0x3d8a4d, fruit: 0xe07b39, flower: 0xffffff },
  pumpkin:   { name: 'Pumpkin',    season: 'autumn', days: 6, cost: 15, sell: 55, leaf: 0x2f7a33, fruit: 0xe8862e, flower: 0xffc93c },
  kale:      { name: 'Frost Kale', season: 'winter', days: 4, cost: 11, sell: 28, leaf: 0x5b8a8a, fruit: 0x7fb8a4, flower: 0xdff2f2 },
  snowberry: { name: 'Snowberry',  season: 'winter', days: 5, cost: 14, sell: 40, leaf: 0x4d6b52, fruit: 0xf2f7ff, flower: 0xffffff },
};
export const CROP_IDS = Object.keys(CROPS);

// Tools the gardener carries. The watering can is the hero tool: it stays in hand.
export const TOOLS = {
  plant:   { name: 'Plant',   key: '1', hint: 'Click a bed to plant the selected seed' },
  water:   { name: 'Water',   key: '2', hint: 'Click a bed to water it — crops only grow when moist' },
  harvest: { name: 'Harvest', key: '3', hint: 'Click a ripe crop to harvest it into your basket' },
  clear:   { name: 'Clear',   key: '4', hint: 'Click a bed to pull a withered or unwanted plant' },
};
export const TOOL_IDS = Object.keys(TOOLS);

// Layout: top bar, left seed shelf, right market panel, garden grid, bottom tool belt.
export const LAYOUT = {
  topH: 58,
  leftW: 218,
  rightW: 218,
  bottomH: 58,
  garden: { x: 218, y: 58, w: 844, h: 604 },
  beds: { cols: 4, rows: 3, w: 198, h: 168, gapX: 14, gapY: 16, x0: 230, y0: 74 },
};

export const WEATHER = {
  sunny:  { name: 'Sunny',  icon: '☀', moisture: -25, weight: 0.55 },
  cloudy: { name: 'Cloudy', icon: '☁', moisture: -12, weight: 0.20 },
  rainy:  { name: 'Rain',   icon: '☂', moisture: +55, weight: 0.25 },
};

export const START_COINS = 40;
export const START_SEEDS = { lettuce: 3, pea: 2, sunflower: 1, tomato: 1, carrot: 0, pumpkin: 0, kale: 0, snowberry: 0 };
export const ORDER_REWARD_MULT = 1.4;
export const SEASON_MATCH_GROWTH = 1.25;
export const SEASON_MISMATCH_GROWTH = 0.8;
export const SEASON_MATCH_SELL_BONUS = 1.25;
export const DRY_GROWTH = 0.3;
export const MOISTURE_NEED = 40;
export const WATER_AMOUNT = 55;
export const PEST_CHANCE = 0.22;
