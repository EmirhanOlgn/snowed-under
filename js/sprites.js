import { SHOVEL, SNOW, SHADE } from './config.js';
import { $, TAU, rand, clamp } from './utils.js';
import { game, scale, toolScale } from './state.js';
import { aim, power } from './simulation.js';

export const canvas = $('fx'),
  ctx = canvas.getContext('2d');
export const grain = (() => {
  const o = document.createElement('canvas');
  o.width = o.height = 96;
  const q = o.getContext('2d');
  for (let i = 0; i < 420; i++) {
    q.fillStyle = rand() < 0.6 ? '#8a887f30' : '#ffffff70';
    q.fillRect(rand() * 96, rand() * 96, 1 + rand(), 1);
  }
  return ctx.createPattern(o, 'repeat');
})();
export const blob = (x, y, rx, ry, col, a = 0) => {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, a, 0, TAU);
  ctx.fill();
};
export const poly = (col, ...p) => {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.closePath();
  ctx.fill();
};
const roundRect = (x, y, w, h, r, col) => {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
export const line = (col, w, ...p) => {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
};

function character(ride) {
  // origin at the feet, facing right
  const p = game.p,
    s = Math.sin(p.step * 2),
    air = Math.abs(s) * Math.min(1, Math.abs(p.v) / 100) * 3;
  if (!ride) {
    for (const k of [1, -1]) {
      const f = k * s * 7 * Math.min(1, Math.abs(p.v) / 80);
      line('#8f4630', 5, k * 6, -12, k * 6 + f, -3);
      blob(k * 6 + f + 2, -2, 6, 3.5, '#2b2a31');
    }
  }
  ctx.save();
  ctx.translate(0, -air);
  ctx.rotate(clamp(p.v / 2600, -0.1, 0.1) * p.dir);
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * TAU,
      r = i % 2 ? 19 : 21.5;
    ctx.lineTo(Math.cos(a) * r, -26 + Math.sin(a) * r * 0.98);
  }
  ctx.closePath();
  ctx.fillStyle = '#e0805c';
  ctx.fill();
  ctx.save();
  ctx.clip();
  blob(-12, -18, 17, 27, '#c4633f');
  blob(9, -33, 7, 5, '#f09a77', -0.5);
  ctx.restore();
  // scarf
  line('#2f8f88', 8, -15, -14, 0, -9, 15, -14);
  line('#7cc4bd', 2, -12, -14, 0, -10, 13, -14);
  ctx.save();
  ctx.translate(-14, -14);
  ctx.rotate(0.5 + clamp(Math.abs(p.v) / 330, 0, 1) * 0.8 + Math.sin(performance.now() / 160) * 0.1);
  roundRect(-4, 0, 8, 19, 2, '#2f8f88');
  roundRect(-4, 13, 8, 2.5, 0, '#7cc4bd');
  ctx.restore();
  // hat
  ctx.fillStyle = '#f1efe9';
  ctx.beginPath();
  ctx.moveTo(-17, -38);
  ctx.quadraticCurveTo(-12, -60, 2, -58);
  ctx.quadraticCurveTo(16, -56, 17, -38);
  ctx.fill();
  ctx.fillStyle = '#d3d0c7';
  ctx.beginPath();
  ctx.moveTo(-17, -38);
  ctx.quadraticCurveTo(-12, -60, -1, -58);
  ctx.quadraticCurveTo(-7, -48, -5, -38);
  ctx.fill();
  roundRect(-19, -42, 38, 8, 4, '#2f8f88');
  blob(1, -60, 5.5, 5.5, '#7cc4bd');
  // face
  if (p.stun) {
    for (const x of [3, 13]) {
      line('#231d1b', 2, x - 2.5, -29, x + 2.5, -24);
      line('#231d1b', 2, x + 2.5, -29, x - 2.5, -24);
    }
  } else {
    const y = p.blink < 0 ? 0.6 : 3.6;
    blob(4, -27, 2.4, y, '#231d1b');
    blob(13, -27, 2.4, y, '#231d1b');
    if (y > 1) {
      blob(4.8, -28.5, 0.8, 0.9, '#fff');
      blob(13.8, -28.5, 0.8, 0.9, '#fff');
    }
  }
  ctx.strokeStyle = '#231d1b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (game.danger || p.stun) ctx.arc(9, -17, 2.6, 0, TAU);
  else ctx.arc(9, -21, 3.4, 0.3, 2.8);
  ctx.stroke();
  blob(-1, -21, 3, 1.8, '#f3a58a');
  blob(17, -21, 2, 1.6, '#f3a58a');
  ctx.restore();
}
export function player() {
  const p = game.p,
    k = 0.78 + 0.22 * scale,
    t = game.tool;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.dir * k, k);
  if (t === 'plow') {
    const j = Math.sin(performance.now() / 45) * 0.7;
    if (!game.p.stun) {
      const g = ctx.createLinearGradient(40, 0, 190, 0);
      g.addColorStop(0, '#ffe3a055');
      g.addColorStop(1, '#ffe3a000');
      poly(g, 38, -30, 190, -66, 190, 14, 38, -22);
    }
    ctx.translate(0, j);
    poly('#3b3a38', -46, -34, -8, -34, -8, -12, -46, -12);
    poly('#e9b33d', -44, -46, -30, -46, -30, -30, -44, -30); // salt box
    ctx.save();
    ctx.translate(-4, -19);
    ctx.scale(0.8, 0.8);
    character(1);
    ctx.restore();
    line('#f1c75c', 4, -24, -30, -22, -76, 16, -76, 24, -34);
    roundRect(-28, -81, 50, 7, 3, '#f1c75c');
    roundRect(-6, -88, 12, 7, 3, performance.now() % 700 < 350 ? '#ff8a4c' : '#a84e22');
    ctx.fillStyle = '#bfe3e218';
    ctx.fillRect(-21, -74, 40, 40);
    ctx.fillStyle = '#f1c75c';
    ctx.beginPath();
    ctx.moveTo(-48, -34);
    ctx.lineTo(20, -34);
    ctx.quadraticCurveTo(40, -34, 42, -22);
    ctx.lineTo(42, -10);
    ctx.lineTo(-48, -10);
    ctx.fill();
    poly('#c98f25', -48, -19, 42, -19, 42, -10, -48, -10);
    blob(37, -26, 4, 4, '#fff3cf');
    line('#c98f25', 2, -14, -32, -14, -20);
    roundRect(-46, -15, 82, 16, 8, '#22211f');
    for (let i = 0; i < 5; i++) {
      const x = -37 + i * 16;
      blob(x, -7, 5.6, 5.6, '#6b6963');
      const a = p.step * 2 + i;
      line(
        '#22211f',
        1.6,
        x - Math.cos(a) * 4,
        -7 - Math.sin(a) * 4,
        x + Math.cos(a) * 4,
        -7 + Math.sin(a) * 4,
      );
    }
    const u = p.dig ? 0 : -12;
    line('#6b6963', 5, 34, -12, 50, -13 + u);
    ctx.fillStyle = '#d9dcdb';
    ctx.beginPath();
    ctx.moveTo(62, -37 + u);
    ctx.quadraticCurveTo(44, -18 + u, 60, 2 + u);
    ctx.lineTo(54, 2 + u);
    ctx.quadraticCurveTo(38, -18 + u, 55, -37 + u);
    ctx.fill();
    ctx.fillStyle = '#c5492f';
    ctx.beginPath();
    ctx.moveTo(62, -37 + u);
    ctx.lineTo(55, -37 + u);
    ctx.quadraticCurveTo(51, -32 + u, 49.5, -28 + u);
    ctx.lineTo(55, -28 + u);
    ctx.fill();
  } else {
    character();
    if (t === 'shovel') {
      const f = Math.min(1, p.load / (SHOVEL.load * toolScale * power()));
      ctx.save();
      ctx.translate(10, -17);
      ctx.rotate(p.swing ? (-1.5 * p.swing) / 0.25 : p.dig ? 0.12 - f * 0.12 : -0.75);
      line('#b98a58', 3.5, -17, -9, 20, 7);
      line('#e2b984', 1.2, -16, -10, 19, 6);
      ctx.fillStyle = '#d9dcdb';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(21, 13, 42, 15);
      ctx.lineTo(42, 18);
      ctx.quadraticCurveTo(17, 18, 14, 2);
      ctx.fill();
      if (f > 0.02) {
        ctx.fillStyle = SNOW;
        ctx.beginPath();
        ctx.moveTo(19, 8);
        ctx.quadraticCurveTo(23, 6 - 24 * f, 33, 8 - 14 * f);
        ctx.quadraticCurveTo(41, 8, 43, 15);
        ctx.quadraticCurveTo(25, 16, 19, 8);
        ctx.fill();
      }
      blob(-6, -4, 4.2, 4.2, '#2f8f88');
      blob(8, 2, 4.2, 4.2, '#2f8f88');
      ctx.restore();
    } else {
      const j = p.dig ? Math.sin(performance.now() / 22) : 0;
      ctx.save();
      ctx.translate(0, j);
      line('#8b8982', 3.5, 8, -20, 20, -14);
      roundRect(14, -23, 20, 18, 4, '#c5492f');
      roundRect(14, -12, 20, 7, 3, '#96331f');
      blob(17, -3, 5, 5, '#22211f');
      ctx.fillStyle = '#d9dcdb';
      ctx.beginPath();
      ctx.moveTo(32, -20);
      ctx.lineTo(43, -17);
      ctx.lineTo(43, 0);
      ctx.lineTo(30, 0);
      ctx.fill();
      const a = (performance.now() / 60) * (p.dig ? 1 : 0);
      line(
        '#6b6963',
        2.5,
        37 - Math.cos(a) * 4,
        -8 - Math.sin(a) * 6,
        37 + Math.cos(a) * 4,
        -8 + Math.sin(a) * 6,
      );
      line('#e2583b', 8, 25, -22, 25, -39);
      const [vx, vy] = aim(p.x, p.y - 40),
        q = Math.atan2(vy, vx * p.dir);
      line('#e2583b', 8, 25, -39, 25 + Math.cos(q) * 12, -39 + Math.sin(q) * 12);
      blob(9, -20, 4, 4, '#2f8f88');
      ctx.restore();
    }
  }
  ctx.restore();
}
export function snowman(o) {
  ctx.save();
  ctx.translate(o.x, o.y + 3);
  const k = 0.8 + 0.2 * scale;
  ctx.scale(k, k);
  ctx.rotate(o.off ? o.v * o.vy * 0.00003 : clamp(o.v / 500, -0.4, 0.4) + Math.sin(o.t * 3) * 0.03);
  if (!o.land) {
    line('#aba9a2', 1, -24, -84, 0, -40, 24, -84);
    ctx.fillStyle = '#c5492f';
    ctx.beginPath();
    ctx.moveTo(-30, -82);
    ctx.quadraticCurveTo(0, -128, 30, -82);
    ctx.quadraticCurveTo(15, -90, 0, -82);
    ctx.quadraticCurveTo(-15, -90, -30, -82);
    ctx.fill();
    ctx.fillStyle = '#f1efe9';
    ctx.beginPath();
    ctx.moveTo(-10, -86);
    ctx.quadraticCurveTo(-7, -106, 0, -105);
    ctx.quadraticCurveTo(7, -106, 10, -86);
    ctx.quadraticCurveTo(4, -86, 0, -82);
    ctx.fill();
  }
  line('#6d4c34', 2.5, -12, -24, -26, -34);
  line('#6d4c34', 2.5, 12, -24, 26, -36);
  for (const [y, r] of [
    [-12, 16],
    [-35, 11.5],
  ]) {
    blob(0, y, r, r * 0.96, '#f7f5f0');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, y, r, r * 0.96, 0, 0, TAU);
    ctx.clip();
    blob(-r * 0.75, y + r * 0.5, r, r * 1.1, SHADE);
    ctx.restore();
  }
  blob(-3, -37, 1.6, 1.8, '#22211f');
  blob(5, -37, 1.6, 1.8, '#22211f');
  poly('#e8873a', 1, -34, 14, -31, 1, -31);
  line('#22211f', 1.6, -6, -41, -1, -39.5);
  line('#22211f', 1.6, 8, -41, 3, -39.5);
  roundRect(-12, -47, 24, 3.5, 1, '#22211f');
  roundRect(-8, -60, 16, 14, 2, '#22211f');
  roundRect(-8, -50, 16, 3, 0, '#c5492f');
  blob(0, -16, 1.6, 1.6, '#22211f');
  blob(0, -9, 1.6, 1.6, '#22211f');
  ctx.restore();
}

export function star(x, y, r, a, col, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    line(col, w, -r, 0, r, 0);
    for (const s of [-1, 1])
      line(col, w * 0.7, s * r * 0.9, -r * 0.32, s * r * 0.55, 0, s * r * 0.9, r * 0.32);
  }
  ctx.restore();
}
