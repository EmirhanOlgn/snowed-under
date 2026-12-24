import { COLS, CAPACITY } from './config.js';
import { randRange, clamp } from './utils.js';
import { game, cell, snow, floor, boxW, chunks } from './state.js';

// The snow itself: a height field that piles up, slides and spills.
export const heightAt = (x) => snow[clamp((x / cell) | 0, 0, COLS - 1)];
export function deposit(x, m) {
  // m is an area in px²
  const s = Math.max(2, Math.round((Math.sqrt(m) * 0.5) / cell) + 1),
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
export function relax() {
  const lim = cell * 0.85;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < COLS - 1; i++) {
      const d = snow[i] - snow[i + 1];
      if (d > lim) {
        const f = (d - lim) * 0.24;
        snow[i] -= f;
        snow[i + 1] += f;
      } else if (d < -lim) {
        const f = (-d - lim) * 0.24;
        snow[i] += f;
        snow[i + 1] -= f;
      }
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
export const totalLoad = () => {
  let m = 0;
  for (const h of snow) m += h;
  return m / COLS / CAPACITY + game.men.filter((o) => o.land).length * 0.07 + game.p.load / (boxW * CAPACITY);
};
export function floorAt(x) {
  return floor[clamp((x / 6) | 0, 0, floor.length - 1)];
}
export function depositFloor(x, m) {
  const i = clamp((x / 6) | 0, 0, floor.length - 1);
  if (floor[i] < 70) floor[i] += m / 6;
}
