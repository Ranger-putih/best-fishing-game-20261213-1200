// Pasar Ikan Subuh — shared constants, palette and tiny helpers.
// The whole game is drawn on one 1280x720 canvas: harbour scene on the
// left 880px, market log / shop panel on the right 400px.

export const W = 1280;
export const H = 720;
export const SCENE_W = 880;
export const PANEL_X = 880;
export const WATER_Y = 438;
export const DOCK_Y = 518;

export const DAY_START_MIN = 4 * 60 + 30; // 04:30, first light
export const DAY_END_MIN = 11 * 60 + 30; // 11:30, market closes
export const DAY_TARGET_RP = 250000;

export const PALETTE = {
  ink: '#12303a',
  panel: '#0d2b33',
  panelEdge: '#1d4a52',
  cream: '#fff3d6',
  sand: '#f2c879',
  gold: '#ffb84d',
  coral: '#ff7a59',
  teal: '#2a9d8f',
  seaDeep: '#14606e',
  seaLight: '#3fa7a0',
  good: '#7bd88a',
  warn: '#ffd166',
  bad: '#ff6b6b',
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function formatRp(n) {
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatClock(min) {
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function formatKg(kg) {
  return kg.toFixed(1).replace('.', ',') + ' kg';
}

// Small deterministic RNG so ?seed= screenshots render the same scene.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Clickable rectangles, shared by render.js (drawing) and input.js (hits).
export const PANEL_BUTTONS = [
  { id: 'shop', label: 'TOKO  [B]', x: 896, y: 648, w: 172, h: 48 },
  { id: 'help', label: 'BANTUAN  [H]', x: 1080, y: 648, w: 184, h: 48 },
];

export const SHOP_RECTS = {
  sell: { x: 210, y: 548, w: 460, h: 54 },
  cards: [
    { x: 150, y: 300, w: 180, h: 220 },
    { x: 350, y: 300, w: 180, h: 220 },
    { x: 550, y: 300, w: 180, h: 220 },
  ],
  close: { x: 700, y: 108, w: 44, h: 44 },
};
