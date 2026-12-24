import { game, boxX, snow, mouse, boxY, boxW } from './state.js';
import { measure } from './layout.js';
import { step } from './simulation.js';
import { newGame } from './game.js';
import { draw } from './render.js';
import { say, renderTools, updateHud } from './hud.js';
import { updateSoundLabel } from './input.js';

let last = 0,
  acc = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  if (!game.paused) {
    acc += dt;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      step(1 / 60);
    }
  }
  draw();
  updateHud(dt);
  requestAnimationFrame(frame);
}
function start(d) {
  newGame('storm');
  measure();
  game.p.x = boxW * 0.5;
  mouse.x = boxX + boxW * 0.42;
  mouse.y = boxY - 60;
  updateSoundLabel();
  if (d && d.v === 2) {
    newGame(d.mode);
    Object.assign(game, {
      t: d.t,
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
    game.phase === 'dead'
      ? {}
      : {
          v: 2,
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
