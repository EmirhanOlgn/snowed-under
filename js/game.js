import { COLS } from './config.js';
import { $ } from './utils.js';
import { snow, setGame, boxW, chunks, popups } from './state.js';
import { say, renderTools, closeResult } from './hud.js';

export function newGame(mode) {
  setGame({
    mode,
    phase: 'ready',
    t: 0,
    money: 0,
    tool: 'shovel',
    own: { shovel: 1 },
    up: { shovel: 0, blower: 0, plow: 0 },
    out: 0,
    saltUsed: 0,
    sag: 0,
    sagV: 0,
    danger: 0,
    fall: 0,
    storm: 0,
    nextStorm: 32,
    wind: 0,
    nextMan: 24,
    nextGold: 9,
    nextBall: 55,
    men: [],
    gold: [],
    balls: [],
    p: { x: boxW * 0.5, v: 0, dir: -1, load: 0, step: 0, stun: 0, blink: 0, y: 0 },
    paused: false,
  });
  chunks.length = popups.length = 0;
  for (let i = 0; i < COLS; i++) {
    const u = i / COLS; // opening drifts
    snow[i] =
      9 +
      3 * Math.sin(u * 9) +
      2 * Math.sin(u * 23) +
      (u < 0.115 ? 26 * (u / 0.115) : u < 0.14 ? 26 * (1 - (u - 0.115) / 0.025) : 0) +
      15 * Math.exp(-(((u - 0.26) / 0.014) ** 2));
  }
  closeResult();
  $('mode').textContent = 'Mode: ' + (mode === 'calm' ? 'Calm' : 'Storm');
  $('pause').textContent = 'Pause';
  say('Hold to shovel. Point past the edge and let go to throw the snow there.');
  renderTools();
}
