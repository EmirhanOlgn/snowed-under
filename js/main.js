import { game, boxX, snow, mouse, boxY, boxW, pixelRatio, setPixelRatio } from './state.js';
import { measure } from './layout.js';
import { step } from './simulation.js';
import { newGame } from './game.js';
import { draw } from './render.js';
import { say, renderTools, updateHud } from './hud.js';
import { updateSoundLabel } from './input.js';

const MAX_STEP = 1 / 50;
let last = 0;
function frame(t) {
  const real = (t - last) / 1000 || 0,
    dt = Math.min(0.05, real);
  last = t;
  // The simulation follows the display's own rhythm; only slow frames are split up.
  if (!game.paused) for (let n = Math.ceil(dt / MAX_STEP), i = 0; i < n; i++) step(dt / n);
  draw();
  updateHud(dt);
  tuneQuality(real);
  requestAnimationFrame(frame);
}

// Lowers the drawing resolution when the device cannot keep up.
let average = 1 / 60,
  slowFor = 0;
function tuneQuality(real) {
  if (real <= 0 || real > 0.25) return; // tab was in the background
  average += (real - average) * 0.05;
  slowFor = average > 1 / 45 ? slowFor + real : 0;
  if (slowFor < 2 || pixelRatio <= 1) return;
  slowFor = 0;
  setPixelRatio(Math.max(1, pixelRatio - 0.5));
  measure();
}

function start(d) {
  newGame('levels');
  measure();
  game.p.x = boxW * 0.5;
  mouse.x = boxX + boxW * 0.42;
  mouse.y = boxY - 60;
  updateSoundLabel();
  if (d && d.v === 3) {
    newGame(d.mode, d.level || undefined);
    Object.assign(game, {
      t: d.t,
      peak: d.peak,
      money: d.money,
      own: d.own,
      up: d.up,
      saltUsed: d.saltUsed || 0,
      tool: d.tool,
      out: d.out,
    });
    snow.set(d.snow);
    say('Right where you left off. Click to keep shoveling.');
    renderTools();
    measure();
  }
  window.claude?.hot?.snapshot?.(() =>
    game.phase === 'dead' || game.phase === 'won'
      ? {}
      : {
          v: 3,
          level: game.level,
          peak: game.peak,
          mode: game.mode,
          t: game.t,
          money: game.money,
          own: game.own,
          up: game.up,
          saltUsed: game.saltUsed,
          tool: game.tool,
          out: game.out,
          snow: [...snow].map((h) => +h.toFixed(1)),
        },
  );
  document.fonts?.load('40px Newsreader', 'Snowed Under').then(measure, () => {});
  document.fonts?.ready.then(measure);
  requestAnimationFrame(frame);
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
