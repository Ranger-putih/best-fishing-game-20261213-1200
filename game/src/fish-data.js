// Fish species of the dawn harbour. Cast distance decides the pool:
// near the dock you get catfish and the odd boot, far out the big money
// (kakap, pari) lives — but those fight much harder on the line.

export const SPECIES = [
  {
    id: 'lele', name: 'Lele Dumbo', zone: 'near', weight: [0.4, 1.6],
    pricePerKg: 12000, fight: 0.35, rarity: 30,
    body: '#5b6b73', belly: '#a8b6ba', fin: '#3d4a50', stripe: null,
    note: 'Kumis panjang, jinak di keranjang.',
  },
  {
    id: 'nila', name: 'Nila Merah', zone: 'near', weight: [0.3, 1.2],
    pricePerKg: 16000, fight: 0.45, rarity: 30,
    body: '#e07856', belly: '#f6c39a', fin: '#b34a2e', stripe: '#c85a3a',
    note: 'Laris untuk warteg pagi.',
  },
  {
    id: 'bandeng', name: 'Bandeng', zone: 'mid', weight: [0.5, 1.8],
    pricePerKg: 22000, fight: 0.6, rarity: 26,
    body: '#9fc6c9', belly: '#e8f4f2', fin: '#5e8f96', stripe: '#7fb0b5',
    note: 'Perak berkilau, duri di mana-mana.',
  },
  {
    id: 'kembung', name: 'Kembung', zone: 'mid', weight: [0.2, 0.7],
    pricePerKg: 18000, fight: 0.5, rarity: 22,
    body: '#4a7fa5', belly: '#d9e8ee', fin: '#2f5a78', stripe: '#33566e',
    note: 'Kecil-kecil cabe rawit.',
  },
  {
    id: 'kakap', name: 'Kakap Merah', zone: 'far', weight: [0.8, 2.6],
    pricePerKg: 38000, fight: 0.95, rarity: 10,
    body: '#d94f3d', belly: '#f2a18e', fin: '#a83224', stripe: '#b83a2a',
    note: 'Bintang pasar subuh.',
  },
  {
    id: 'pari', name: 'Pari Kembang', zone: 'far', weight: [1.2, 3.6],
    pricePerKg: 30000, fight: 1.2, rarity: 3,
    body: '#7a6a8a', belly: '#cfc4d8', fin: '#574a66', stripe: '#f2c879',
    note: 'Langka! Ekornya jangan dipegang.',
  },
  {
    id: 'boot', name: 'Sepatu Boot', zone: 'near', weight: [0.8, 0.8],
    pricePerKg: 0, fight: 0.15, rarity: 6, junk: true,
    body: '#6b4a2f', belly: '#8a6544', fin: '#4a3220', stripe: null,
    note: 'Sebelah saja. Pasangannya entah di mana.',
  },
];

export function zoneForCast(castX) {
  // castX is the bobber landing x inside the 880px scene.
  if (castX < 560) return 'near';
  if (castX < 720) return 'mid';
  return 'far';
}

export function pickFish(castX, baitLevel, rng) {
  const zone = zoneForCast(castX);
  const pool = SPECIES.filter((s) => {
    if (s.zone === zone) return true;
    // Neighbouring zones leak in a little, far fish never come to the dock.
    if (zone === 'mid' && s.zone === 'near' && !s.junk) return true;
    if (zone === 'far' && s.zone === 'mid') return true;
    return false;
  });
  let total = 0;
  const weights = pool.map((s) => {
    let w = s.rarity;
    if (s.junk) w = Math.max(1, w - baitLevel * 2);
    if (s.pricePerKg >= 30000) w += baitLevel * 4; // good bait, big fish
    total += w;
    return w;
  });
  let roll = rng() * total;
  let species = pool[0];
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = pool[i]; break; }
  }
  const [lo, hi] = species.weight;
  const kg = lo + rng() * (hi - lo);
  const price = species.junk ? 0 : Math.round((kg * species.pricePerKg) / 500) * 500;
  return { species, kg, price, zone };
}
