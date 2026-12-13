// Game state and the fishing loop:
// aim -> charge cast (wind matters) -> bobber flies -> fish shadows
// gather -> nibble, nibble, BITE -> hook in time -> tension reel
// minigame -> fish leaps into the basket -> log, shop, next cast.
// The clock runs 04:30 -> 11:30; beat the daily rupiah target.

import {
  DAY_START_MIN, DAY_END_MIN, DAY_TARGET_RP, WATER_Y, clamp, makeRng,
} from './config.js';
import { pickFish, zoneForCast } from './fish-data.js';
import { basketCapacity, basketValue, sellBasket, buyUpgrade } from './shop.js';
import { sfx } from './audio.js';

export function createState(seed = 26) {
  const state = {
    rng: makeRng(seed),
    t: 0,
    phase: 'aim', // aim | flying | waiting | bite | reeling | caught | escaped
    phaseT: 0,
    clockMin: DAY_START_MIN,
    day: 1,
    target: DAY_TARGET_RP,
    money: 15000,
    soldToday: 0,
    caughtToday: 0,
    basket: [],
    log: [], // newest first: {species, kg, price, clock}
    upgrades: { bait: 0, rod: 0, basket: 0 },
    wind: 0, // -1..1, pushes the cast
    aim: 0.55, // 0..1 mouse height
    charging: false,
    power: 0,
    powerDir: 1,
    bobber: { x: 470, y: 300, vx: 0, vy: 0 },
    castX: 620,
    shadows: [], // fish silhouettes under the water
    waitT: 0,
    nibbleT: 0,
    biteT: 0,
    fish: null, // current hooked / caught fish
    tension: 0,
    progress: 0,
    surgeT: 0,
    surging: false,
    holding: false,
    reelTickT: 0,
    splashes: [],
    ripples: [],
    message: 'Tahan klik / SPASI untuk lempar umpan sejauh mungkin!',
    banner: null, // {title, sub, t}
    shopOpen: false,
    helpOpen: false,
    dayOver: false,
    muted: false,
    status: '',
  };
  newWind(state);
  spawnShadows(state);
  return state;
}

function newWind(state) {
  state.wind = Math.round((state.rng() * 2 - 1) * 10) / 10;
}

function spawnShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 7; i++) {
    state.shadows.push({
      x: 430 + state.rng() * 420,
      y: WATER_Y + 46 + state.rng() * 150,
      dir: state.rng() < 0.5 ? -1 : 1,
      speed: 14 + state.rng() * 26,
      size: 0.7 + state.rng() * 0.9,
      wobble: state.rng() * Math.PI * 2,
    });
  }
}

function say(state, text) {
  state.message = text;
  state.status = text;
}

function splash(state, x, y, big = false) {
  state.splashes.push({ x, y, t: 0, big });
  state.ripples.push({ x, y: WATER_Y + 6, t: 0, big });
}

export function rodTip(state) {
  // Rod bends with charge / tension; render and line physics share this.
  let bend = 0;
  if (state.charging) bend = state.power * 46;
  if (state.phase === 'reeling') bend = 30 + state.tension * 70;
  if (state.phase === 'caught') bend = 55;
  if (state.phase === 'bite') bend = 38;
  return { x: 452 - bend * 0.55, y: 268 + bend * 0.75 };
}

export function pressDown(state) {
  if (state.dayOver || state.shopOpen || state.helpOpen) return;
  state.holding = true;
  if (state.phase === 'aim') {
    if (state.basket.length >= basketCapacity(state)) {
      say(state, 'Keranjang penuh! Jual dulu di TOKO [B].');
      sfx.denied();
      return;
    }
    state.charging = true;
    state.power = 0;
    state.powerDir = 1;
  } else if (state.phase === 'bite') {
    hookFish(state);
  }
}

export function pressUp(state) {
  state.holding = false;
  if (state.phase === 'aim' && state.charging) {
    state.charging = false;
    castLine(state);
  }
}

function castLine(state) {
  const tip = rodTip(state);
  const power = Math.max(0.18, state.power);
  state.bobber = {
    x: tip.x, y: tip.y,
    vx: 60 + power * 230 + state.wind * 42,
    vy: -(240 + power * 170 + state.aim * 40),
  };
  state.phase = 'flying';
  state.phaseT = 0;
  state.clockMin += 12;
  sfx.cast();
  say(state, 'Umpan meluncur… angin ' + windLabel(state) + '.');
}

export function windLabel(state) {
  if (state.wind > 0.25) return 'mendorong ke laut';
  if (state.wind < -0.25) return 'menahan ke dermaga';
  return 'tenang';
}

function landBobber(state) {
  state.bobber.y = WATER_Y + 4;
  state.castX = clamp(state.bobber.x, 430, 855);
  state.bobber.x = state.castX;
  state.phase = 'waiting';
  state.phaseT = 0;
  const bait = state.upgrades.bait;
  state.waitT = 2.6 + state.rng() * 3.4 - bait * 0.45;
  state.nibbleT = 1 + state.rng() * 1.4;
  splash(state, state.castX, WATER_Y + 4);
  sfx.splash();
  const zone = zoneForCast(state.castX);
  say(state, zone === 'far'
    ? 'Jauh! Di sini kakap & pari berkeliaran… tunggu tanda !'
    : zone === 'mid'
      ? 'Umpan di tengah. Bandeng mengintai… tunggu tanda !'
      : 'Dekat dermaga. Lele & nila berkumpul… tunggu tanda !');
}

function hookFish(state) {
  state.fish = pickFish(state.castX, state.upgrades.bait, state.rng);
  state.phase = 'reeling';
  state.phaseT = 0;
  state.tension = 0.35;
  state.progress = 0.08;
  state.surgeT = 1.4 + state.rng() * 1.2;
  state.surging = false;
  splash(state, state.castX, WATER_Y + 4, true);
  sfx.hook();
  say(state, 'Kena! Tahan untuk menggulung, lepas saat ikan melawan!');
}

function finishCatch(state) {
  const fish = state.fish;
  state.phase = 'caught';
  state.phaseT = 0;
  state.caughtToday += 1;
  state.clockMin += 18;
  if (!fish.species.junk) state.basket.push(fish);
  state.log.unshift({ ...fish, clock: state.clockMin });
  state.banner = {
    title: fish.species.junk ? 'Dapat Sepatu Boot!' : fish.species.name + ' tertangkap!',
    sub: fish.species.junk
      ? fish.species.note
      : fish.kg.toFixed(1).replace('.', ',') + ' kg  ·  senilai Rp' +
        fish.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    t: 0,
  };
  splash(state, 560, WATER_Y + 4, true);
  sfx.caught();
  say(state, state.banner.title + ' ' + state.banner.sub);
}

function escapeFish(state, snapped) {
  state.phase = 'escaped';
  state.phaseT = 0;
  state.clockMin += 12;
  state.banner = {
    title: snapped ? 'Tali putus!' : 'Ikan lepas!',
    sub: snapped ? 'Tension terlalu tinggi. Lepas gulungan saat ikan melawan.' : 'Hampir saja… coba lagi.',
    t: 0,
  };
  sfx.snap();
  say(state, state.banner.title + ' ' + state.banner.sub);
}

function endPhaseToAim(state) {
  state.fish = null;
  state.tension = 0;
  state.progress = 0;
  if (state.clockMin >= DAY_END_MIN) {
    state.dayOver = true;
    state.phase = 'aim';
    say(state, 'Pasar tutup! Lihat hasil hari ini, tekan R untuk hari berikutnya.');
    return;
  }
  state.phase = 'aim';
  state.phaseT = 0;
  newWind(state);
  spawnShadows(state);
  say(state, 'Lempar lagi! Target hari ini belum tentu tercapai…');
}

export function toggleShop(state) {
  if (state.dayOver) return;
  state.shopOpen = !state.shopOpen;
  state.helpOpen = false;
  if (state.shopOpen) say(state, 'Toko Bu Sari: jual keranjang, beli upgrade.');
}

export function toggleHelp(state) {
  state.helpOpen = !state.helpOpen;
  state.shopOpen = false;
}

export function shopSell(state) {
  if (!state.basket.length) { sfx.denied(); say(state, 'Keranjang kosong, belum ada yang dijual.'); return; }
  const { value, count } = sellBasket(state);
  sfx.coin();
  say(state, count + ' ikan terjual! Bu Sari membayar Rp' +
    value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '.');
}

export function shopBuy(state, id) {
  const result = buyUpgrade(state, id);
  if (result.ok) {
    sfx.coin();
    say(state, result.name + ' naik ke level ' + result.level + '!');
  } else if (result.reason === 'max') {
    sfx.denied(); say(state, 'Sudah level maksimum.');
  } else {
    sfx.denied(); say(state, 'Uang belum cukup. Tangkap & jual ikan dulu.');
  }
}

export function nextDay(state) {
  // Keep money + upgrades, reset the day. Target grows a little.
  const keep = {
    money: state.money, upgrades: state.upgrades,
    day: state.day + 1, target: Math.round(state.target * 1.25 / 5000) * 5000,
    rng: state.rng, muted: state.muted,
  };
  Object.assign(state, createState(26 + keep.day * 7));
  state.money = keep.money;
  state.upgrades = keep.upgrades;
  state.day = keep.day;
  state.target = keep.target;
  state.rng = keep.rng;
  state.muted = keep.muted;
  newWind(state);
  say(state, 'Hari ke-' + state.day + ' di Pasar Ikan Subuh. Target naik!');
}

export function dayScore(state) {
  return state.soldToday + basketValue(state);
}

export function dayStars(state) {
  const ratio = dayScore(state) / state.target;
  if (ratio >= 1.4) return 3;
  if (ratio >= 1) return 2;
  if (ratio >= 0.55) return 1;
  return 0;
}

export function update(state, dt) {
  state.t += dt;
  state.phaseT += dt;
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t > 3.2) state.banner = null;
  }
  for (const s of state.splashes) s.t += dt;
  state.splashes = state.splashes.filter((s) => s.t < 0.7);
  for (const r of state.ripples) r.t += dt;
  state.ripples = state.ripples.filter((r) => r.t < 1.6);

  // Fish shadows drift, and gather under the bobber while waiting.
  for (const sh of state.shadows) {
    sh.wobble += dt * 3;
    if (state.phase === 'waiting' || state.phase === 'bite') {
      const dx = state.castX - sh.x;
      sh.x += clamp(dx, -1, 1) * Math.min(Math.abs(dx), dt * 42);
      sh.dir = dx >= 0 ? 1 : -1;
    } else {
      sh.x += sh.dir * sh.speed * dt;
      if (sh.x < 415) sh.dir = 1;
      if (sh.x > 862) sh.dir = -1;
    }
  }

  if (state.shopOpen || state.helpOpen || state.dayOver) return;

  if (state.phase === 'aim' && state.charging) {
    state.power += state.powerDir * dt * 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }

  if (state.phase === 'flying') {
    const b = state.bobber;
    b.vy += 760 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= WATER_Y + 4 && b.vy > 0) landBobber(state);
  }

  if (state.phase === 'waiting') {
    state.bobber.y = WATER_Y + 4 + Math.sin(state.t * 2.4) * 2.5;
    state.nibbleT -= dt;
    if (state.nibbleT <= 0) {
      state.nibbleT = 0.9 + state.rng() * 1.3;
      state.bobber.y += 7;
      state.ripples.push({ x: state.castX, y: WATER_Y + 6, t: 0, big: false });
      sfx.nibble();
    }
    state.waitT -= dt;
    if (state.waitT <= 0) {
      state.phase = 'bite';
      state.phaseT = 0;
      state.biteT = 0.95;
      splash(state, state.castX, WATER_Y + 4, true);
      sfx.bite();
      say(state, 'IKAN MAKAN UMPAN! Tekan SPASI / klik SEKARANG!');
    }
  }

  if (state.phase === 'bite') {
    state.bobber.y = WATER_Y + 13 + Math.sin(state.t * 26) * 3;
    state.biteT -= dt;
    if (state.biteT <= 0) {
      state.phase = 'waiting';
      state.phaseT = 0;
      state.waitT = 1.6 + state.rng() * 2.2;
      state.nibbleT = 0.8;
      say(state, 'Terlambat! Ikan kabur… tunggu gigitan berikutnya.');
    }
  }

  if (state.phase === 'reeling' && state.fish) {
    const rod = state.upgrades.rod;
    const fight = state.fish.species.fight;
    state.surgeT -= dt;
    if (state.surgeT <= 0) {
      state.surging = !state.surging;
      state.surgeT = state.surging ? 0.65 + state.rng() * 0.4 : 1.3 + state.rng() * 1.3;
      if (state.surging) splash(state, fishX(state), WATER_Y + 4, true);
    }
    if (state.holding) {
      state.progress += dt * (0.16 + rod * 0.035) * (state.surging ? 0.35 : 1);
      state.tension += dt * (0.34 + fight * 0.3) * (state.surging ? 1.9 : 1) / (1 + rod * 0.22);
      state.reelTickT -= dt;
      if (state.reelTickT <= 0) { state.reelTickT = 0.09; sfx.reelTick(); }
    } else {
      state.tension -= dt * 0.85;
      state.progress -= dt * (state.surging ? 0.055 * fight : 0.012);
    }
    state.tension = clamp(state.tension, 0, 1.15);
    state.progress = clamp(state.progress, 0, 1);
    if (Math.random() < dt * 2.2) splash(state, fishX(state), WATER_Y + 4);
    if (state.tension >= 1) escapeFish(state, true);
    else if (state.progress >= 1) finishCatch(state);
    else if (state.progress <= 0 && state.phaseT > 4) escapeFish(state, false);
  }

  if ((state.phase === 'caught' || state.phase === 'escaped') && state.phaseT > 2.4) {
    endPhaseToAim(state);
  }
}

// Where the hooked fish is on screen: far when progress is low.
export function fishX(state) {
  return clamp(state.castX - state.progress * (state.castX - 500), 480, 855);
}
