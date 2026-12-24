import { COLS } from './config.js';
import { clamp } from './utils.js';

// Shared mutable state. Other modules read these live bindings directly and
// change the scalar ones only through the setters below.
export let game; // current run
export let screenW = 0,
  screenH = 0; // screen size
export let boxX = 0,
  boxY = 0,
  boxW = 800,
  boxH = 150; // box position and size
export let cell = 4,
  scale = 1; // column width and sprite scale
export let toolScale = 1; // keeps tool throughput in step with the box width
export let widthRatio = 1; // box width relative to the full-size box
// Above 1.5 the extra pixels cost far more than they show. Phones have few enough to afford 2.
const small = Math.min(screen.width, screen.height) < 600;
export let pixelRatio = Math.min(devicePixelRatio || 1, small ? 2 : 1.5);
// A narrow box is crossed faster, so snow falls a little harder to keep the levels fair.
export let pace = 1;
export const snow = new Float32Array(COLS);
export let floor = new Float32Array(1);
export const title = { top: [], cap: [], x: 0, y: 0, w: 0 };
export const moon = { x: 0, y: 0, r: 22, hit: 0, cool: 0 };
// `tapped` stays set until the next step, so even the quickest tap is noticed.
export const mouse = { x: 0, y: 0, down: false, tapped: false };
export const flakes = [],
  chunks = [],
  popups = [];

export function setPixelRatio(r) {
  pixelRatio = r;
}
export function setGame(next) {
  game = next;
}
export function setScreen(w, h) {
  screenW = w;
  screenH = h;
}
export function setBox(r) {
  boxX = r.left;
  boxY = r.top;
  boxW = r.width;
  boxH = r.height;
  cell = boxW / COLS;
  scale = clamp(boxW / 860, 0.55, 1);
  widthRatio = boxW / 860;
  toolScale = clamp(widthRatio, 0.38, 1);
  pace = 1 + 0.45 * (1 - toolScale);
}
export let floorMax = 70; // the drift on the ground must not bury the buttons
export function resetFloor(n) {
  floorMax = clamp(screenH - boxY - boxH - 75, 4, 70);
  if (floor.length === n) for (let i = 0; i < n; i++) floor[i] = Math.min(floor[i], floorMax);
  else floor = new Float32Array(n).fill(Math.min(12, floorMax));
}
