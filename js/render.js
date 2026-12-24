import { COLS, GRAVITY, SNOW } from './config.js';
import { TAU, randRange, clamp, reducedMotion } from './utils.js';
import {
  game,
  screenW,
  boxX,
  cell,
  snow,
  floor,
  title,
  moon,
  mouse,
  flakes,
  screenH,
  boxY,
  boxW,
  boxH,
  scale,
  chunks,
  popups,
  pixelRatio,
} from './state.js';
import { aim } from './simulation.js';
import {
  grain,
  blob,
  poly,
  line,
  player,
  snowman,
  star,
  ctx,
  penguin,
  iceBlock,
  heatGauge,
  stamp,
  FLAKE,
  CLUMP,
  splinter,
} from './sprites.js';

// The moon and the title hardly change, so they are painted once and reused.
const faces = {};
function moonSprite(awake) {
  const r = moon.r,
    key = r + '/' + pixelRatio;
  if (faces[awake]?.key === key) return faces[awake].image;
  const size = r * 2.4,
    image = document.createElement('canvas'),
    q = image.getContext('2d');
  image.width = image.height = Math.ceil(size * pixelRatio);
  q.scale(pixelRatio, pixelRatio);
  const dab = (x, y, rx, ry, color) => {
    q.fillStyle = color;
    q.beginPath();
    q.ellipse(x, y, rx, ry, 0, 0, TAU);
    q.fill();
  };
  q.save();
  q.translate(size / 2, size / 2);
  q.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU,
      edge = r * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5));
    q.lineTo(Math.cos(a) * edge, Math.sin(a) * edge);
  }
  q.fillStyle = '#e9e7e0';
  q.fill();
  q.save();
  q.clip();
  dab(-r * 0.45, r * 0.4, r * 0.95, r, '#d3d1ca');
  dab(r * 0.15, -r * 0.05, r * 0.92, r * 0.9, '#e9e7e0');
  dab(r * 0.5, -r * 0.5, r * 0.16, r * 0.13, '#d3d1ca');
  q.fillStyle = grain;
  q.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
  q.restore();
  for (const s of [-1, 1])
    if (awake) dab(s * r * 0.3, -r * 0.02, r * 0.09, r * 0.14, '#3a3937');
    else {
      q.strokeStyle = '#8a8880';
      q.lineWidth = 1.5;
      q.beginPath();
      q.arc(s * r * 0.3, -r * 0.05, r * 0.13, 0.2, 2.9);
      q.stroke();
    }
  q.strokeStyle = '#8a8880';
  q.lineWidth = 1.5;
  q.beginPath();
  if (awake) q.arc(0, r * 0.4, r * 0.12, 0, TAU);
  else q.arc(0, r * 0.25, r * 0.16, 0.4, 2.7);
  q.stroke();
  q.restore();
  faces[awake] = { key, image };
  return image;
}
const titleImage = document.createElement('canvas');
let titleKey = '',
  titleAt = 0;
function drawTitle(now) {
  const w = title.w + 12,
    h = title.fs * 2.1,
    top = title.fs * 1.6,
    key = title.font + w + pixelRatio;
  if (key !== titleKey || now - titleAt > 160) {
    titleKey = key;
    titleAt = now;
    const W = Math.ceil(w * pixelRatio),
      H = Math.ceil(h * pixelRatio);
    if (titleImage.width !== W || titleImage.height !== H) {
      titleImage.width = W;
      titleImage.height = H;
    }
    const q = titleImage.getContext('2d');
    q.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    q.clearRect(0, 0, w, h);
    q.font = title.font;
    q.fillStyle = '#e9a084';
    q.fillText(title.text, 6, top);
    q.fillStyle = '#fffdf8';
    title.top.forEach((t, i) => {
      if (t === null) return;
      const cap = title.cap[i];
      q.fillRect(4 + i * 2 - 0.3, top + t - cap, 2.6, cap + 1.5);
    });
  }
  ctx.drawImage(titleImage, title.x - 4, title.y - top, w, h);
}

export function draw() {
  ctx.clearRect(0, 0, screenW, screenH);
  const now = performance.now();
  const face = moonSprite(moon.hit > 0),
    half = face.width / pixelRatio / 2;
  ctx.save();
  ctx.translate(moon.x, moon.y);
  if (moon.hit) ctx.rotate(Math.sin(now / 40) * 0.12 * moon.hit);
  ctx.drawImage(face, -half, -half, half * 2, half * 2);
  ctx.restore();
  drawTitle(now);
  for (const f of flakes) stamp(FLAKE, f.x, f.y, f.r);
  ctx.save();
  const dead = game.phase === 'dead',
    jit = game.danger && !dead && !reducedMotion ? randRange(-1.5, 1.5) : 0;
  ctx.translate(boxX + jit, boxY + game.sag + (dead ? game.fall * game.fall * 700 : 0));
  for (const o of game.men) snowman(o);
  player();
  // snowpack
  if (!dead) {
    const e = (i) => Math.sqrt(clamp(Math.min(i + 0.4, COLS - 0.6 - i) / (9 / cell), 0, 1)),
      path = () => {
        ctx.beginPath();
        ctx.moveTo(1, 3);
        for (let i = 0; i < COLS; i++) ctx.lineTo((i + 0.5) * cell, 3 - (snow[i] + 3) * e(i));
        ctx.lineTo(boxW - 1, 3);
        for (let i = COLS; i >= 0; i -= 12)
          ctx.lineTo(i * cell, 3.5 + Math.sin(i * 0.31) * 1.6 * Math.min(1, snow[Math.min(i, COLS - 1)] / 6));
        ctx.closePath();
      };
    path();
    ctx.fillStyle = SNOW;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // shade the slopes that face away from the moon, grouped by steepness into a few fills
    ctx.fillStyle = '#9d9b94';
    for (let level = 1; level <= 5; level++) {
      ctx.globalAlpha = level * 0.1;
      ctx.beginPath();
      let any = false;
      for (let i = 2; i < COLS - 2; i++) {
        const s = (snow[i + 2] - snow[i - 2]) / (4 * cell);
        if (s <= 0.04 || Math.min(5, Math.ceil(s * 6)) !== level) continue;
        ctx.rect(i * cell - 0.5, -snow[i] - 3, cell + 1, snow[i] + 8);
        any = true;
      }
      if (any) ctx.fill();
    }
    ctx.globalAlpha = 1;
    let hi = 20;
    for (const h of snow) if (h > hi) hi = h;
    ctx.fillStyle = grain;
    ctx.fillRect(0, -hi - 4, boxW, hi + 12);
    ctx.restore();
  }
  for (const o of game.ice) iceBlock(o);
  for (const o of game.splinters) splinter(o);
  for (const o of game.birds) penguin(o);
  heatGauge();
  for (const o of game.gold)
    if (o.life > 2 || now % 240 < 140) {
      blob(o.x, o.y, 17, 17, '#f4c66726');
      star(o.x, o.y, 10, o.a, '#f4c667', 2.6);
    }
  for (const o of game.balls) {
    if (o.wait > 0) {
      if (now % 300 < 190) {
        const y = -boxY - game.sag + 26;
        poly('#ff6242', o.x - 13, y - 8, o.x + 13, y - 8, o.x, y + 12);
      }
    } else {
      ctx.save();
      ctx.translate(o.x, o.y);
      blob(0, 0, 25 * scale + 4, 25 * scale + 4, '#f7f5f0');
      ctx.rotate(o.a);
      blob(-7, 6, 14 * scale, 12 * scale, '#d3d1ca');
      blob(8, -8, 4, 3, '#d3d1ca');
      ctx.restore();
    }
  }
  for (const o of chunks) stamp(CLUMP, o.x, o.y, 1.4 + Math.sqrt(o.m) * 0.52);
  // cracks
  if (game.danger || dead) {
    const q = dead ? 1 : Math.min(1, game.danger / 5);
    for (const u of [0.3, 0.62, 0.8]) {
      const l = boxH * q * 0.9;
      line(
        '#141414',
        2.5,
        boxW * u,
        6,
        boxW * u + 9,
        l * 0.25,
        boxW * u - 6,
        l * 0.5,
        boxW * u + 7,
        l * 0.75,
        boxW * u,
        l,
      );
    }
  }
  if (game.danger && !dead) {
    ctx.font = '600 30px Figtree,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6242';
    ctx.fillText(Math.ceil(5 - game.danger), clamp(game.p.x, 20, boxW - 20), game.p.y - 92);
  }
  ctx.textAlign = 'center';
  ctx.font = '600 19px Figtree,sans-serif';
  for (const q of popups) {
    ctx.globalAlpha = 1 - q.t * q.t;
    ctx.fillStyle = q.bad ? '#ff6242' : '#f4c667';
    ctx.fillText(q.s, q.x, q.y - q.t * 34);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // throw preview
  if (!dead && game.tool !== 'plow' && (game.tool === 'blower' || game.p.load > 60) && mouse.down) {
    const p = game.p,
      [vx, vy] = aim(p.x, p.y - 26);
    ctx.fillStyle = '#e9a084';
    for (let i = 1; i < 14; i++) {
      const t = i * 0.055;
      ctx.globalAlpha = 0.8 - i * 0.05;
      ctx.beginPath();
      ctx.arc(p.x + p.dir * 16 + vx * t, p.y - 26 + vy * t + 0.5 * GRAVITY * t * t, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // drift on the ground
  ctx.beginPath();
  ctx.moveTo(0, screenH);
  floor.forEach((h, i) => ctx.lineTo(i * 6, screenH - h));
  ctx.lineTo(screenW, screenH);
  ctx.fillStyle = '#d8d6cf';
  ctx.fill();
}
