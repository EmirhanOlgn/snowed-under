import { $, TAU, clamp } from './utils.js';
import {
  game,
  screenW,
  boxX,
  title,
  moon,
  setScreen,
  setBox,
  resetFloor,
  screenH,
  boxY,
  boxW,
  scale,
  chunks,
  pixelRatio,
} from './state.js';

const bg = $('bg'),
  b = bg.getContext('2d');

export function measure() {
  const ow = boxW;
  setScreen(innerWidth, innerHeight);
  const d = pixelRatio;
  for (const e of [$('fx'), bg]) {
    e.width = screenW * d;
    e.height = screenH * d;
    e.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  }
  const e = $('box'),
    t = e.style.transform;
  e.style.transform = 'none';
  const r = e.getBoundingClientRect();
  e.style.transform = t;
  setBox(r);
  if (game) {
    game.p.x *= boxW / ow;
    for (const a of [game.men, game.gold, game.balls, game.ice, game.birds, chunks])
      for (const o of a) o.x *= boxW / ow;
  }
  const n = Math.ceil(screenW / 6) + 1;
  resetFloor(n);
  moon.r = clamp(screenW * 0.026, 17, 30);
  moon.x = boxX + boxW * 0.76;
  moon.y = Math.max(moon.r + 14, boxY * 0.2 + 10);
  if (boxY < 300) moon.x = boxX + boxW * 0.88;
  // top edge of each title glyph column: snow settles here
  const low = boxY < 300; // phones held sideways have little sky
  const fs = low ? clamp(boxY * 0.15, 24, 40) : clamp(boxW * 0.085, 34, 66);
  title.font = `400 ${fs}px Newsreader, Georgia, serif`;
  title.text = 'Snowed Under';
  const o = document.createElement('canvas'),
    q = o.getContext('2d', { willReadFrequently: true });
  q.font = title.font;
  const w = Math.ceil(q.measureText(title.text).width) + 4,
    h = Math.ceil(fs * 1.4);
  o.width = w;
  o.height = h;
  q.font = title.font;
  q.fillText(title.text, 2, fs);
  const px = q.getImageData(0, 0, w, h).data;
  title.w = w;
  title.fs = fs;
  title.x = boxX + boxW / 2 - w / 2;
  title.y = low ? 44 + fs : Math.max(fs + 8, boxY - Math.max(128 * scale, 122) - fs * 0.35);
  title.top = [];
  for (let x = 0; x < w; x += 2) {
    let y = 0;
    while (y < h && px[(y * w + x) * 4 + 3] < 120) y++;
    title.top.push(y < h ? y - fs : null);
  }
  if (title.cap.length !== title.top.length) title.cap = title.top.map(() => 1.5);
  backdrop();
}
function backdrop() {
  b.clearRect(0, 0, screenW, screenH);
  let g = b.createRadialGradient(moon.x, moon.y, moon.r, moon.x, moon.y, Math.max(screenW, screenH) * 0.6);
  g.addColorStop(0, '#363533');
  g.addColorStop(0.35, '#232322');
  g.addColorStop(1, '#191919');
  b.fillStyle = g;
  b.fillRect(0, 0, screenW, screenH);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  b.fillStyle = '#d9d7d0';
  for (let i = 0; i < (screenW * screenH) / 9000; i++) {
    b.globalAlpha = 0.15 + r() * 0.45;
    b.beginPath();
    b.arc(r() * screenW, r() * screenH * 0.7, 0.5 + r() * 0.8, 0, TAU);
    b.fill();
  }
  b.globalAlpha = 1;
  const ridge = (base, amp, col, lit, f) => {
    const y = (x) =>
      base -
      amp *
        (0.55 * Math.abs(Math.sin(x * f + 1)) +
          0.3 * Math.abs(Math.sin(x * f * 2.3 + 2)) +
          0.1 * Math.sin(x * f * 7));
    b.fillStyle = col;
    b.beginPath();
    b.moveTo(0, screenH);
    for (let x = 0; x <= screenW + 8; x += 8) b.lineTo(x, y(x));
    b.lineTo(screenW, screenH);
    b.fill();
    b.strokeStyle = lit;
    b.lineWidth = 2;
    b.beginPath();
    for (let x = 0; x <= screenW + 8; x += 8) b.lineTo(x, y(x));
    b.stroke();
    return y;
  };
  ridge(boxY + 10, boxY * 0.42, '#242423', '#343432', 0.0042);
  const y = ridge(boxY + 70, boxY * 0.24, '#1e1e1d', '#2b2b2a', 0.0067);
  for (let i = 0; i < screenW / 26; i++) {
    const x = r() * screenW,
      h = 26 + r() * 44,
      by = y(x) + 12;
    b.fillStyle = '#161616';
    for (let k = 0; k < 3; k++) {
      const w = h * (0.17 + k * 0.08),
        ty = by - h + k * h * 0.26;
      b.beginPath();
      b.moveTo(x, ty);
      b.quadraticCurveTo(x + w * 0.4, ty + h * 0.3, x + w, ty + h * 0.42);
      b.lineTo(x - w, ty + h * 0.42);
      b.quadraticCurveTo(x - w * 0.4, ty + h * 0.3, x, ty);
      b.fill();
    }
    b.fillStyle = '#3a3a38';
    b.beginPath();
    b.moveTo(x, by - h);
    b.lineTo(x + h * 0.1, by - h * 0.76);
    b.lineTo(x + h * 0.02, by - h * 0.8);
    b.fill();
  }
}
