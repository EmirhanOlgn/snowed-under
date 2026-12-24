import { COLS } from './config.js';
import { $ } from './utils.js';
import { snow, setGame, boxW, chunks, popups } from './state.js';
import { measure } from './layout.js';
import { levelGoal, levelRules, progress, reached } from './levels.js';
import { showPaused, say, renderTools, closeResult } from './hud.js';

const MODES = { levels: 'Levels', endless: 'Endless', calm: 'Calm' };
const ENDLESS = { gold: 14, men: 24, balls: 28, storm: 42, ice: 17, birds: 19 };
const CALM = { rate: 0.75, gold: 14, men: 21, storm: 42 };

export function newGame(mode, level = reached()) {
  const campaign = mode === 'levels',
    rules = campaign ? levelRules(level) : mode === 'calm' ? CALM : ENDLESS;
  $('goalRow').hidden = !campaign;
  measure();
  setGame({
    mode,
    level: campaign ? level : 0,
    rules,
    goal: campaign ? levelGoal(rules) : 0,
    peak: 0,
    next: {}, // seconds until the next flake, snowman, snowball and storm
    phase: 'ready',
    t: 0,
    money: campaign ? progress.money : 0,
    tool: campaign ? progress.tool : 'shovel',
    own: campaign ? { ...progress.own } : { shovel: 1 },
    up: campaign ? { ...progress.up } : { shovel: 0, blower: 0, plow: 0 },
    out: 0,
    saltUsed: 0,
    sag: 0,
    sagV: 0,
    danger: 0,
    fall: 0,
    storm: 0,
    wind: 0,
    men: [],
    gold: [],
    balls: [],
    ice: [],
    splinters: [],
    birds: [],
    lost: 0, // penguins pushed off
    heat: { blower: 0, plow: 0 },
    stall: 0,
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
  $('mode').textContent = 'Mode: ' + MODES[mode];
  showPaused(false);
  say(
    campaign
      ? `${rules.name}. ${rules.hint}`
      : mode === 'calm'
        ? 'Calm mode: the box never breaks. Shovel as long as you like.'
        : 'Endless mode: the snow only gets faster. How long can you last?',
  );
  renderTools();
}
