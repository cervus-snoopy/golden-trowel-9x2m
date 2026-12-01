// Golden Trowel — render.js: one clear job, everything the player sees.
// PixiJS v8 scene: sky, garden beds, plants at five growth stages, the seed
// shelf, the market panel, the season calendar, the gardener with her
// watering can, particles and overlays. Reads world.js, draws nothing else.
import { Application, Container, Graphics, Text, Rectangle } from 'pixi.js';
import {
  VIEW_W, VIEW_H, SEASONS, SEASON_NAMES, SEASON_COLORS, CROPS, CROP_IDS,
  TOOLS, TOOL_IDS, LAYOUT, WEATHER, FESTIVAL_DAY, FESTIVAL_TARGET,
  DAYS_PER_SEASON,
} from './config.js';
import { seasonOf, dayInSeason, cropStage, isRipe, isInSeason, sellPrice, festivalProgress, basketCount, basketValue } from './world.js';

const BROWN = 0x4a2c14;
const CREAM = 0xfff8e7;
const TERRA = 0xc96f3f;
const SAGE = 0x7fb069;
const GOLD = 0xf2b134;

function text(str, size, fill = BROWN, weight = '700', font = "Georgia, 'Trebuchet MS', sans-serif") {
  return new Text({ text: str, style: { fontFamily: font, fontSize: size, fill, fontWeight: weight } });
}

function panel(w, h, fill = CREAM, border = TERRA) {
  const g = new Graphics();
  g.roundRect(0, 0, w, h, 12).fill(fill).stroke({ width: 2, color: border });
  return g;
}

function button(label, w, h, bg, fg = 0xffffff, size = 15) {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(0, 0, w, h, 9).fill(bg).stroke({ width: 2, color: 0x000000, alpha: 0.13 });
  const t = text(label, size, fg);
  t.anchor.set(0.5);
  t.position.set(w / 2, h / 2 - 1);
  c.addChild(g, t);
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.hitArea = new Rectangle(0, 0, w, h);
  return c;
}

// A tiny plant drawn with vector shapes. Stage 0 seed, 1 sprout, 2 growing,
// 3 budding, 4 ripe. Sway comes from the ticker rotating the container.
export function drawPlant(cropId, stage, withered) {
  const c = new Container();
  const crop = CROPS[cropId];
  const g = new Graphics();
  if (withered) {
    g.moveTo(0, 0).lineTo(-6, -34).stroke({ width: 4, color: 0x8a6a3b });
    g.moveTo(0, 0).lineTo(8, -26).stroke({ width: 4, color: 0x8a6a3b });
    g.circle(-8, -36, 6).fill(0xa08050);
    return c.addChild(g), c;
  }
  if (stage === 0) {
    g.ellipse(0, -4, 16, 6).fill(0x6b4423);
    g.circle(-5, -8, 3).fill(crop.leaf);
    g.circle(5, -8, 3).fill(crop.leaf);
    return c.addChild(g), c;
  }
  const h = [0, 22, 40, 56, 62][stage];
  g.moveTo(0, 0).lineTo(0, -h).stroke({ width: 5, color: 0x3f7d33 });
  const leaf = (x, y, s, a) => {
    g.ellipse(x, y, 11 * s, 5 * s).fill(crop.leaf);
    g.position.set(0, 0);
  };
  // Leaves as rotated ellipses: draw with a helper container per leaf.
  const leaves = stage === 1 ? [[-10, -10, 0.7, -0.7], [10, -10, 0.7, 0.7]]
    : stage === 2 ? [[-13, -18, 0.9, -0.7], [13, -18, 0.9, 0.7], [-11, -32, 0.8, -0.5], [11, -32, 0.8, 0.5]]
    : [[-14, -20, 1, -0.7], [14, -20, 1, 0.7], [-12, -38, 0.9, -0.5], [12, -38, 0.9, 0.5]];
  for (const [x, y, s, rot] of leaves) {
    const lg = new Graphics();
    lg.ellipse(0, 0, 12 * s, 5.5 * s).fill(crop.leaf);
    lg.position.set(x, y);
    lg.rotation = rot;
    c.addChild(lg);
  }
  if (stage >= 3) {
    const bud = new Graphics();
    bud.circle(0, -h - 4, stage === 3 ? 7 : 9).fill(crop.flower);
    bud.circle(0, -h - 4, 3.5).fill(0xffffff);
    c.addChild(bud);
  }
  if (stage === 4) {
    const fruits = cropId === 'pumpkin' ? [[-14, -16, 13], [12, -10, 11]]
      : cropId === 'sunflower' ? [[0, -h - 4, 16]]
      : cropId === 'carrot' ? [[-8, -6, 6], [8, -6, 6], [0, -2, 6]]
      : [[-12, -22, 8], [11, -28, 8], [0, -40, 8]];
    for (const [x, y, r] of fruits) {
      const fg = new Graphics();
      if (cropId === 'sunflower') {
        fg.circle(0, 0, r).fill(0x8a5a1e);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          fg.ellipse(Math.cos(a) * r, Math.sin(a) * r, 7, 4).fill(crop.fruit);
          fg.position.set(0, 0);
        }
        fg.circle(0, 0, r * 0.55).fill(0x5a3a10);
      } else {
        fg.circle(0, 0, r).fill(crop.fruit);
        fg.circle(-r * 0.3, -r * 0.3, r * 0.25).fill({ color: 0xffffff, alpha: 0.33 });
      }
      fg.position.set(x, y);
      c.addChild(fg);
    }
    const spark = new Graphics();
    spark.star(0, -h - 22, 4, 7, 3).fill(0xfff2a0);
    c.addChild(spark);
  }
  c.addChild(g);
  return c;
}

function drawWateringCan(scale = 1) {
  const c = new Container();
  const g = new Graphics();
  // Body, spout, handle, rose head — a classic galvanised can.
  g.roundRect(-26, -16, 52, 34, 8).fill(0x7fa8b8).stroke({ width: 2, color: 0x4a6a7a });
  g.moveTo(26, -6).lineTo(52, -22).lineTo(58, -14).lineTo(30, 4).stroke({ width: 5, color: 0x7fa8b8 });
  g.circle(58, -16, 7).fill(0x9fc4d4).stroke({ width: 2, color: 0x4a6a7a });
  g.moveTo(-26, -14).quadraticCurveTo(-44, -14, -44, 2).stroke({ width: 5, color: 0x5a7a8a });
  g.circle(-8, -4, 5).fill(0xdff2f7);
  c.addChild(g);
  c.scale.set(scale);
  return c;
}

export class GardenRenderer {
  constructor(app, world, sounds, hooks) {
    this.app = app;
    this.world = world;
    this.sounds = sounds;
    this.hooks = hooks; // { onBed, onSeed, onBuySeed, onTool, onEndDay, onSell, onSellAll, onOrder, onToggleSound, onHelp, onStart }
    this.time = 0;
    this.particles = [];
    this.popups = [];
    this.butterflies = [];
    this.clouds = [];
    this.plantNodes = [];
    this.hoverBed = -1;
    this.toastText = '';
    this.toastUntil = 0;
    this.canNode = null;
    this.gardenerCan = null;
    this.root = new Container();
    app.stage.addChild(this.root);
    this.buildStatic();
    this.buildDynamic();
    this.buildOverlays();
    this.buildCursor();
    app.ticker.add((ticker) => this.tick(ticker));
  }

  buildStatic() {
    const bg = new Graphics();
    bg.rect(0, 0, VIEW_W, VIEW_H).fill(0xf7ead2);
    this.root.addChild(bg);
    // Grass strip behind the beds.
    const grass = new Graphics();
    grass.roundRect(LAYOUT.garden.x - 6, LAYOUT.garden.y - 6, LAYOUT.garden.w + 12, LAYOUT.garden.h + 12, 16).fill(0x9ccb7a);
    grass.roundRect(LAYOUT.garden.x - 6, LAYOUT.garden.y - 6, LAYOUT.garden.w + 12, LAYOUT.garden.h + 12, 16).stroke({ width: 3, color: 0x7fb069 });
    this.root.addChild(grass);
    // Fence posts along the top of the garden.
    for (let x = LAYOUT.garden.x + 10; x < LAYOUT.garden.x + LAYOUT.garden.w; x += 46) {
      const post = new Graphics();
      post.roundRect(x, LAYOUT.garden.y - 2, 8, 16, 3).fill(0xa9805a);
      this.root.addChild(post);
    }
    // Drifting clouds.
    for (let i = 0; i < 3; i++) {
      const cloud = new Graphics();
      cloud.ellipse(0, 0, 34, 14).fill({ color: 0xffffff, alpha: 0.8 });
      cloud.ellipse(22, 4, 26, 11).fill({ color: 0xffffff, alpha: 0.8 });
      cloud.ellipse(-22, 5, 22, 10).fill({ color: 0xffffff, alpha: 0.8 });
      cloud.position.set(300 + i * 340, 30 + (i % 2) * 14);
      cloud.alpha = 0.85;
      this.clouds.push(cloud);
      this.root.addChild(cloud);
    }
    // Butterflies.
    for (let i = 0; i < 3; i++) {
      const b = new Container();
      const g = new Graphics();
      g.ellipse(-5, 0, 6, 4).fill(i === 0 ? 0xff9ecf : i === 1 ? 0x9ecfff : 0xffd94d);
      g.ellipse(5, 0, 6, 4).fill(i === 0 ? 0xff9ecf : i === 1 ? 0x9ecfff : 0xffd94d);
      g.circle(0, 0, 2).fill(0x2b2b2b);
      b.addChild(g);
      b.position.set(300 + i * 260, 130 + i * 60);
      b.userData = { phase: i * 2.1, baseX: b.x, baseY: b.y };
      this.butterflies.push(b);
      this.root.addChild(b);
    }
    // The gardener's watering can lives in the player's hand: see buildCursor.
  }

  buildDynamic() {
    this.topBar = new Container(); this.root.addChild(this.topBar);
    this.leftPanel = new Container(); this.root.addChild(this.leftPanel);
    this.rightPanel = new Container(); this.root.addChild(this.rightPanel);
    this.bedLayer = new Container(); this.root.addChild(this.bedLayer);
    this.bottomBar = new Container(); this.root.addChild(this.bottomBar);
    this.toastLayer = new Container(); this.root.addChild(this.toastLayer);
    this.refresh();
  }

  buildOverlays() {
    // Title / help overlay.
    this.titleOverlay = new Container();
    const shade = new Graphics();
    shade.rect(0, 0, VIEW_W, VIEW_H).fill({ color: 0x2b1d0a, alpha: 0.8 });
    const card = panel(640, 460, CREAM, TERRA);
    card.position.set(320, 110);
    this.titleOverlay.addChild(shade, card);
    const title = text('🌱 GOLDEN TROWEL', 40, TERRA);
    title.anchor.set(0.5, 0);
    title.position.set(640, 140);
    const sub = text('A Gardener\'s Year — four seasons, one garden', 19, BROWN);
    sub.anchor.set(0.5, 0);
    sub.position.set(640, 196);
    const how = text(
      'Plant seeds in the beds, water them, and harvest when ripe.\n' +
      'Crops planted in their own season grow faster and sell for more.\n' +
      'Rain waters for free. Aphids eat ripe crops — click the bug!\n' +
      'Fill market orders and reach 600 coins by the Harvest Festival.\n\n' +
      'Mouse: click beds, seeds, tools and buttons   •   1-4: tools\n' +
      'Space: end the day   •   M: sound on/off', 16, BROWN, '400');
    how.anchor.set(0.5, 0);
    how.position.set(640, 238);
    const start = button('▶  Start Gardening', 260, 52, 0x6a9a58, 0xffffff, 20);
    start.position.set(510, 470);
    start.on('pointertap', () => { this.sounds.unlock(); this.sounds.click(); this.titleOverlay.visible = false; this.hooks.onStart?.(); });
    this.titleOverlay.addChild(title, sub, how, start);
    this.root.addChild(this.titleOverlay);

    // Festival overlay, hidden until day 28 ends.
    this.festivalOverlay = new Container();
    this.festivalOverlay.visible = false;
    const fshade = new Graphics();
    fshade.rect(0, 0, VIEW_W, VIEW_H).fill({ color: 0x2b1d0a, alpha: 0.8 });
    const fcard = panel(620, 330, CREAM, GOLD);
    fcard.position.set(330, 180);
    this.festivalOverlay.addChild(fshade, fcard);
    this.festivalTitle = text('', 34, TERRA);
    this.festivalTitle.anchor.set(0.5, 0);
    this.festivalTitle.position.set(640, 210);
    this.festivalBody = text('', 18, BROWN, '400');
    this.festivalBody.anchor.set(0.5, 0);
    this.festivalBody.position.set(640, 268);
    const keep = button('Keep Gardening →', 240, 48, 0x6a9a58, 0xffffff, 18);
    keep.position.set(520, 420);
    keep.on('pointertap', () => { this.sounds.click(); this.festivalOverlay.visible = false; });
    this.festivalOverlay.addChild(this.festivalTitle, this.festivalBody, keep);
    this.root.addChild(this.festivalOverlay);
  }

  buildCursor() {
    this.canNode = drawWateringCan(0.9);
    this.canNode.visible = false;
    this.root.addChild(this.canNode);
    // The can follows the pointer through a plain window listener, never
    // through the stage: a stage with eventMode 'static' and its own
    // hitArea swallows pointerdown/pointertap before the beds see them
    // (PixiJS v8: the root's own hitArea short-circuits press hit-testing,
    // while hover still resolves children). The stage stays passive.
    window.addEventListener('pointermove', (e) => {
      if (!this.canNode.visible) return;
      const rect = this.app.canvas.getBoundingClientRect();
      const scale = this.app.stage.scale.x || 1;
      const x = (e.clientX - rect.left - this.app.stage.position.x) / scale;
      const y = (e.clientY - rect.top - this.app.stage.position.y) / scale;
      this.canNode.position.set(x + 18, y - 8);
      this.canNode.rotation = 0.25 + Math.sin(this.time * 0.05) * 0.05;
    });
  }

  // ---- dynamic panels ----
  // refresh() redraws synchronously: panel updates must answer at once.
  // (A one-frame deferral was tried and dropped: in this headless test
  // environment the ticker runs ~1 fps, so a deferred refresh lands a
  // whole second late and races the next click.)
  refresh() {
    this.drawTopBar();
    this.drawSeedShelf();
    this.drawMarket();
    this.drawBeds();
    this.drawBottomBar();
    this.drawToast();
  }

  drawTopBar() {
    const w = this.world;
    this.topBar.removeChildren();
    const bar = new Graphics();
    bar.rect(0, 0, VIEW_W, LAYOUT.topH).fill(0xfff3d6);
    bar.rect(0, LAYOUT.topH - 3, VIEW_W, 3).fill(TERRA);
    this.topBar.addChild(bar);
    const title = text('🌱 GOLDEN TROWEL', 22, TERRA);
    title.position.set(14, 14);
    this.topBar.addChild(title);
    // Season calendar: four chips, seven day-dots each, today ringed.
    const season = seasonOf(w.day);
    let x = 268;
    for (const s of SEASONS) {
      const active = s === season;
      const chip = new Graphics();
      chip.roundRect(x, 8, 108, 42, 9).fill(active ? SEASON_COLORS[s] : 0xefe3c8).stroke({ width: active ? 3 : 1, color: active ? 0xffffff : 0xc9b48a });
      this.topBar.addChild(chip);
      const label = text(SEASON_NAMES[s], 12, active ? 0xffffff : BROWN);
      label.anchor.set(0.5, 0);
      label.position.set(x + 54, 11);
      this.topBar.addChild(label);
      for (let d = 0; d < DAYS_PER_SEASON; d++) {
        const dot = new Graphics();
        const isToday = active && d === dayInSeason(w.day) - 1;
        const past = active ? d < dayInSeason(w.day) - 1 : SEASONS.indexOf(s) < SEASONS.indexOf(season);
        dot.circle(x + 16 + d * 12, 38, isToday ? 5 : 4).fill(isToday ? 0xffffff : past ? 0x6a9a58 : { color: 0xffffff, alpha: 0.53 });
        if (isToday) dot.circle(x + 16 + d * 12, 38, 5).stroke({ width: 2, color: BROWN });
        this.topBar.addChild(dot);
      }
      x += 116;
    }
    const dayLabel = text(`Day ${Math.min(w.day, FESTIVAL_DAY)} / ${FESTIVAL_DAY}`, 16, BROWN);
    dayLabel.position.set(742, 18);
    this.topBar.addChild(dayLabel);
    const wx = WEATHER[w.weather];
    const weather = text(`${wx.icon} ${wx.name}`, 16, BROWN);
    weather.position.set(862, 18);
    this.topBar.addChild(weather);
    const coins = text(`🪙 ${w.coins}`, 20, 0x8a6a00);
    coins.position.set(968, 15);
    this.topBar.addChild(coins);
    const end = button('🌙 End Day  [Space]', 168, 40, 0x5a7a8a, 0xffffff, 15);
    end.position.set(1062, 9);
    end.on('pointertap', () => this.hooks.onEndDay?.());
    this.topBar.addChild(end);
    const snd = button(this.sounds.muted ? '🔇' : '🔊', 40, 40, 0xefe3c8, BROWN, 16);
    snd.position.set(1236, 9);
    snd.on('pointertap', () => { this.hooks.onToggleSound?.(); });
    this.topBar.addChild(snd);
  }

  drawSeedShelf() {
    const w = this.world;
    this.leftPanel.removeChildren();
    const p = panel(LAYOUT.leftW - 12, 596, CREAM, TERRA);
    p.position.set(6, LAYOUT.topH + 6);
    this.leftPanel.addChild(p);
    const head = text('🌰 SEED SHELF', 16, TERRA);
    head.position.set(20, 72);
    this.leftPanel.addChild(head);
    const hint = text('Click a packet, then a bed.', 12, 0x8a6a3b, '400');
    hint.position.set(20, 94);
    this.leftPanel.addChild(hint);
    let y = 116;
    for (const id of CROP_IDS) {
      const crop = CROPS[id];
      const selected = w.selectedSeed === id;
      const count = w.seeds[id] ?? 0;
      const row = new Container();
      row.position.set(14, y);
      const bg = new Graphics();
      bg.roundRect(0, 0, 192, 52, 9).fill(selected ? 0xffe9a8 : 0xffffff).stroke({ width: selected ? 3 : 1, color: selected ? GOLD : 0xd8c49a });
      row.addChild(bg);
      const sw = new Graphics();
      sw.circle(26, 26, 14).fill(crop.fruit);
      sw.circle(26, 26, 14).stroke({ width: 2, color: 0x000000, alpha: 0.13 });
      sw.circle(22, 22, 4).fill({ color: 0xffffff, alpha: 0.53 });
      row.addChild(sw);
      const name = text(crop.name, 14, BROWN);
      name.position.set(46, 6);
      row.addChild(name);
      const meta = text(`${SEASON_NAMES[crop.season]} · ${crop.days}d`, 11, 0x8a6a3b, '400');
      meta.position.set(46, 26);
      row.addChild(meta);
      const cnt = text(`×${count}`, 16, count > 0 ? BROWN : 0xc0392b);
      cnt.anchor.set(1, 0);
      cnt.position.set(186, 6);
      row.addChild(cnt);
      row.eventMode = 'static';
      row.cursor = 'pointer';
      row.hitArea = new Rectangle(0, 0, 192, 52);
      row.on('pointertap', () => this.hooks.onSeed?.(id));
      this.leftPanel.addChild(row);
      const buy = button(`Buy ${crop.cost}c`, 64, 22, 0x6a9a58, 0xffffff, 11);
      buy.position.set(134, y + 28);
      buy.on('pointertap', (e) => { e.stopPropagation(); this.hooks.onBuySeed?.(id); });
      this.leftPanel.addChild(buy);
      y += 58;
    }
    const note = text('In-season crops grow\n25% faster and sell\nfor 25% more.', 12, 0x8a6a3b, '400');
    note.position.set(20, y + 6);
    this.leftPanel.addChild(note);
  }

  drawMarket() {
    const w = this.world;
    this.rightPanel.removeChildren();
    const px = VIEW_W - LAYOUT.rightW + 6;
    const p = panel(LAYOUT.rightW - 12, 596, CREAM, TERRA);
    p.position.set(px, LAYOUT.topH + 6);
    this.rightPanel.addChild(p);
    const head = text('🧺 HARVEST BASKET', 15, TERRA);
    head.position.set(px + 12, 72);
    this.rightPanel.addChild(head);
    let y = 96;
    const entries = CROP_IDS.filter((id) => (w.basket[id] ?? 0) > 0);
    if (entries.length === 0) {
      const empty = text('Nothing harvested yet.\nRipe crops go here —\nthen sell them!', 12, 0x8a6a3b, '400');
      empty.position.set(px + 12, y);
      this.rightPanel.addChild(empty);
      y += 64;
    }
    for (const id of entries) {
      const n = w.basket[id];
      const line = text(`● ${CROPS[id].name} ×${n}`, 13, BROWN);
      line.position.set(px + 12, y);
      this.rightPanel.addChild(line);
      const sell = button(`Sell ${sellPrice(id, w.day)}c`, 76, 22, 0xd8a03c, 0xffffff, 11);
      sell.position.set(px + 122, y - 2);
      sell.on('pointertap', () => this.hooks.onSell?.(id, false));
      this.rightPanel.addChild(sell);
      y += 28;
    }
    const total = basketCount(w);
    if (total > 0) {
      const all = button(`Sell all ${basketValue(w)}c`, 180, 28, 0x6a9a58, 0xffffff, 13);
      all.position.set(px + 12, y + 2);
      all.on('pointertap', () => this.hooks.onSellAll?.());
      this.rightPanel.addChild(all);
      y += 38;
    }
    const ohead = text('📋 MARKET ORDERS', 15, TERRA);
    ohead.position.set(px + 12, y + 10);
    this.rightPanel.addChild(ohead);
    y += 36;
    for (const order of w.orders) {
      const have = w.basket[order.crop] ?? 0;
      const done = order.done;
      const row = new Graphics();
      row.roundRect(px + 8, y, 188, 56, 9).fill(done ? 0xe2f2d8 : 0xffffff).stroke({ width: 1, color: 0xd8c49a });
      this.rightPanel.addChild(row);
      const label = text(`${order.qty}× ${CROPS[order.crop].name}`, 13, done ? 0x6a9a58 : BROWN);
      label.position.set(px + 16, y + 6);
      this.rightPanel.addChild(label);
      const prog = text(done ? '✓ Filled!' : `have ${have}/${order.qty} · +${order.reward}c`, 11, done ? 0x6a9a58 : 0x8a6a3b, '400');
      prog.position.set(px + 16, y + 26);
      this.rightPanel.addChild(prog);
      if (!done) {
        const fill = button('Fill', 52, 24, have >= order.qty ? 0x6a9a58 : 0xb8ab8a, 0xffffff, 12);
        fill.position.set(px + 136, y + 16);
        fill.on('pointertap', () => this.hooks.onOrder?.(order.id));
        this.rightPanel.addChild(fill);
      }
      y += 62;
    }
    const fhead = text('🎪 HARVEST FESTIVAL', 15, TERRA);
    fhead.position.set(px + 12, y + 8);
    this.rightPanel.addChild(fhead);
    const prog = festivalProgress(w);
    const barBg = new Graphics();
    barBg.roundRect(px + 12, y + 32, 180, 16, 8).fill(0xefe3c8);
    this.rightPanel.addChild(barBg);
    const barFill = new Graphics();
    if (prog > 0) barFill.roundRect(px + 12, y + 32, Math.max(16, 180 * prog), 16, 8).fill(GOLD);
    this.rightPanel.addChild(barFill);
    const flabel = text(`${w.coins + w.soldTotal} / ${FESTIVAL_TARGET} coins · Day ${Math.min(w.day, FESTIVAL_DAY)}`, 11, BROWN, '400');
    flabel.position.set(px + 12, y + 52);
    this.rightPanel.addChild(flabel);
  }

  drawBeds() {
    const w = this.world;
    this.bedLayer.removeChildren();
    this.plantNodes = [];
    this.bedHighlights = [];
    const { x0, y0, w: bw, h: bh, gapX, gapY } = LAYOUT.beds;
    w.beds.forEach((bed, i) => {
      const col = i % 4; const row = Math.floor(i / 4);
      const x = x0 + col * (bw + gapX); const y = y0 + row * (bh + gapY);
      const c = new Container();
      c.position.set(x, y);
      const soil = new Graphics();
      soil.roundRect(0, 0, bw, bh, 12).fill(0x8a5a33).stroke({ width: 3, color: 0x6b4423 });
      soil.roundRect(6, 6, bw - 12, bh - 12, 9).fill(0x7a4a2b);
      for (let f = 0; f < 3; f++) {
        soil.moveTo(14, 34 + f * 16).lineTo(bw - 14, 34 + f * 16).stroke({ width: 2, color: 0x6b4423, alpha: 0.53 });
      }
      c.addChild(soil);
      // Moisture drops.
      for (let d = 0; d < 3; d++) {
        const drop = new Graphics();
        drop.circle(16 + d * 16, bh - 14, 5).fill(bed.moisture > d * 34 ? 0x5aa8e8 : { color: 0xffffff, alpha: 0.27 });
        c.addChild(drop);
      }
      if (bed.crop) {
        const stage = cropStage(bed);
        const plant = drawPlant(bed.crop, stage, bed.withered);
        plant.position.set(bw / 2, bh - 34);
        plant.userData = { phase: i * 1.3 };
        c.addChild(plant);
        this.plantNodes.push(plant);
        const label = text(`${CROPS[bed.crop].name}`, 13, 0xffffff);
        label.anchor.set(0.5, 0);
        label.position.set(bw / 2, 8);
        c.addChild(label);
        const stageName = bed.pest ? '🐞 Aphids! Click the bug!' : bed.withered ? 'Withered!' : isRipe(bed) ? '★ RIPE — harvest!' : `Stage ${stage + 1}/5`;
        const st = text(stageName, 12, isRipe(bed) ? 0xffe9a8 : 0xffe9c8);
        st.anchor.set(0.5, 0);
        st.position.set(bw / 2, 26);
        c.addChild(st);
        // Growth bar.
        const barBg = new Graphics();
        barBg.roundRect(bw / 2 - 40, bh - 30, 80, 7, 3).fill({ color: 0x000000, alpha: 0.33 });
        c.addChild(barBg);
        const barFill = new Graphics();
        barFill.roundRect(bw / 2 - 40, bh - 30, Math.max(7, 80 * bed.progress), 7, 3).fill(isRipe(bed) ? GOLD : SAGE);
        c.addChild(barFill);
        if (bed.pest) {
          const pest = new Graphics();
          pest.circle(0, 0, 8).fill(0xc0392b);
          pest.circle(-3, -3, 2).fill(0x2b2b2b);
          pest.circle(3, -3, 2).fill(0x2b2b2b);
          pest.position.set(bw - 26, 44);
          c.addChild(pest);
        }
        if (bed.bee) {
          const bee = new Graphics();
          bee.ellipse(-4, 0, 5, 3.5).fill({ color: 0xffffff, alpha: 0.8 });
          bee.ellipse(4, 0, 5, 3.5).fill({ color: 0xffffff, alpha: 0.8 });
          bee.circle(0, 1, 4).fill(0xf2b134);
          bee.position.set(24, 46);
          c.addChild(bee);
        }
      } else {
        const empty = text('empty bed', 13, 0xffffff, '400');
        empty.alpha = 0.55;
        empty.anchor.set(0.5, 0);
        empty.position.set(bw / 2, 12);
        c.addChild(empty);
        const plus = text('+ plant', 13, 0xffe9c8);
        plus.anchor.set(0.5, 0);
        plus.position.set(bw / 2, bh / 2 + 8);
        c.addChild(plus);
      }
      // Hover highlight: a gold outline toggled on the live container.
      // Never rebuild the layer from a hover handler: the event system is
      // tracking this container, and destroying it mid-event drops the click.
      const highlight = new Graphics();
      highlight.roundRect(0, 0, bw, bh, 12).stroke({ width: 4, color: GOLD });
      highlight.visible = this.hoverBed === i;
      c.addChild(highlight);
      this.bedHighlights.push(highlight);
      c.eventMode = 'static';
      c.cursor = 'pointer';
      c.hitArea = new Rectangle(0, 0, bw, bh);
      c.on('pointertap', (e) => {
        if (bed.pest) { this.hooks.onBed?.(i, 'pest'); return; }
        this.hooks.onBed?.(i, w.tool);
        if (w.tool === 'water') this.sprayWater(x + bw / 2, y + 30);
      });
      c.on('pointerover', () => {
        this.hoverBed = i;
        if (this.bedHighlights[i]) this.bedHighlights[i].visible = true;
      });
      c.on('pointerout', () => {
        this.hoverBed = -1;
        if (this.bedHighlights[i]) this.bedHighlights[i].visible = false;
      });
      this.bedLayer.addChild(c);
    });
    // Season tint over the garden: a whisper of the season's colour.
    const tint = new Graphics();
    tint.roundRect(LAYOUT.garden.x - 6, LAYOUT.garden.y - 6, LAYOUT.garden.w + 12, LAYOUT.garden.h + 12, 16)
      .fill({ color: SEASON_COLORS[seasonOf(w.day)], alpha: w.day >= 22 ? 0.10 : 0.05 });
    this.bedLayer.addChild(tint);
  }

  drawBottomBar() {
    const w = this.world;
    this.bottomBar.removeChildren();
    const bar = new Graphics();
    bar.rect(0, VIEW_H - LAYOUT.bottomH, VIEW_W, LAYOUT.bottomH).fill(0xfff3d6);
    bar.rect(0, VIEW_H - LAYOUT.bottomH, VIEW_W, 3).fill(TERRA);
    this.bottomBar.addChild(bar);
    let x = 14;
    for (const id of TOOL_IDS) {
      const tool = TOOLS[id];
      const active = w.tool === id;
      const b = button(`${id === 'plant' ? '🌱' : id === 'water' ? '💧' : id === 'harvest' ? '🧺' : '🗑'} ${tool.name} [${tool.key}]`, 150, 38, active ? TERRA : 0xefe3c8, active ? 0xffffff : BROWN, 14);
      b.position.set(x, VIEW_H - 48);
      b.on('pointertap', () => this.hooks.onTool?.(id));
      this.bottomBar.addChild(b);
      x += 158;
    }
    const hint = text(TOOLS[w.tool].hint, 14, 0x8a6a3b, '400');
    hint.position.set(x + 8, VIEW_H - 38);
    this.bottomBar.addChild(hint);
    const help = button('? Help', 84, 38, 0x5a7a8a, 0xffffff, 14);
    help.position.set(VIEW_W - 96, VIEW_H - 48);
    help.on('pointertap', () => { this.titleOverlay.visible = true; });
    this.bottomBar.addChild(help);
  }

  drawToast() {
    this.toastLayer.removeChildren();
    if (!this.toastText || this.time > this.toastUntil) return;
    const t = text(this.toastText, 15, 0xffffff);
    t.anchor.set(0.5, 0);
    const bg = new Graphics();
    const tw = t.width + 28;
    bg.roundRect(VIEW_W / 2 - tw / 2, VIEW_H - 108, tw, 32, 16).fill({ color: 0x2b1d0a, alpha: 0.87 });
    t.position.set(VIEW_W / 2, VIEW_H - 101);
    this.toastLayer.addChild(bg, t);
  }

  showToast(msg, ms = 2600) {
    this.toastText = msg;
    this.toastUntil = this.time + ms;
    this.drawToast();
  }

  sprayWater(x, y) {
    for (let i = 0; i < 14; i++) {
      const g = new Graphics();
      g.circle(0, 0, 3).fill(0x5aa8e8);
      g.position.set(x + (Math.random() - 0.5) * 40, y - 10);
      this.root.addChild(g);
      this.particles.push({ g, vx: (Math.random() - 0.5) * 30, vy: 90 + Math.random() * 60, life: 500 });
    }
  }

  coinPopup(x, y, label) {
    const t = text(label, 18, 0x8a6a00);
    t.anchor.set(0.5, 0);
    t.position.set(x, y);
    this.root.addChild(t);
    this.popups.push({ t, life: 1200 });
  }

  showFestival(festival) {
    this.festivalTitle.text = festival.won ? '🏆 HARVEST FESTIVAL CHAMPION!' : '🎪 The Harvest Festival';
    this.festivalBody.text = festival.won
      ? `You earned ${festival.score} coins — past the ${FESTIVAL_TARGET}-coin goal!\nThe Golden Trowel is yours. The garden keeps growing.`
      : `You earned ${festival.score} coins of the ${FESTIVAL_TARGET}-coin goal.\nNo matter — the year rolls on, and next season brings new crops.`;
    this.festivalOverlay.visible = true;
  }

  tick(ticker) {
    const dt = Math.min(ticker.deltaMS, 100);
    this.time += dt;
    // Swaying plants.
    for (const plant of this.plantNodes) {
      plant.rotation = Math.sin(this.time / 900 + (plant.userData?.phase ?? 0)) * 0.04;
    }
    // Butterflies wander.
    for (const b of this.butterflies) {
      const u = b.userData;
      b.x = u.baseX + Math.sin(this.time / 1400 + u.phase) * 60;
      b.y = u.baseY + Math.cos(this.time / 1100 + u.phase) * 24;
    }
    // Clouds drift.
    for (const cloud of this.clouds) {
      cloud.x += dt * 0.008;
      if (cloud.x > VIEW_W + 60) cloud.x = -60;
    }
    // Watering can follows the pointer when the water tool is on.
    this.canNode.visible = this.world.tool === 'water' && !this.titleOverlay.visible;
    // Particles fall and fade.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.g.x += (p.vx * dt) / 1000;
      p.g.y += (p.vy * dt) / 1000;
      p.g.alpha = Math.max(0, p.life / 500);
      if (p.life <= 0) { this.root.removeChild(p.g); p.g.destroy(); this.particles.splice(i, 1); }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.t.y -= (dt * 30) / 1000;
      p.t.alpha = Math.max(0, p.life / 1200);
      if (p.life <= 0) { this.root.removeChild(p.t); p.t.destroy(); this.popups.splice(i, 1); }
    }
    if (this.toastText && this.time > this.toastUntil) this.drawToast();
  }
}

export async function createGame(world, sounds, hooks) {
  const app = new Application();
  await app.init({
    width: VIEW_W,
    height: VIEW_H,
    background: 0xf7ead2,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
    resizeTo: window,
  });
  document.getElementById('app').appendChild(app.canvas);
  app.renderer.on('resize', () => {
    // Fixed 1280x720 design scaled to the window: keep the stage centred.
    const scale = Math.min(app.screen.width / VIEW_W, app.screen.height / VIEW_H);
    app.stage.scale.set(scale);
    app.stage.position.set((app.screen.width - VIEW_W * scale) / 2, (app.screen.height - VIEW_H * scale) / 2);
  });
  const renderer = new GardenRenderer(app, world, sounds, hooks);
  return { app, renderer };
}
