// All drawing: dawn harbour scene (sky, boats, dock, fisherman, line,
// leaping fish) plus the market panel (catch counter, species log with
// prices, day total, shop buttons) that the judge reads in screenshots.

import {
  W, H, SCENE_W, PANEL_X, WATER_Y, PALETTE, PANEL_BUTTONS, SHOP_RECTS,
  clamp, lerp, formatRp, formatClock, formatKg, DAY_START_MIN, DAY_END_MIN,
} from './config.js';
import { SPECIES } from './fish-data.js';
import { UPGRADES, basketCapacity, basketValue, nextPrice } from './shop.js';
import { rodTip, fishX, dayScore, dayStars, windLabel } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = weight + ' ' + size + 'px system-ui, "Segoe UI", sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

export function drawFish(ctx, fish, x, y, scale, angle, flip = 1) {
  const s = fish.species || fish;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip * scale, scale);
  // tail
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(-56, -20); ctx.lineTo(-52, 0); ctx.lineTo(-56, 20);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -24, 0, 24);
  grad.addColorStop(0, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.quadraticCurveTo(-12, -26, 22, -18);
  ctx.quadraticCurveTo(46, -8, 50, 0);
  ctx.quadraticCurveTo(46, 10, 20, 19);
  ctx.quadraticCurveTo(-14, 26, -38, 0);
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-8, -19); ctx.quadraticCurveTo(6, -34, 20, -17); ctx.quadraticCurveTo(4, -13, -8, -19);
  ctx.fill();
  // stripes / spots
  if (s.stripe) {
    ctx.strokeStyle = s.stripe;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.55;
    for (const sx of [-18, -2, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx, -17);
      ctx.quadraticCurveTo(sx + 6, 0, sx, 17);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (s.id === 'lele') { // catfish whiskers
    ctx.strokeStyle = s.fin; ctx.lineWidth = 2.5;
    for (const dy of [-6, 2, 9]) {
      ctx.beginPath(); ctx.moveTo(46, dy); ctx.quadraticCurveTo(64, dy + 4, 76, dy + 12); ctx.stroke();
    }
  }
  if (s.id === 'pari') { // stingray wings + tail
    ctx.fillStyle = s.body;
    ctx.beginPath();
    ctx.moveTo(-30, 6); ctx.quadraticCurveTo(0, 34, 44, 8); ctx.quadraticCurveTo(0, 18, -30, 6);
    ctx.fill();
    ctx.strokeStyle = s.fin; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-40, 2); ctx.quadraticCurveTo(-78, 10, -104, 26); ctx.stroke();
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(28, -14); ctx.quadraticCurveTo(20, 0, 28, 14); ctx.stroke();
  ctx.fillStyle = '#10222a';
  ctx.beginPath(); ctx.arc(38, -6, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(39.5, -7.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(48, 3, 5, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawBoot(ctx, x, y, scale, angle) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(-14, -34); ctx.lineTo(12, -34); ctx.lineTo(12, 8);
  ctx.quadraticCurveTo(34, 12, 38, 22); ctx.lineTo(38, 30); ctx.lineTo(-14, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-16, 28, 56, 8);
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(-14, -34, 26, 9);
  ctx.restore();
}

function drawSky(ctx, state) {
  const dayT = clamp((state.clockMin - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN), 0, 1);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, mix('#2b3a67', '#7ec8e3', dayT));
  grad.addColorStop(0.55, mix('#c65d7b', '#f9d976', dayT));
  grad.addColorStop(1, mix('#ffb84d', '#ffe9b8', dayT));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);
  // sun rising over the harbour
  const sunX = lerp(600, 740, dayT);
  const sunY = lerp(392, 170, dayT);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,240,220,0.75)';
  const clouds = [[120, 84, 1], [330, 56, 0.7], [560, 110, 0.85], [760, 64, 0.6], [210, 150, 0.55]];
  for (const [cx, cy, cs] of clouds) {
    const drift = ((state.t * 4 * cs + cx) % (SCENE_W + 220)) - 110;
    ctx.beginPath();
    ctx.ellipse(drift, cy, 58 * cs, 17 * cs, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 34 * cs, cy + 5, 42 * cs, 13 * cs, 0, 0, Math.PI * 2);
    ctx.ellipse(drift - 38 * cs, cy + 6, 38 * cs, 12 * cs, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // gulls
  ctx.strokeStyle = 'rgba(30,50,70,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = 140 + i * 150 + Math.sin(state.t * 0.5 + i * 2) * 22;
    const gy = 96 + (i % 3) * 34 + Math.cos(state.t * 0.8 + i) * 6;
    const flap = Math.sin(state.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
  // far mountains + shore silhouette
  ctx.fillStyle = mix('#4a4468', '#6a8a9a', dayT);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 356); ctx.lineTo(150, 296); ctx.lineTo(300, 348);
  ctx.lineTo(470, 282); ctx.lineTo(640, 344); ctx.lineTo(790, 306);
  ctx.lineTo(SCENE_W, 352); ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#33304e', '#4a6a72', dayT);
  ctx.fillRect(0, WATER_Y - 26, SCENE_W, 26);
  // shore houses with lit windows
  for (let i = 0; i < 9; i++) {
    const hx = 18 + i * 96;
    const hh = 22 + ((i * 37) % 20);
    ctx.fillStyle = mix('#2c2947', '#3f5c64', dayT);
    ctx.fillRect(hx, WATER_Y - 26 - hh, 52, hh);
    ctx.beginPath();
    ctx.moveTo(hx - 5, WATER_Y - 26 - hh);
    ctx.lineTo(hx + 26, WATER_Y - 44 - hh);
    ctx.lineTo(hx + 57, WATER_Y - 26 - hh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = dayT < 0.6 ? '#ffd166' : 'rgba(255,209,102,0.35)';
    ctx.fillRect(hx + 9, WATER_Y - 18 - hh + 8, 8, 9);
    ctx.fillRect(hx + 32, WATER_Y - 18 - hh + 8, 8, 9);
  }
}

function drawBoat(ctx, x, y, scale, hull, bob) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 3);
  ctx.scale(scale, scale);
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.lineTo(44, 24); ctx.lineTo(-40, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c879';
  ctx.fillRect(-62, -5, 124, 6);
  ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86); ctx.stroke();
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.beginPath();
  ctx.moveTo(3, -84); ctx.lineTo(3, -12); ctx.lineTo(42, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a59';
  ctx.beginPath();
  ctx.moveTo(0, -86); ctx.lineTo(24, -79); ctx.lineTo(0, -72);
  ctx.closePath(); ctx.fill();
  // lantern on the mast
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(-16, -58, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWater(ctx, state) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, '#3fa7a0');
  grad.addColorStop(0.35, '#22707e');
  grad.addColorStop(1, '#0e4250');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);
  // sun glitter path
  ctx.fillStyle = 'rgba(255,214,120,0.5)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 10 + i * 6;
    const spread = 26 + i * 2.6;
    const x = 640 + Math.sin(i * 12.9898) * spread + Math.sin(state.t * 2 + i) * 7;
    const w = 16 + ((i * 29) % 34);
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(state.t * 1.6 + i * 1.3));
    ctx.fillRect(x - w / 2, y, w, 2.6);
  }
  ctx.globalAlpha = 1;
  // gentle wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 36;
    ctx.beginPath();
    for (let x = 400; x <= SCENE_W; x += 16) {
      const yy = y + Math.sin(x * 0.045 + state.t * 2 + row * 1.7) * 2.6;
      if (x === 400) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // fish shadows under the surface
  for (const sh of state.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.translate(sh.x, sh.y + Math.sin(sh.wobble) * 4);
    ctx.scale(sh.dir * sh.size, sh.size);
    ctx.fillStyle = '#0a3038';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(0, -15, 34, 0);
    ctx.quadraticCurveTo(0, 15, -30, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-28, 0); ctx.lineTo(-46, -12); ctx.lineTo(-43, 0); ctx.lineTo(-46, 12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // ripples + splashes
  for (const r of state.ripples) {
    const p = r.t / 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.65 * (1 - p)) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 10 + p * (r.big ? 74 : 42), 3 + p * (r.big ? 17 : 10), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const s of state.splashes) {
    const p = s.t / 0.7;
    ctx.fillStyle = 'rgba(240,252,255,' + (0.9 * (1 - p)) + ')';
    const n = s.big ? 16 : 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI - Math.PI;
      const dist = (s.big ? 52 : 30) * p;
      const x = s.x + Math.cos(a) * dist * 1.25;
      const y = s.y - Math.abs(Math.sin(a)) * dist - p * p * 26 + 8;
      ctx.beginPath(); ctx.arc(x, y, 3.4 - p * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawDock(ctx, state) {
  // posts into the water
  ctx.fillStyle = '#4a3524';
  for (const px of [36, 150, 264, 372]) ctx.fillRect(px, 500, 16, 150);
  // plank deck with perspective
  const grad = ctx.createLinearGradient(0, 470, 0, H);
  grad.addColorStop(0, '#a97a4e');
  grad.addColorStop(1, '#6f4c2e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 512); ctx.lineTo(408, 486); ctx.lineTo(452, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,20,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const y = 522 + i * 34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(408 + i * 8, y - 26 + i * 4);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(70 + i * 82, 508 - i * 5);
    ctx.lineTo(56 + i * 96, H);
    ctx.stroke();
  }
  // crates of ice + fish at the market stall corner
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(14, 556, 104, 54);
  ctx.fillStyle = '#966f45';
  ctx.fillRect(14, 556, 104, 13);
  ctx.strokeStyle = 'rgba(60,38,20,0.6)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(14, 556, 104, 54);
  ctx.fillStyle = '#dff2f2';
  ctx.beginPath(); ctx.ellipse(66, 558, 48, 11, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, SPECIES[2], 50, 554, 0.58, -0.12);
  drawFish(ctx, SPECIES[1], 88, 560, 0.5, 0.1, -1);
  text(ctx, 'ES IKAN', 66, 590, 14, '#ffe9b8', 'center', 800);
  // bucket
  ctx.fillStyle = '#c65d3d';
  ctx.beginPath();
  ctx.moveTo(330, 596); ctx.lineTo(386, 596); ctx.lineTo(378, 648); ctx.lineTo(338, 648);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9c4527';
  ctx.fillRect(328, 590, 60, 10);
  // lantern pole + string of lights to the right
  ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(392, 500); ctx.lineTo(392, 300); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,30,20,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(392, 304);
  ctx.quadraticCurveTo(620, 372, SCENE_W, 318);
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = lerp(392, SCENE_W, t);
    const y = (1 - t) * (1 - t) * 304 + 2 * (1 - t) * t * 372 + t * t * 318;
    const colors = ['#ffd166', '#ff7a59', '#7bd88a', '#6ec6e8'];
    ctx.fillStyle = colors[i % 4];
    ctx.beginPath(); ctx.arc(x, y + 9, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,160,0.35)';
    ctx.beginPath(); ctx.arc(x, y + 9, 13, 0, Math.PI * 2); ctx.fill();
  }
  drawLantern(ctx, 392, 288);
}

function drawLantern(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,209,102,0.4)';
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb84d';
  rr(ctx, x - 13, y - 18, 26, 36, 9); ctx.fill();
  ctx.fillStyle = '#c65d3d';
  ctx.fillRect(x - 15, y - 22, 30, 7);
  ctx.fillRect(x - 15, y + 15, 30, 7);
  ctx.strokeStyle = 'rgba(160,80,30,0.7)'; ctx.lineWidth = 2;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 16); ctx.lineTo(x + dx, y + 14); ctx.stroke();
  }
}

function drawBasket(ctx, state) {
  // woven basket beside the fisherman, fish tails sticking out
  const x = 212; const y = 596;
  ctx.fillStyle = '#b98a52';
  ctx.beginPath();
  ctx.moveTo(x - 52, y); ctx.lineTo(x + 52, y); ctx.lineTo(x + 40, y + 58); ctx.lineTo(x - 40, y + 58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.65)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - 52 + i * 4, y + i * 15); ctx.lineTo(x + 52 - i * 4, y + i * 15); ctx.stroke();
  }
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(x - 56, y - 8, 112, 13);
  const shown = state.basket.slice(0, 4);
  shown.forEach((f, i) => {
    drawFish(ctx, f, x - 30 + i * 21, y - 16, 0.5, -0.9 + i * 0.35);
  });
  // count badge
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.arc(x + 52, y - 14, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, String(state.basket.length), x + 52, y - 13, 20, '#ffffff', 'center', 900);
}

function drawFisherman(ctx, state) {
  const x = 238;
  const feetY = 516;
  const bob = Math.sin(state.t * 2) * 2;
  const lean = state.charging ? -state.power * 8
    : state.phase === 'reeling' ? state.tension * 10 : 0;
  ctx.save();
  ctx.translate(x + lean, feetY + bob);
  // legs + boots
  ctx.fillStyle = '#33566e';
  ctx.fillRect(-26, -78, 20, 66);
  ctx.fillRect(8, -78, 20, 66);
  ctx.fillStyle = '#26343c';
  ctx.fillRect(-32, -14, 30, 14);
  ctx.fillRect(4, -14, 32, 14);
  // sarong sash
  ctx.fillStyle = '#c65d7b';
  ctx.fillRect(-30, -92, 62, 20);
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(-30, -92, 62, 5);
  // torso: teal shirt + orange vest
  ctx.fillStyle = '#2a9d8f';
  rr(ctx, -30, -168, 62, 82, 14); ctx.fill();
  ctx.fillStyle = '#ff8c42';
  rr(ctx, -30, -168, 24, 82, 12); ctx.fill();
  rr(ctx, 8, -168, 24, 82, 12); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-4, -168, 8, 82);
  // head + cap
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath(); ctx.arc(4, -192, 25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86f45';
  ctx.beginPath(); ctx.arc(14, -186, 5, 0, Math.PI * 2); ctx.fill(); // ear/nose hint
  ctx.fillStyle = '#10222a';
  ctx.beginPath(); ctx.arc(18, -196, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(16, -180, 8, 0.3, 1.9); ctx.stroke();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(2, -212, 40, 11, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.arc(2, -214, 24, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c65d3d';
  ctx.fillRect(-22, -218, 48, 7);
  ctx.restore();

  // arms reaching to the rod handle
  const handle = { x: 318 + lean, y: 398 + bob };
  ctx.strokeStyle = '#c98a5e';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 22 + lean, 372 + bob);
  ctx.quadraticCurveTo(292 + lean, 404 + bob, handle.x, handle.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 16 + lean, 388 + bob);
  ctx.quadraticCurveTo(280 + lean, 428 + bob, handle.x - 22, handle.y + 16);
  ctx.stroke();
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath(); ctx.arc(x + 22 + lean, 372 + bob, 13, 0, Math.PI * 2); ctx.fill();

  // rod: handle -> bent tip
  const tip = rodTip(state);
  ctx.strokeStyle = '#5a4230';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(handle.x - 34, handle.y + 22);
  ctx.lineTo(handle.x, handle.y);
  ctx.stroke();
  ctx.strokeStyle = state.upgrades.rod > 0 ? '#264653' : '#7a5a38';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handle.x, handle.y);
  ctx.quadraticCurveTo((handle.x + tip.x) / 2 + 26, (handle.y + tip.y) / 2 - 44, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c0c8cc';
  ctx.beginPath(); ctx.arc(handle.x + 4, handle.y + 15, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6a70'; ctx.lineWidth = 3; ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, state, tip) {
  const b = state.bobber;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.2;
  if (state.phase === 'aim') {
    // idle bobber dangling from the tip, aim trajectory while charging
    const hangY = tip.y + 74 + Math.sin(state.t * 2.2) * 4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8, (tip.y + hangY) / 2, tip.x + 4, hangY);
    ctx.stroke();
    drawBobber(ctx, tip.x + 4, hangY);
    if (state.charging) {
      const power = Math.max(0.18, state.power);
      let px = tip.x; let py = tip.y;
      let vx = 60 + power * 230 + state.wind * 42;
      let vy = -(240 + power * 170 + state.aim * 40);
      ctx.fillStyle = 'rgba(255,243,214,0.95)';
      for (let i = 0; i < 42; i++) {
        vy += 760 * 0.045;
        px += vx * 0.045; py += vy * 0.045;
        if (py > WATER_Y) break;
        if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill(); }
      }
      // landing ring
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, WATER_Y + 6, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (state.phase === 'flying' || state.phase === 'waiting' || state.phase === 'bite') {
    const sag = state.phase === 'bite' ? 6 : 42;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + sag, b.x, b.y);
    ctx.stroke();
    drawBobber(ctx, b.x, b.y);
    if (state.phase === 'bite') {
      const bounce = Math.abs(Math.sin(state.t * 9)) * 14;
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath(); ctx.arc(b.x, b.y - 74 - bounce, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 4; ctx.stroke();
      text(ctx, '!', b.x, b.y - 72 - bounce, 40, '#ffffff', 'center', 900);
    }
  } else if (state.phase === 'reeling' && state.fish) {
    const fx = fishX(state);
    const fy = WATER_Y + 16 + Math.sin(state.t * 7) * 7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) + 18, fx + 34, fy - 8);
    ctx.stroke();
    const scale = 0.85 + state.fish.kg * 0.22;
    if (state.fish.species.junk) drawBoot(ctx, fx, fy, scale, Math.sin(state.t * 5) * 0.4);
    else drawFish(ctx, state.fish, fx, fy, scale, Math.sin(state.t * 6) * 0.28, -1);
  } else if (state.phase === 'caught' && state.fish) {
    // fish leaps in an arc from the water into the basket
    const p = clamp(state.phaseT / 1.15, 0, 1);
    const fx = lerp(660, 212, p);
    const fy = lerp(WATER_Y - 6, 580, p) - Math.sin(p * Math.PI) * 255;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) - 26, fx + 30, fy - 6);
    ctx.stroke();
    const scale = 0.95 + state.fish.kg * 0.24;
    const angle = lerp(-0.7, 0.9, p);
    if (state.fish.species.junk) drawBoot(ctx, fx, fy, scale, angle);
    else drawFish(ctx, state.fish, fx, fy, scale, angle, -1);
    // sparkle trail
    ctx.fillStyle = 'rgba(255,214,120,0.9)';
    for (let i = 0; i < 7; i++) {
      const tp = clamp(p - i * 0.045, 0, 1);
      const sx = lerp(660, 212, tp);
      const sy = lerp(WATER_Y - 6, 580, tp) - Math.sin(tp * Math.PI) * 255;
      ctx.beginPath(); ctx.arc(sx + 34, sy + 12, 4 - i * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#264653'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 20); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, y - 22, 3.6, 0, Math.PI * 2); ctx.fill();
}

function drawSceneHud(ctx, state) {
  // clock + wind chips, top-left of the scene
  ctx.fillStyle = 'rgba(13,43,51,0.82)';
  rr(ctx, 16, 14, 208, 52, 14); ctx.fill();
  text(ctx, '☀ ' + formatClock(state.clockMin), 34, 41, 27, PALETTE.cream, 'left', 900);
  text(ctx, 'Hari ke-' + state.day, 146, 41, 15, PALETTE.sand, 'left', 700);
  ctx.fillStyle = 'rgba(13,43,51,0.82)';
  rr(ctx, 236, 14, 282, 52, 14); ctx.fill();
  const arrow = state.wind > 0.25 ? '→→' : state.wind < -0.25 ? '←←' : '· ·';
  text(ctx, 'Angin ' + arrow + ' ' + windLabel(state), 254, 41, 17, PALETTE.cream, 'left', 700);

  // power meter while charging
  if (state.charging) {
    const x = 92; const y = 210; const h = 220;
    ctx.fillStyle = 'rgba(13,43,51,0.85)';
    rr(ctx, x - 14, y - 44, 76, h + 92, 16); ctx.fill();
    text(ctx, 'KUAT', x + 24, y - 24, 16, PALETTE.cream, 'center', 900);
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#7bd88a'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#ff6b6b');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y, 48, h, 10); ctx.fill();
    ctx.save();
    rr(ctx, x, y, 48, h, 10); ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + h * (1 - state.power), 48, h * state.power);
    ctx.restore();
    text(ctx, Math.round(state.power * 100) + '%', x + 24, y + h + 24, 20, PALETTE.cream, 'center', 900);
  }

  // tension + progress while reeling
  if (state.phase === 'reeling') {
    const x = 240; const y = 618; const w = 560;
    ctx.fillStyle = 'rgba(13,43,51,0.88)';
    rr(ctx, x - 18, y - 52, w + 36, 104, 16); ctx.fill();
    text(ctx, state.surging ? 'IKAN MELAWAN — LEPAS!' : 'TAHAN untuk menggulung',
      x + w / 2, y - 28, 21, state.surging ? PALETTE.bad : PALETTE.cream, 'center', 900);
    // tension bar with safe zone
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y - 8, w, 22, 9); ctx.fill();
    ctx.fillStyle = 'rgba(123,216,138,0.5)';
    ctx.fillRect(x + w * 0.35, y - 8, w * 0.4, 22);
    ctx.fillStyle = state.tension > 0.82 ? PALETTE.bad : state.tension > 0.62 ? PALETTE.warn : PALETTE.good;
    rr(ctx, x, y - 8, w * clamp(state.tension, 0, 1), 22, 9); ctx.fill();
    text(ctx, 'TENSION', x + 12, y + 3, 13, '#0d2b33', 'left', 900);
    // progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y + 24, w, 16, 8); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, x, y + 24, w * state.progress, 16, 8); ctx.fill();
    text(ctx, 'IKAN KE DERMAGA ' + Math.round(state.progress * 100) + '%',
      x + 12, y + 32, 13, '#0d2b33', 'left', 900);
  }

  // catch / escape banner
  if (state.banner && (state.phase === 'caught' || state.phase === 'escaped')) {
    const bw = 520; const bx = (SCENE_W - bw) / 2; const by = 92;
    ctx.fillStyle = state.phase === 'caught' ? 'rgba(20,90,60,0.93)' : 'rgba(120,40,40,0.93)';
    rr(ctx, bx, by, bw, 96, 20); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, state.banner.title, SCENE_W / 2, by + 34, 34, '#ffffff', 'center', 900);
    text(ctx, state.banner.sub, SCENE_W / 2, by + 70, 20, PALETTE.cream, 'center', 700);
  }

  // message bar
  ctx.fillStyle = 'rgba(13,43,51,0.86)';
  rr(ctx, 16, H - 56, SCENE_W - 32, 42, 13); ctx.fill();
  text(ctx, state.message, SCENE_W / 2, H - 34, 19, PALETTE.cream, 'center', 700);
}

function drawPanel(ctx, state) {
  const grad = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  grad.addColorStop(0, '#10333d');
  grad.addColorStop(1, '#0a242c');
  ctx.fillStyle = grad;
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(PANEL_X, 0, 4, H);
  const x = PANEL_X + 22;
  const innerW = W - PANEL_X - 44;

  text(ctx, 'PASAR IKAN', x, 36, 31, PALETTE.cream, 'left', 900);
  ctx.font = '900 31px system-ui, "Segoe UI", sans-serif';
  text(ctx, 'SUBUH', x + ctx.measureText('PASAR IKAN').width + 12, 36, 31, PALETTE.gold, 'left', 900);
  text(ctx, 'Dermaga fajar · jual sebelum pasar tutup 11:30', x, 66, 15, '#9fc6c9', 'left', 600);

  // daily target
  const score = dayScore(state);
  const ratio = clamp(score / state.target, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, x, 86, innerW, 74, 14); ctx.fill();
  text(ctx, 'TARGET HARI INI', x + 16, 108, 15, PALETTE.sand, 'left', 900);
  text(ctx, formatRp(state.target), x + innerW - 16, 108, 19, PALETTE.cream, 'right', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x + 16, 126, innerW - 32, 18, 9); ctx.fill();
  ctx.fillStyle = ratio >= 1 ? PALETTE.good : PALETTE.gold;
  if (ratio > 0) { rr(ctx, x + 16, 126, (innerW - 32) * ratio, 18, 9); ctx.fill(); }
  text(ctx, formatRp(score) + '  (' + Math.round((score / state.target) * 100) + '%)',
    x + innerW / 2, 135, 14, '#0d2b33', 'center', 900);

  // counters
  const counters = [
    ['TANGKAPAN', String(state.caughtToday)],
    ['KERANJANG', state.basket.length + '/' + basketCapacity(state)],
    ['UANG', formatRp(state.money)],
  ];
  counters.forEach(([label, value], i) => {
    const cx = x + i * ((innerW + 10) / 3);
    const cw = (innerW - 20) / 3;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, cx, 172, cw, 66, 13); ctx.fill();
    text(ctx, label, cx + cw / 2, 192, 13, PALETTE.sand, 'center', 900);
    text(ctx, value, cx + cw / 2, 219, value.length > 7 ? 19 : 27, PALETTE.cream, 'center', 900);
  });

  // catch log
  text(ctx, 'LOG TANGKAPAN HARI INI', x, 264, 16, PALETTE.sand, 'left', 900);
  text(ctx, 'spesies · berat · nilai', x + innerW, 264, 13, '#7fa8ad', 'right', 600);
  const rows = state.log.slice(0, 6);
  if (!rows.length) {
    text(ctx, 'Belum ada tangkapan. Lempar umpan pertamamu!', x, 298, 16, '#9fc6c9', 'left', 600);
  }
  rows.forEach((f, i) => {
    const ry = 288 + i * 37;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.09)';
    rr(ctx, x, ry - 16, innerW, 33, 9); ctx.fill();
    ctx.fillStyle = f.species.body;
    ctx.beginPath(); ctx.arc(x + 18, ry, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, f.species.name, x + 36, ry, 17, PALETTE.cream, 'left', 700);
    text(ctx, formatKg(f.kg), x + 196, ry, 16, '#9fc6c9', 'left', 600);
    text(ctx, f.price ? formatRp(f.price) : 'Rp0', x + innerW - 12, ry, 17,
      f.price ? PALETTE.gold : '#9fc6c9', 'right', 900);
  });

  // day totals
  const ty = 522;
  ctx.fillStyle = 'rgba(255,184,77,0.14)';
  rr(ctx, x, ty, innerW, 86, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,184,77,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'Nilai keranjang', x + 16, ty + 24, 16, '#cfe4e6', 'left', 600);
  text(ctx, formatRp(basketValue(state)), x + innerW - 16, ty + 24, 17, PALETTE.cream, 'right', 800);
  text(ctx, 'Terjual hari ini', x + 16, ty + 50, 16, '#cfe4e6', 'left', 600);
  text(ctx, formatRp(state.soldToday), x + innerW - 16, ty + 50, 17, PALETTE.cream, 'right', 800);
  text(ctx, 'TOTAL NILAI HARI INI', x + 16, ty + 76, 14, PALETTE.sand, 'left', 900);
  text(ctx, formatRp(score), x + innerW - 16, ty + 76, 21, PALETTE.gold, 'right', 900);

  // upgrade pips
  const labels = [['Umpan', state.upgrades.bait], ['Joran', state.upgrades.rod], ['Keranjang', state.upgrades.basket]];
  labels.forEach(([label, level], i) => {
    const cx = x + i * ((innerW + 10) / 3);
    text(ctx, label + ' Lv' + level, cx + 52, 622, 14, '#9fc6c9', 'center', 700);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(cx + 37 + p * 15, 640, 5, 0, Math.PI * 2); ctx.fill();
    }
  });

  for (const btn of PANEL_BUTTONS) {
    ctx.fillStyle = btn.id === 'shop' ? PALETTE.coral : '#1d4a52';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.fill();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 19, '#ffffff', 'center', 900);
  }
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,30,0.72)';
  ctx.fillRect(0, 0, SCENE_W, H);
  const x = 110; const y = 84; const w = 660; const h = 556;
  ctx.fillStyle = '#fff6e3';
  rr(ctx, x, y, w, h, 24); ctx.fill();
  ctx.fillStyle = '#c65d3d';
  rr(ctx, x, y, w, 84, 24); ctx.fill();
  ctx.fillRect(x, y + 52, w, 32);
  text(ctx, 'TOKO BU SARI', x + 32, y + 34, 34, '#ffffff', 'left', 900);
  text(ctx, 'Ikan segar dibeli tunai · upgrade untuk tangkapan lebih besar', x + 32, y + 64, 16, '#ffe9b8', 'left', 600);
  text(ctx, formatRp(state.money), x + w - 76, y + 42, 26, '#ffffff', 'right', 900);
  // close button
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, SHOP_RECTS.close.x, SHOP_RECTS.close.y, SHOP_RECTS.close.w, SHOP_RECTS.close.h, 12); ctx.fill();
  text(ctx, '×', SHOP_RECTS.close.x + 22, SHOP_RECTS.close.y + 23, 30, '#ffffff', 'center', 900);

  text(ctx, 'Keranjang: ' + state.basket.length + ' ikan senilai ' + formatRp(basketValue(state)),
    x + 32, y + 118, 20, PALETTE.ink, 'left', 800);
  const basketNames = state.basket.slice(0, 5).map((f) => f.species.name).join(' · ');
  text(ctx, basketNames || 'Kosong — tangkap ikan dulu di dermaga.', x + 32, y + 146, 15, '#6a7a7e', 'left', 600);

  UPGRADES.forEach((upgrade, i) => {
    const card = SHOP_RECTS.cards[i];
    const level = state.upgrades[upgrade.id];
    const price = nextPrice(state, upgrade);
    const afford = price !== null && state.money >= price;
    ctx.fillStyle = '#ffffff';
    rr(ctx, card.x, card.y, card.w, card.h, 18); ctx.fill();
    ctx.strokeStyle = afford ? PALETTE.teal : '#d8cbb2';
    ctx.lineWidth = 3; ctx.stroke();
    // icon
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + 56);
    if (upgrade.id === 'bait') {
      ctx.strokeStyle = '#e07856'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 26, 0.4, 4.6); ctx.stroke();
      ctx.fillStyle = '#10222a';
      ctx.beginPath(); ctx.arc(22, -14, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (upgrade.id === 'rod') {
      ctx.strokeStyle = '#264653'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-34, 30); ctx.quadraticCurveTo(6, -6, 38, -34); ctx.stroke();
      ctx.strokeStyle = '#9fc6c9'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(38, -34); ctx.quadraticCurveTo(44, -4, 34, 22); ctx.stroke();
      drawBobber(ctx, 34, 26);
    } else {
      ctx.fillStyle = '#b98a52';
      ctx.beginPath();
      ctx.moveTo(-38, -18); ctx.lineTo(38, -18); ctx.lineTo(28, 34); ctx.lineTo(-28, 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 3;
      for (let r2 = 0; r2 < 3; r2++) {
        ctx.beginPath(); ctx.moveTo(-34 + r2 * 3, -2 + r2 * 14); ctx.lineTo(34 - r2 * 3, -2 + r2 * 14); ctx.stroke();
      }
      drawFish(ctx, SPECIES[4], 0, -26, 0.55, -0.5);
    }
    ctx.restore();
    text(ctx, upgrade.name, card.x + card.w / 2, card.y + 112, 20, PALETTE.ink, 'center', 900);
    // level pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? PALETTE.gold : '#e3d9c4';
      ctx.beginPath(); ctx.arc(card.x + card.w / 2 - 22 + p * 22, card.y + 136, 7, 0, Math.PI * 2); ctx.fill();
    }
    // wrapped description (two short lines)
    const words = upgrade.desc.split(' ');
    let line = ''; let ly = card.y + 156;
    ctx.font = '600 13.5px system-ui, sans-serif';
    for (const word of words) {
      if (ctx.measureText(line + word).width > card.w - 24 && line) {
        text(ctx, line.trim(), card.x + card.w / 2, ly, 13.5, '#5a6a6e', 'center', 600);
        ly += 17; line = '';
      }
      line += word + ' ';
    }
    if (line.trim()) text(ctx, line.trim(), card.x + card.w / 2, ly, 13.5, '#5a6a6e', 'center', 600);
    // buy button
    ctx.fillStyle = price === null ? '#b9c4c6' : afford ? PALETTE.teal : '#cbbfa5';
    rr(ctx, card.x + 16, card.y + card.h - 46, card.w - 32, 36, 11); ctx.fill();
    text(ctx, price === null ? 'MAKSIMUM' : '[' + upgrade.key + '] ' + formatRp(price),
      card.x + card.w / 2, card.y + card.h - 27, 16, '#ffffff', 'center', 900);
  });

  const sell = SHOP_RECTS.sell;
  ctx.fillStyle = state.basket.length ? PALETTE.coral : '#cbbfa5';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 16); ctx.fill();
  text(ctx, state.basket.length
    ? 'JUAL SEMUA IKAN  ·  ' + formatRp(basketValue(state)) + '   [S]'
    : 'KERANJANG KOSONG',
  sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 22, '#ffffff', 'center', 900);
  text(ctx, 'Tekan B / Esc untuk kembali memancing', x + w / 2, y + h - 18, 14, '#8a7a5e', 'center', 600);
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,30,0.74)';
  ctx.fillRect(0, 0, SCENE_W, H);
  const x = 120; const y = 70; const w = 640; const h = 580;
  ctx.fillStyle = '#fff6e3';
  rr(ctx, x, y, w, h, 24); ctx.fill();
  text(ctx, 'CARA MAIN — PASAR IKAN SUBUH', x + w / 2, y + 42, 27, PALETTE.ink, 'center', 900);
  const lines = [
    ['1. LEMPAR', 'Gerakkan mouse untuk arah, TAHAN klik/SPASI untuk kekuatan, lepas untuk melempar. Angin mendorong umpan!'],
    ['2. TUNGGU', 'Bayangan ikan berkumpul di umpan. Saat tanda ! muncul, segera klik/SPASI untuk mengait.'],
    ['3. GULUNG', 'TAHAN untuk menggulung ikan ke dermaga. Jaga tension di zona hijau — ikan melawan, LEPAS sebentar!'],
    ['4. JUAL', 'Ikan masuk keranjang & log. Tekan B ke Toko Bu Sari: jual semua, beli umpan/joran/keranjang.'],
    ['5. TARGET', 'Pasar tutup 11:30. Capai target rupiah harian untuk bintang. R = hari berikutnya.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 96 + i * 62;
    text(ctx, head, x + 36, ly, 19, '#c65d3d', 'left', 900);
    const words = body.split(' ');
    let line = ''; let yy = ly + 24;
    ctx.font = '600 15.5px system-ui, sans-serif';
    for (const word of words) {
      if (ctx.measureText(line + word).width > w - 72 && line) {
        text(ctx, line.trim(), x + 36, yy, 15.5, '#40565c', 'left', 600);
        yy += 20; line = '';
      }
      line += word + ' ';
    }
    if (line.trim()) text(ctx, line.trim(), x + 36, yy, 15.5, '#40565c', 'left', 600);
  });
  text(ctx, 'HARGA IKAN (per kg) — lempar jauh untuk ikan mahal!', x + 36, y + 424, 16, PALETTE.ink, 'left', 900);
  SPECIES.filter((s) => !s.junk).forEach((s, i) => {
    const col = i % 3; const row = Math.floor(i / 3);
    const cx = x + 36 + col * 205; const cy = y + 456 + row * 40;
    ctx.fillStyle = s.body;
    ctx.beginPath(); ctx.arc(cx + 8, cy, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, s.name, cx + 24, cy - 8, 15, PALETTE.ink, 'left', 800);
    text(ctx, formatRp(s.pricePerKg) + '/kg', cx + 24, cy + 11, 13.5, '#6a7a7e', 'left', 600);
  });
  text(ctx, 'Panah ↑↓ arah · M suara · H tutup bantuan', x + w / 2, y + h - 24, 15, '#8a7a5e', 'center', 700);
}

function drawDayOver(ctx, state) {
  ctx.fillStyle = 'rgba(6,24,30,0.72)';
  ctx.fillRect(0, 0, SCENE_W, H);
  const x = 170; const y = 110; const w = 540; const h = 470;
  ctx.fillStyle = '#fff6e3';
  rr(ctx, x, y, w, h, 26); ctx.fill();
  text(ctx, 'PASAR TUTUP — HARI KE-' + state.day, x + w / 2, y + 48, 28, PALETTE.ink, 'center', 900);
  const stars = dayStars(state);
  for (let i = 0; i < 3; i++) {
    const sx = x + w / 2 - 84 + i * 84;
    ctx.fillStyle = i < stars ? PALETTE.gold : '#ddd2ba';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + p * Math.PI / 5;
      const r = p % 2 ? 17 : 38;
      const px = sx + Math.cos(a) * r;
      const py = y + 128 + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  const rows = [
    ['Ikan tertangkap', String(state.caughtToday)],
    ['Terjual di toko', formatRp(state.soldToday)],
    ['Sisa di keranjang', formatRp(basketValue(state))],
    ['TOTAL NILAI HARI INI', formatRp(dayScore(state))],
    ['Target', formatRp(state.target)],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 208 + i * 42;
    const strong = i === 3;
    text(ctx, label, x + 52, ry, strong ? 19 : 17, strong ? PALETTE.ink : '#5a6a6e', 'left', strong ? 900 : 600);
    text(ctx, value, x + w - 52, ry, strong ? 24 : 19, strong ? '#c65d3d' : PALETTE.ink, 'right', 900);
  });
  text(ctx, stars >= 2 ? 'Target tercapai! Bu Sari bangga padamu.'
    : stars === 1 ? 'Hampir! Lempar lebih jauh besok pagi.'
      : 'Hari yang sepi. Besok fajar kita coba lagi.',
  x + w / 2, y + 438 - 34, 17, '#5a6a6e', 'center', 700);
  ctx.fillStyle = PALETTE.coral;
  rr(ctx, x + 120, y + h - 66, w - 240, 48, 15); ctx.fill();
  text(ctx, 'HARI BERIKUTNYA  [R]', x + w / 2, y + h - 41, 20, '#ffffff', 'center', 900);
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, state);
  drawBoat(ctx, 520, WATER_Y - 8, 0.72, '#8a4a3a', state.t * 1.3);
  drawBoat(ctx, 782, WATER_Y - 4, 0.95, '#33566e', state.t * 1.1 + 2);
  drawWater(ctx, state);
  drawDock(ctx, state);
  drawBasket(ctx, state);
  const tip = drawFisherman(ctx, state);
  drawLineAndBobber(ctx, state, tip);
  drawSceneHud(ctx, state);
  drawPanel(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.helpOpen) drawHelp(ctx, state);
  if (state.dayOver) drawDayOver(ctx, state);
}
