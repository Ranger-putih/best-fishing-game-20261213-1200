// Screenshot presets (?shot=cover|cast|reel|shop&seed=26): real game
// states arranged so each render shows the brief in one view — water,
// line, fish on the end of it, counted catch, log/shop with day value.

import { SPECIES } from './fish-data.js';

function entry(id, kg, price, clock) {
  return { species: SPECIES.find((s) => s.id === id), kg, price, clock, zone: 'far' };
}

function richMorning(state) {
  state.clockMin = 6 * 60 + 40;
  state.money = 68500;
  state.soldToday = 42000;
  state.caughtToday = 7;
  state.upgrades = { bait: 1, rod: 1, basket: 0 };
  state.wind = 0.4;
  state.basket = [
    entry('kakap', 2.4, 91000, 390),
    entry('bandeng', 1.3, 28500, 372),
    entry('nila', 0.9, 14500, 358),
    entry('kembung', 0.5, 9000, 344),
    entry('lele', 1.1, 13000, 330),
  ];
  // Basket value is the unsold part; keep the day total believable by
  // logging the two already-sold fish below the basket fish.
  state.log = [
    entry('kakap', 2.4, 91000, 390),
    entry('bandeng', 1.3, 28500, 372),
    entry('nila', 0.9, 14500, 358),
    entry('kembung', 0.5, 9000, 344),
    entry('lele', 1.1, 13000, 330),
    entry('bandeng', 0.8, 17500, 312),
  ];
  state.basket = state.basket.slice(0, 4);
  state.soldToday = 72000;
}

export function applyShot(state, shot) {
  if (!shot) return false;
  richMorning(state);
  state.t = 12.4;
  if (shot === 'cover') {
    // Big kakap leaping on the line toward the basket, banner up.
    state.phase = 'caught';
    state.phaseT = 0.34;
    state.splashes = [{ x: 640, y: 442, t: 0.18, big: true }];
    state.ripples = [{ x: 640, y: 444, t: 0.3, big: true }];
    state.fish = entry('kakap', 2.4, 91000, 400);
    state.banner = {
      title: 'Kakap Merah tertangkap!',
      sub: '2,4 kg  ·  senilai Rp91.000',
      t: 0.4,
    };
    state.message = 'Kakap Merah 2,4 kg masuk keranjang! Jual di TOKO [B] sebelum pasar tutup.';
  } else if (shot === 'cast') {
    state.phase = 'aim';
    state.charging = true;
    state.power = 0.78;
    state.aim = 0.72;
    state.message = 'Tahan… lepas untuk melempar ke zona kakap! Angin mendorong ke laut.';
  } else if (shot === 'reel') {
    state.phase = 'reeling';
    state.phaseT = 3.1;
    state.castX = 790;
    state.fish = entry('kakap', 2.3, 87500, 400);
    state.progress = 0.58;
    state.tension = 0.66;
    state.surging = false;
    state.holding = true;
    state.splashes = [{ x: 622, y: 442, t: 0.15, big: true }];
    state.ripples = [{ x: 622, y: 444, t: 0.25, big: true }];
    state.message = 'Kakap melawan! Jaga tension di zona hijau, lepas saat ia menyentak.';
  } else if (shot === 'shop') {
    state.phase = 'aim';
    state.shopOpen = true;
    state.message = 'Toko Bu Sari: jual keranjang, beli upgrade.';
  } else {
    return false;
  }
  return true;
}
