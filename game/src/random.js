// Aurora Skyways — a small seeded random source and the island chain it lays out.
// One job: deterministic world generation, so a seed always builds the same islands.

/** Mulberry32: a tiny seeded generator with a long, even period. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the seeded generator. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of a list with the seeded generator. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/**
 * Lay out the island chain for a seed: each island has a centre, a radius and a
 * peak height, spaced along the course so the runway island is always last.
 */
export function buildIslands(random, count, worldLength) {
  const islands = [];
  for (let index = 0; index < count; index += 1) {
    // The course islands end well before the runway, so no mountain
    // ever stands on the landing strip.
    const along = (index + 0.5) * ((worldLength - 1100) / count);
    islands.push({
      x: randomRange(random, -260, 260),
      z: along + randomRange(random, -90, 90),
      radius: randomRange(random, 90, 210),
      peak: randomRange(random, 90, 320),
      trees: Math.floor(randomRange(random, 6, 18)),
      seed: Math.floor(random() * 100000),
    });
  }
  // The runway island is flat, wide and dead ahead at the end of the course,
  // centred on the strip so the whole runway sits on land.
  islands.push({ x: 0, z: worldLength - 500, radius: 320, peak: 26, trees: 8, seed: 7, runway: true });
  return islands;
}

/** Lay out the drifting clouds for a seed: soft billboards above the sea. */
export function buildClouds(random, count) {
  const clouds = [];
  for (let index = 0; index < count; index += 1) {
    clouds.push({
      x: randomRange(random, -700, 700),
      y: randomRange(random, 420, 900),
      z: randomRange(random, 200, 5200),
      size: randomRange(random, 60, 170),
      drift: randomRange(random, 2, 9),
    });
  }
  return clouds;
}
