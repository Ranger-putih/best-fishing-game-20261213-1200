// Keyboard + mouse: hold to cast, click/space to hook, hold to reel,
// B shop, H help, S sell, 1-3 buy, R next day, M mute, arrows aim.

import { W, H, SCENE_W, PANEL_BUTTONS, SHOP_RECTS, clamp } from './config.js';
import {
  pressDown, pressUp, toggleShop, toggleHelp, shopSell, shopBuy, nextDay,
} from './world.js';
import { UPGRADES } from './shop.js';
import { setMuted } from './audio.js';

export function bindInput(canvas, state) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  };
  const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    if (p.x < SCENE_W) state.aim = clamp(1 - p.y / H, 0.1, 1);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    if (state.shopOpen) {
      if (inside(p, SHOP_RECTS.close)) { toggleShop(state); return; }
      if (inside(p, SHOP_RECTS.sell)) { shopSell(state); return; }
      for (let i = 0; i < SHOP_RECTS.cards.length; i++) {
        if (inside(p, SHOP_RECTS.cards[i])) { shopBuy(state, UPGRADES[i].id); return; }
      }
      return;
    }
    if (state.helpOpen) { toggleHelp(state); return; }
    if (state.dayOver) { nextDay(state); return; }
    for (const btn of PANEL_BUTTONS) {
      if (inside(p, btn)) {
        if (btn.id === 'shop') toggleShop(state);
        else toggleHelp(state);
        return;
      }
    }
    if (p.x < SCENE_W) pressDown(state);
  });

  window.addEventListener('pointerup', () => pressUp(state));

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (state.dayOver) nextDay(state);
      else pressDown(state);
    } else if (key === 'b') toggleShop(state);
    else if (key === 'h') toggleHelp(state);
    else if (key === 'escape') { state.shopOpen = false; state.helpOpen = false; }
    else if (key === 's' && state.shopOpen) shopSell(state);
    else if (key === '1' && state.shopOpen) shopBuy(state, 'bait');
    else if (key === '2' && state.shopOpen) shopBuy(state, 'rod');
    else if (key === '3' && state.shopOpen) shopBuy(state, 'basket');
    else if (key === 'r' && state.dayOver) nextDay(state);
    else if (key === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      state.message = state.muted ? 'Suara mati.' : 'Suara hidup.';
    } else if (key === 'arrowup') state.aim = clamp(state.aim + 0.08, 0.1, 1);
    else if (key === 'arrowdown') state.aim = clamp(state.aim - 0.08, 0.1, 1);
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') pressUp(state);
  });
}
