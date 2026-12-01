// Golden Trowel — input.js: one clear job, keyboard controls.
// Mouse and touch go through PixiJS pointer events in render.js; this file
// owns the keys: 1-4 tools, Tab cycles seeds, Space ends the day, M mutes.
import { TOOL_IDS, CROP_IDS } from './config.js';

export function bindKeyboard(world, sounds, hooks) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === ' ') {
      e.preventDefault();
      hooks.onEndDay?.();
      return;
    }
    if (key === 'm') { hooks.onToggleSound?.(); return; }
    if (key === 'tab') {
      e.preventDefault();
      const i = CROP_IDS.indexOf(world.selectedSeed);
      const next = CROP_IDS[(i + 1) % CROP_IDS.length];
      hooks.onSeed?.(next);
      return;
    }
    const toolIndex = ['1', '2', '3', '4'].indexOf(key);
    if (toolIndex >= 0) hooks.onTool?.(TOOL_IDS[toolIndex]);
    if (key === 'h') hooks.onHarvestTool?.();
    if (key === 'escape') hooks.onTool?.('plant');
  });
  window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
}
