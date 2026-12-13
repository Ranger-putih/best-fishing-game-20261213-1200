// Pasar Ikan Subuh — boot, canvas scaling, main loop.
// ?shot=cover|cast|reel|shop&seed=N renders a frozen screenshot state.

import { W, H } from './config.js';
import { createState, update } from './world.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 26);
const state = createState(seed);
const frozen = applyShot(state, params.get('shot'));

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

if (!frozen) bindInput(canvas, state);

let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) update(state, dt);
  render(ctx, state);
  if (state.status && state.status !== lastStatus) {
    lastStatus = state.status;
    status.textContent = state.status;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
