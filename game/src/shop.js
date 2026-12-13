// The market stall: sell the basket, upgrade bait / rod / basket.
// Money and upgrades survive into the next day; the basket does not.

export const UPGRADES = [
  {
    id: 'bait', name: 'Umpan Udang', key: '1',
    desc: 'Ikan mahal lebih sering datang.',
    prices: [25000, 60000, 120000],
  },
  {
    id: 'rod', name: 'Joran Karbon', key: '2',
    desc: 'Tali kuat, gulung lebih cepat.',
    prices: [30000, 75000, 150000],
  },
  {
    id: 'basket', name: 'Keranjang Besar', key: '3',
    desc: 'Muat lebih banyak ikan.',
    prices: [20000, 50000, 100000],
  },
];

export const BASKET_CAPACITY = [6, 9, 13, 18];

export function basketCapacity(state) {
  return BASKET_CAPACITY[state.upgrades.basket];
}

export function basketValue(state) {
  return state.basket.reduce((sum, f) => sum + f.price, 0);
}

export function sellBasket(state) {
  const value = basketValue(state);
  const count = state.basket.length;
  state.money += value;
  state.soldToday += value;
  state.basket = [];
  return { value, count };
}

export function nextPrice(state, upgrade) {
  const level = state.upgrades[upgrade.id];
  return level >= upgrade.prices.length ? null : upgrade.prices[level];
}

export function buyUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return { ok: false, reason: 'unknown' };
  const price = nextPrice(state, upgrade);
  if (price === null) return { ok: false, reason: 'max' };
  if (state.money < price) return { ok: false, reason: 'money', price };
  state.money -= price;
  state.upgrades[id] += 1;
  return { ok: true, price, level: state.upgrades[id], name: upgrade.name };
}
