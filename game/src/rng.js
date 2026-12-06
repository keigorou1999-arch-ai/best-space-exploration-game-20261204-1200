// Seeded randomness: the same seed always builds the same sector and the same screenshot scenes.

/** A mulberry32 generator: returns a function giving floats in [0, 1). */
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (rng, low, high) => low + (high - low) * rng();

export const pickOne = (rng, list) => list[Math.floor(rng() * list.length)];

/** Pick a key of `weights` ({ key: weight }) with chance in proportion to its weight. */
export function pickWeighted(rng, weights) {
  const entries = Object.entries(weights);
  let roll = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return key;
  }
  return entries[entries.length - 1][0];
}
