// Golden Trowel — shots.js: one clear job, deterministic states for the
// four screenshots. Each shot sets the world to a readable moment of the
// game — beds at several growth stages, the watering can in hand, seed and
// harvest inventory, the season calendar — then the screenshot is taken.
// Read by main.js when the page loads with ?shot=<name>.
import { CROPS, CROP_IDS } from './config.js';
import { newWorld, endDay, seasonOf } from './world.js';

function setBed(world, index, crop, progress, moisture = 70) {
  const bed = world.beds[index];
  bed.crop = crop;
  bed.progress = progress;
  bed.moisture = moisture;
  bed.withered = false;
  bed.pest = false;
  bed.bee = false;
}

export function applyShot(world, name) {
  if (name === 'cover') {
    // Summer, day 12: every growth stage on show, can in hand, basket full.
    world.day = 12;
    world.coins = 342;
    world.soldTotal = 210;
    world.seeds = { lettuce: 2, pea: 3, sunflower: 2, tomato: 4, carrot: 2, pumpkin: 1, kale: 0, snowberry: 0 };
    world.basket = { lettuce: 2, tomato: 3, pea: 1 };
    world.selectedSeed = 'tomato';
    world.tool = 'water';
    setBed(world, 0, 'lettuce', 1.0);
    setBed(world, 1, 'pea', 0.62);
    setBed(world, 2, 'tomato', 0.35);
    setBed(world, 3, 'sunflower', 0.82);
    setBed(world, 4, 'tomato', 1.0);
    setBed(world, 5, 'sunflower', 0.12);
    setBed(world, 6, 'pea', 0.0, 30);
    setBed(world, 7, 'lettuce', 0.45);
    setBed(world, 8, 'tomato', 0.68);
    setBed(world, 9, 'sunflower', 1.0);
    setBed(world, 10, 'pea', 0.28);
    setBed(world, 11, 'lettuce', 0.9);
    world.beds[9].bee = true;
    world.orders = [
      { id: 's1', crop: 'tomato', qty: 3, reward: 54, done: false },
      { id: 's2', crop: 'lettuce', qty: 2, reward: 34, done: true },
      { id: 's3', crop: 'sunflower', qty: 2, reward: 36, done: false },
    ];
    world.orderDone = 1;
    world.weather = 'sunny';
  } else if (name === 'spring') {
    // Spring, day 2: fresh starts, sprouts, seed shelf in focus.
    world.day = 2;
    world.coins = 40;
    world.soldTotal = 0;
    world.seeds = { lettuce: 3, pea: 2, sunflower: 1, tomato: 1, carrot: 0, pumpkin: 0, kale: 0, snowberry: 0 };
    world.basket = {};
    world.selectedSeed = 'pea';
    world.tool = 'plant';
    setBed(world, 0, 'lettuce', 0.55);
    setBed(world, 1, 'pea', 0.4);
    setBed(world, 2, 'lettuce', 0.75);
    setBed(world, 3, 'pea', 0.3);
    setBed(world, 4, 'lettuce', 0.15);
    setBed(world, 5, 'pea', 0.0, 80);
    setBed(world, 6, 'tomato', 0.1);
    setBed(world, 8, 'lettuce', 0.85);
    setBed(world, 9, 'pea', 0.6);
    world.weather = 'rainy';
    world.orders = [
      { id: 's1', crop: 'lettuce', qty: 2, reward: 34, done: false },
      { id: 's2', crop: 'pea', qty: 3, reward: 76, done: false },
      { id: 's3', crop: 'tomato', qty: 2, reward: 45, done: false },
    ];
  } else if (name === 'autumn') {
    // Autumn, day 19: pumpkins ripe, basket full, an order just filled.
    world.day = 19;
    world.coins = 518;
    world.soldTotal = 402;
    world.seeds = { lettuce: 1, pea: 1, sunflower: 0, tomato: 2, carrot: 3, pumpkin: 2, kale: 1, snowberry: 0 };
    world.basket = { pumpkin: 2, carrot: 4, tomato: 1 };
    world.selectedSeed = 'pumpkin';
    world.tool = 'harvest';
    setBed(world, 0, 'pumpkin', 1.0);
    setBed(world, 1, 'carrot', 1.0);
    setBed(world, 2, 'pumpkin', 0.7);
    setBed(world, 3, 'carrot', 0.5);
    setBed(world, 4, 'tomato', 1.0);
    setBed(world, 5, 'pumpkin', 0.25);
    setBed(world, 6, 'carrot', 0.9);
    setBed(world, 8, 'pumpkin', 1.0);
    setBed(world, 9, 'carrot', 0.1, 25);
    world.beds[0].pest = true;
    world.orders = [
      { id: 's1', crop: 'pumpkin', qty: 2, reward: 154, done: true },
      { id: 's2', crop: 'carrot', qty: 3, reward: 101, done: false },
      { id: 's3', crop: 'tomato', qty: 2, reward: 45, done: false },
    ];
    world.orderDone = 3;
    world.weather = 'cloudy';
  } else if (name === 'winter') {
    // Winter, day 24: snow-dusted beds, frost kale, festival almost reached.
    world.day = 24;
    world.coins = 566;
    world.soldTotal = 480;
    world.seeds = { lettuce: 0, pea: 0, sunflower: 0, tomato: 0, carrot: 1, pumpkin: 0, kale: 3, snowberry: 2 };
    world.basket = { kale: 2, snowberry: 1 };
    world.selectedSeed = 'kale';
    world.tool = 'water';
    setBed(world, 0, 'kale', 1.0);
    setBed(world, 1, 'snowberry', 0.75);
    setBed(world, 2, 'kale', 0.5);
    setBed(world, 3, 'snowberry', 0.3);
    setBed(world, 4, 'kale', 0.9);
    setBed(world, 5, 'snowberry', 1.0);
    setBed(world, 6, 'kale', 0.15, 40);
    setBed(world, 8, 'snowberry', 0.6);
    setBed(world, 9, 'kale', 1.0);
    world.orders = [
      { id: 's1', crop: 'kale', qty: 2, reward: 78, done: false },
      { id: 's2', crop: 'snowberry', qty: 2, reward: 112, done: false },
      { id: 's3', crop: 'carrot', qty: 2, reward: 67, done: true },
    ];
    world.orderDone = 4;
    world.weather = 'sunny';
  }
  return world;
}

export function shotWorld(name, seed = 20261202) {
  const world = newWorld(seed);
  applyShot(world, name);
  return world;
}

// The four shots, in the order the dossier shows them. The first is the cover.
export const SHOT_NAMES = ['cover', 'spring', 'autumn', 'winter'];
export const SHOT_FILES = ['1-cover.jpg', '2-spring.jpg', '3-autumn.jpg', '4-winter.jpg'];
