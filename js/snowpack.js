import { COLS, CAPACITY, ICE, REPOSE } from './config.js';
import { randRange, clamp } from './utils.js';
import { game, cell, snow, floor, floorMax, boxW, chunks } from './state.js';

// The snow itself: a height field that piles up, slides and spills.
export const heightAt = (x) => snow[clamp((x / cell) | 0, 0, COLS - 1)];
export function deposit(x, m, minSpread = 2) {
  // m is an area in px²
  const s = Math.max(minSpread, Math.round((Math.sqrt(m) * 0.5) / cell) + 1),
    i0 = Math.round(x / cell);
  let sum = 0;
  for (let k = -s; k <= s; k++) sum += s + 1 - Math.abs(k);
  for (let k = -s; k <= s; k++) {
    const i = clamp(i0 + k, 0, COLS - 1);
    snow[i] += (m * (s + 1 - Math.abs(k))) / sum / cell;
  }
}
const edge = [0, 0];
export function spill(side, m, v = 40) {
  edge[side] += m;
  while (edge[side] > 45) {
    edge[side] -= 45;
    chunks.push({
      x: side ? boxW + randRange(2, 8) : -randRange(2, 8),
      y: -randRange(0, snow[side ? COLS - 1 : 0]),
      vx: (side ? 1 : -1) * randRange(0.4, 1.3) * v,
      vy: randRange(-40, 20),
      m: 45,
    });
  }
}
// The plow blade holds snow back: nothing slides between columns `wall` and `wall + 1`.
let wall = -1;
export const setWall = (i) => (wall = i);

// Wide strides let big piles avalanche quickly, the last passes smooth the surface.
const STRIDES = [9, 5, 3, 2, 1, 1, 1];
export function relax() {
  for (const s of STRIDES) {
    const lim = cell * REPOSE * s;
    for (let i = 0; i < COLS - s; i++) {
      if (wall >= i && wall < i + s) continue;
      const d = snow[i] - snow[i + s];
      if (Math.abs(d) <= lim) continue;
      const f = (d - Math.sign(d) * lim) * 0.23;
      snow[i] -= f;
      snow[i + s] += f;
    }
  }
  for (const [s, i] of [
    [0, 0],
    [1, COLS - 1],
  ])
    if (snow[i] > 9) {
      const f = (snow[i] - 9) * 0.2;
      snow[i] -= f;
      spill(s, f * cell);
    }
  for (let i = 0; i < floor.length - 1; i++) {
    const d = floor[i] - floor[i + 1];
    if (Math.abs(d) > 3.5) {
      const f = (d - Math.sign(d) * 3.5) * 0.25;
      floor[i] -= f;
      floor[i + 1] += f;
    }
  }
  for (let i = 0; i < floor.length; i++) if (floor[i] > 14) floor[i] -= (floor[i] - 14) * 0.0007;
}
// Pushes snow in front of a blade. Grains roll down the heap, so it grows as a wedge. Returns what
// fell off the edge and what was too much for a blade of the given height.
export function pushHeap(from, dir, area, height) {
  let off = 0,
    over = 0;
  const grain = cell * 1.5,
    lim = cell * REPOSE;
  for (; area > 0; area -= grain) {
    const q = Math.min(area, grain);
    let i = from;
    if (i >= 0 && i < COLS && snow[i] >= height) {
      over += q;
      continue;
    }
    while (
      i >= 0 &&
      i < COLS &&
      (i + dir < 0 || i + dir >= COLS ? snow[i] > 6 : snow[i] - snow[i + dir] > lim)
    )
      i += dir;
    if (i < 0 || i >= COLS) off += q;
    else snow[i] += q / cell;
  }
  return { off, over };
}
export const totalLoad = () => {
  let m = 0;
  for (const h of snow) m += h;
  return (
    (m / COLS / CAPACITY) * (game.rules.wet || 1) +
    game.men.filter((o) => o.land).length * 0.07 +
    game.ice.length * ICE.load +
    game.p.load / (boxW * CAPACITY)
  );
};
export function floorAt(x) {
  return floor[clamp((x / 6) | 0, 0, floor.length - 1)];
}
export function depositFloor(x, m) {
  const i = clamp((x / 6) | 0, 0, floor.length - 1);
  if (floor[i] < floorMax) floor[i] = Math.min(floorMax, floor[i] + m / 6);
}
