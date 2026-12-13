// Tiny WebAudio synth: cast whoosh, splash, bite ding, reel clicks,
// catch fanfare, coin. No audio files, starts on first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.25, 0.05); tone(500, 0.25, 'sine', 0.04, 900); },
  splash() { noise(0.3, 0.12); },
  nibble() { tone(700, 0.08, 'sine', 0.06); },
  bite() { tone(1180, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.07, null, 0.1); },
  hook() { tone(400, 0.15, 'triangle', 0.12, 800); noise(0.2, 0.1); },
  reelTick() { tone(1500, 0.03, 'square', 0.025); },
  snap() { tone(900, 0.2, 'sawtooth', 0.1, 200); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, null, i * 0.09)); },
  coin() { tone(1320, 0.1, 'square', 0.06); tone(1760, 0.2, 'square', 0.06, null, 0.08); },
  denied() { tone(220, 0.2, 'square', 0.07, 180); },
};
