// Golden Trowel — main.js: one clear job, wire the world, the renderer, the
// sounds and the keyboard together, then start the game loop.
import { newWorld, plantSeed, waterBed, harvestBed, clearBed, shooPest, buySeed, sellCrop, sellAll, fulfillOrder, endDay } from './world.js';
import { SoundBank } from './audio.js';
import { createGame } from './render.js';
import { bindKeyboard } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261202) || 20261202;

const world = newWorld(seed);
if (shot) applyShot(world, shot);
const sounds = new SoundBank();

function toast(renderer, msg, ok = true) {
  renderer.showToast(msg);
  if (!ok) sounds.error();
}

const hooks = {
  onBed(index, action) {
    if (action === 'pest') {
      const r = shooPest(world, index);
      if (r.ok) { sounds.shoo(); renderer.showToast(r.msg); renderer.refresh(); }
      return;
    }
    let r;
    if (action === 'plant') r = plantSeed(world, index);
    else if (action === 'water') r = waterBed(world, index);
    else if (action === 'harvest') r = harvestBed(world, index);
    else r = clearBed(world, index);
    if (r.ok) {
      if (action === 'plant') sounds.plant();
      if (action === 'water') sounds.water();
      if (action === 'harvest') { sounds.harvest(); sounds.coin(); }
      if (action === 'clear') sounds.click();
      renderer.showToast(r.msg);
      if (r.crop) renderer.coinPopup(640, 360, `+1 ${r.crop}`);
    } else {
      toast(renderer, r.why, false);
    }
    renderer.refresh();
  },
  onSeed(id) {
    world.selectedSeed = id;
    world.tool = 'plant';
    sounds.click();
    renderer.refresh();
  },
  onBuySeed(id) {
    const r = buySeed(world, id);
    if (r.ok) { sounds.coin(); renderer.showToast(r.msg); }
    else toast(renderer, r.why, false);
    renderer.refresh();
  },
  onTool(id) {
    world.tool = id;
    sounds.click();
    renderer.refresh();
  },
  onHarvestTool() { world.tool = 'harvest'; renderer.refresh(); },
  onEndDay() {
    const report = endDay(world);
    if (world.weather === 'rainy') sounds.rain(); else sounds.day();
    renderer.showToast(report[0] ?? `Day ${world.day} begins.`);
    if (world.festival) {
      sounds.festival();
      renderer.showFestival(world.festival);
    }
    renderer.refresh();
  },
  onSell(id, all) {
    const r = sellCrop(world, id, all);
    if (r.ok) { sounds.coin(); renderer.showToast(r.msg); }
    else toast(renderer, r.why, false);
    renderer.refresh();
  },
  onSellAll() {
    const r = sellAll(world);
    if (r.ok) { sounds.coin(); renderer.showToast(r.msg); }
    else toast(renderer, r.why, false);
    renderer.refresh();
  },
  onOrder(id) {
    const r = fulfillOrder(world, id);
    if (r.ok) { sounds.coin(); sounds.harvest(); renderer.showToast(r.msg); }
    else toast(renderer, r.why, false);
    renderer.refresh();
  },
  onToggleSound() {
    sounds.muted = !sounds.muted;
    if (!sounds.muted) sounds.click();
    renderer.refresh();
  },
  onStart() { renderer.refresh(); },
};

const { app, renderer } = await createGame(world, sounds, hooks);
bindKeyboard(world, sounds, hooks);
// Screenshot mode: skip the title overlay so the game is visible at once.
if (shot) renderer.titleOverlay.visible = false;
renderer.refresh();
window.__goldenTrowel = { world, app, renderer, ready: true };
