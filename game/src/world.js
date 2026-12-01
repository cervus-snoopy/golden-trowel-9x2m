// Golden Trowel — world.js: one clear job, the game state and its rules.
// Planting, watering, growth, weather, seasons, pests, bees, orders, the
// market and the Harvest Festival. No drawing here; render.js reads this.
import {
  CROPS, CROP_IDS, SEASONS, DAYS_PER_SEASON, FESTIVAL_DAY, FESTIVAL_TARGET,
  START_COINS, START_SEEDS, ORDER_REWARD_MULT, SEASON_MATCH_GROWTH,
  SEASON_MISMATCH_GROWTH, SEASON_MATCH_SELL_BONUS, DRY_GROWTH, MOISTURE_NEED,
  WATER_AMOUNT, PEST_CHANCE, WEATHER,
} from './config.js';
import { makeRng, pickWeighted, shuffle } from './random.js';

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}
export function dayInSeason(day) { return ((day - 1) % DAYS_PER_SEASON) + 1; }

export function makeBed(index) {
  return { index, crop: null, progress: 0, moisture: 55, dryDays: 0, withered: false, pest: false, bee: false };
}

export function newWorld(seed = 20261202) {
  const rng = makeRng(seed);
  const beds = [];
  for (let i = 0; i < 12; i++) beds.push(makeBed(i));
  const world = {
    seed, rng, day: 1, coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: {}, // cropId -> count harvested
    soldTotal: 0, harvestedTotal: 0, plantedTotal: 0,
    beds, weather: 'sunny',
    orders: [], orderDone: 0,
    festival: null, // { won, score } once day 28 ends
    endless: false,
    log: [],
    selectedSeed: 'lettuce',
    tool: 'plant',
  };
  world.weather = rollWeather(world);
  for (let i = 0; i < 3; i++) world.orders.push(makeOrder(world));
  return world;
}

export function rollWeather(world) {
  const entries = Object.entries(WEATHER).map(([value, w]) => ({ value, weight: w.weight }));
  return pickWeighted(world.rng, entries);
}

export function cropStage(bed) {
  if (!bed.crop) return -1;
  if (bed.progress >= 1) return 4;
  return Math.min(4, Math.floor(bed.progress * 5));
}

export function isRipe(bed) { return bed.crop !== null && bed.progress >= 1 && !bed.withered; }
export function isInSeason(cropId, day) { return CROPS[cropId].season === seasonOf(day); }

export function sellPrice(cropId, day) {
  const base = CROPS[cropId].sell;
  return isInSeason(cropId, day) ? Math.round(base * SEASON_MATCH_SELL_BONUS) : base;
}

export function makeOrder(world) {
  const cropId = CROP_IDS[Math.floor(world.rng() * CROP_IDS.length)];
  const qty = 2 + Math.floor(world.rng() * 3);
  const reward = Math.round(qty * CROPS[cropId].sell * ORDER_REWARD_MULT);
  return { id: `o${world.day}-${Math.floor(world.rng() * 1e6)}`, crop: cropId, qty, reward, done: false };
}

export function plantSeed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  const cropId = world.selectedSeed;
  if (!bed || bed.crop) return { ok: false, why: bed && bed.crop ? 'That bed is already planted.' : 'No bed there.' };
  if ((world.seeds[cropId] ?? 0) <= 0) return { ok: false, why: `No ${CROPS[cropId].name} seeds left — buy more below.` };
  world.seeds[cropId]--;
  bed.crop = cropId;
  bed.progress = 0;
  bed.moisture = Math.max(bed.moisture, 45);
  bed.withered = false;
  bed.pest = false;
  world.plantedTotal++;
  return { ok: true, msg: `${CROPS[cropId].name} planted${isInSeason(cropId, world.day) ? ' — in season, grows faster!' : ''}` };
}

export function waterBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.crop) return { ok: false, why: 'Nothing planted in that bed to water.' };
  if (bed.withered) {
    bed.withered = false;
    bed.moisture = WATER_AMOUNT;
    return { ok: true, msg: 'Water revived the withered plant!' };
  }
  bed.moisture = Math.min(100, bed.moisture + WATER_AMOUNT);
  bed.dryDays = 0;
  return { ok: true, msg: `${CROPS[bed.crop].name} watered.` };
}

export function harvestBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.crop) return { ok: false, why: 'Nothing to harvest in that bed.' };
  if (!isRipe(bed)) return { ok: false, why: `${CROPS[bed.crop].name} is not ripe yet — stage ${cropStage(bed) + 1} of 5.` };
  const cropId = bed.crop;
  world.basket[cropId] = (world.basket[cropId] ?? 0) + 1;
  world.harvestedTotal++;
  bed.crop = null; bed.progress = 0; bed.pest = false; bed.bee = false;
  return { ok: true, crop: cropId, msg: `Harvested a ${CROPS[cropId].name}!` };
}

export function clearBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.crop) return { ok: false, why: 'That bed is already empty.' };
  const name = CROPS[bed.crop].name;
  bed.crop = null; bed.progress = 0; bed.pest = false; bed.bee = false; bed.withered = false;
  return { ok: true, msg: `${name} pulled out. The bed is free again.` };
}

export function shooPest(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.pest) return { ok: false, why: '' };
  bed.pest = false;
  return { ok: true, msg: 'Aphids shooed away — the crop is safe!' };
}

export function buySeed(world, cropId) {
  const cost = CROPS[cropId].cost;
  if (world.coins < cost) return { ok: false, why: `Need ${cost} coins for ${CROPS[cropId].name} seeds.` };
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  return { ok: true, msg: `Bought 1 ${CROPS[cropId].name} seed for ${cost} coins.` };
}

export function sellCrop(world, cropId, all = false) {
  const count = world.basket[cropId] ?? 0;
  if (count <= 0) return { ok: false, why: `No ${CROPS[cropId].name} in your basket to sell.` };
  const n = all ? count : 1;
  const price = sellPrice(cropId, world.day) * n;
  world.basket[cropId] -= n;
  world.coins += price;
  world.soldTotal += price;
  return { ok: true, msg: `Sold ${n}× ${CROPS[cropId].name} for ${price} coins.` };
}

export function sellAll(world) {
  let total = 0; let n = 0;
  for (const cropId of CROP_IDS) {
    const count = world.basket[cropId] ?? 0;
    if (count > 0) { total += sellPrice(cropId, world.day) * count; n += count; world.basket[cropId] = 0; }
  }
  if (n === 0) return { ok: false, why: 'Your harvest basket is empty.' };
  world.coins += total;
  world.soldTotal += total;
  return { ok: true, msg: `Sold ${n} crops at the market for ${total} coins!` };
}

export function fulfillOrder(world, orderId) {
  const order = world.orders.find((o) => o.id === orderId);
  if (!order || order.done) return { ok: false, why: '' };
  if ((world.basket[order.crop] ?? 0) < order.qty) {
    return { ok: false, why: `Need ${order.qty}× ${CROPS[order.crop].name} in your basket.` };
  }
  world.basket[order.crop] -= order.qty;
  world.coins += order.reward;
  world.soldTotal += order.reward;
  order.done = true;
  world.orderDone++;
  return { ok: true, msg: `Order filled! +${order.reward} coins.` };
}

function neighborsOf(index) {
  const row = Math.floor(index / 4); const col = index % 4;
  const out = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const r = row + dr; const c = col + dc;
    if (r >= 0 && r < 3 && c >= 0 && c < 4) out.push(r * 4 + c);
  }
  return out;
}

// One day passes: weather applies, crops grow, pests and bees act, the
// season may turn, and a fresh order arrives. Returns the day's report.
export function endDay(world) {
  const report = [];
  const w = WEATHER[world.weather];
  // Weather soaks or dries every bed.
  for (const bed of world.beds) {
    bed.moisture = Math.max(0, Math.min(100, bed.moisture + w.moisture));
  }
  if (world.weather === 'rainy') report.push('Rain soaked every bed — no watering needed today.');
  // Bees: a blooming sunflower boosts its neighbours.
  const beeBoost = new Set();
  for (const bed of world.beds) {
    bed.bee = false;
    if (bed.crop === 'sunflower' && cropStage(bed) >= 3) {
      for (const n of neighborsOf(bed.index)) beeBoost.add(n);
    }
  }
  for (const n of beeBoost) world.beds[n].bee = true;
  // Growth.
  for (const bed of world.beds) {
    if (!bed.crop || bed.progress >= 1) continue;
    if (bed.withered) {
      bed.dryDays++;
      if (bed.dryDays >= 2) {
        const name = CROPS[bed.crop].name;
        bed.crop = null; bed.progress = 0; bed.withered = false; bed.dryDays = 0;
        report.push(`${name} withered away — water crops before they dry out.`);
      }
      continue;
    }
    const days = CROPS[bed.crop].days;
    let rate = bed.moisture >= MOISTURE_NEED
      ? (isInSeason(bed.crop, world.day) ? SEASON_MATCH_GROWTH : SEASON_MISMATCH_GROWTH)
      : DRY_GROWTH;
    if (bed.bee) rate += 0.25;
    bed.progress = Math.min(1, bed.progress + rate / days);
    if (bed.moisture < MOISTURE_NEED) {
      bed.dryDays++;
      if (bed.dryDays >= 2) { bed.withered = true; report.push(`${CROPS[bed.crop].name} is withering — water it now!`); }
    } else bed.dryDays = 0;
    if (bed.progress >= 1) report.push(`${CROPS[bed.crop].name} is ripe and ready to harvest!`);
  }
  // Pests: one aphid visit on a random ripe bed.
  const ripe = world.beds.filter((b) => isRipe(b) && !b.pest);
  if (ripe.length > 0 && world.rng() < PEST_CHANCE) {
    const victim = ripe[Math.floor(world.rng() * ripe.length)];
    victim.pest = true;
    report.push(`Aphids on the ${CROPS[victim.crop].name}! Click the bug to shoo them.`);
  }
  // Pests left overnight eat the crop.
  for (const bed of world.beds) {
    if (bed.pest && bed.crop && world.rng() < 0.5) {
      const name = CROPS[bed.crop].name;
      bed.crop = null; bed.progress = 0; bed.pest = false;
      report.push(`Aphids ate the ${name} overnight!`);
    }
  }
  // Advance the calendar.
  world.day++;
  const newSeason = seasonOf(world.day);
  const oldSeason = seasonOf(world.day - 1);
  if (newSeason !== oldSeason) report.push(`${SEASON_NAMES[newSeason]} has arrived — ${SEASON_NAMES[newSeason]} crops grow best now.`);
  world.weather = rollWeather(world);
  // A fresh order each morning; done ones are replaced.
  world.orders = world.orders.filter((o) => !o.done);
  while (world.orders.length < 3) world.orders.push(makeOrder(world));
  if (world.day > FESTIVAL_DAY && !world.festival) {
    const score = world.coins + world.soldTotal;
    world.festival = { won: score >= FESTIVAL_TARGET, score, coins: world.coins };
    world.endless = true;
    report.push(world.festival.won
      ? `Harvest Festival: ${score} coins — CHAMPION! The Golden Trowel is yours.`
      : `Harvest Festival: ${score} coins of ${FESTIVAL_TARGET} — keep gardening, the year goes on.`);
  }
  world.log = report;
  return report;
}

export function festivalProgress(world) {
  return Math.min(1, (world.coins + world.soldTotal) / FESTIVAL_TARGET);
}

export function basketCount(world) {
  return Object.values(world.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(world) {
  return CROP_IDS.reduce((sum, id) => sum + (world.basket[id] ?? 0) * sellPrice(id, world.day), 0);
}

export function shuffledCropIds(rng) { return shuffle(rng, CROP_IDS); }
