import { store, touchScreen } from './utils.js';
import { pace } from './state.js';

// Each level adds one idea. `rate` is snowfall in px of depth per second, `secs` is roughly how
// long the goal takes. gold, men, balls, storm, ice and birds are the seconds between two of them.
export const LEVELS = [
  { name: 'First flakes', rate: 0.5, secs: 40, hint: 'Hold to fill the shovel, aim past the edge, let go.' },
  {
    name: 'Loose change',
    rate: 0.8,
    secs: 45,
    gold: 8,
    hint: 'Golden flakes are worth 15 coins. Catch them!',
  },
  {
    name: 'Uninvited guests',
    rate: 1.05,
    secs: 50,
    gold: 13,
    men: 15,
    hint: 'Snowmen are heavy. Hold and push them off the edge.',
  },
  {
    name: 'Crosswind',
    rate: 1.3,
    secs: 55,
    gold: 13,
    men: 24,
    wind: 75,
    hint: 'Steady wind today. Watch the far side.',
  },
  {
    name: 'Whiteout',
    rate: 1.5,
    secs: 60,
    gold: 13,
    men: 24,
    storm: 26,
    hint: 'The plow is on sale. Engines run hot, so let go now and then.',
  },
  {
    name: 'Penguin crossing',
    rate: 1.55,
    secs: 60,
    gold: 13,
    birds: 9,
    hint: 'Penguins walk where they face. Let go to lift the blade, never push them back!',
  },
  {
    name: 'Black ice',
    rate: 1.65,
    secs: 65,
    gold: 13,
    men: 26,
    ice: 8,
    hint: `Ice stops the plow. Break it with three ${touchScreen ? 'taps' : 'clicks'} of the shovel.`,
  },
  {
    name: 'Heads up',
    rate: 1.8,
    secs: 65,
    gold: 13,
    balls: 12,
    birds: 14,
    hint: 'A red arrow means a giant snowball. Move!',
  },
  {
    name: 'Wet snow',
    rate: 1.75,
    secs: 65,
    gold: 13,
    men: 22,
    ice: 10,
    wet: 1.35,
    hint: 'Wet snow weighs more. Keep the load low.',
  },
  {
    name: 'Snowman party',
    rate: 2,
    secs: 70,
    gold: 11,
    men: 8,
    birds: 11,
    hint: 'Snowmen can go off any edge, penguins only where they are heading.',
  },
  {
    name: 'Blizzard season',
    rate: 2.1,
    secs: 75,
    gold: 11,
    balls: 16,
    storm: 21,
    ice: 9,
    wind: 40,
    hint: 'One storm after another, and the ice keeps growing.',
  },
  {
    name: 'The long night',
    rate: 2.3,
    secs: 100,
    gold: 9,
    men: 18,
    balls: 16,
    storm: 28,
    ice: 11,
    birds: 13,
    hint: 'Everything at once. Hold on until morning.',
  },
];

export function levelRules(n) {
  if (n <= LEVELS.length) return LEVELS[n - 1];
  const deep = n - LEVELS.length; // past the last level it just keeps getting harder
  const last = LEVELS[LEVELS.length - 1];
  return {
    ...last,
    name: 'Deep winter ' + deep,
    rate: last.rate + deep * 0.15,
    wet: 1 + deep * 0.03,
    hint: 'How deep can you go?',
  };
}
// Goal in px² of snow on a full-width (860 px) box.
export const levelGoal = (r) => 5000 + r.rate * pace * 860 * r.secs;
export const STAR_LOAD = [0.75, 0.55]; // peak load to stay under for two and three stars
export const starsFor = (peak) => (peak < STAR_LOAD[1] ? 3 : peak < STAR_LOAD[0] ? 2 : 1);
export const UNLOCK = { shovel: 1, blower: 3, plow: 5 }; // level at which the shop sells a tool

const KEY = 'snowed-under:progress';
const blank = () => ({
  money: 0,
  tool: 'shovel',
  own: { shovel: 1 },
  up: { shovel: 0, blower: 0, plow: 0 },
  stars: [],
});
export const progress = blank();
try {
  Object.assign(progress, JSON.parse(store.get(KEY)) || {});
} catch {}
export const reached = () => progress.stars.length + 1;
export function saveProgress(game) {
  if (game.mode !== 'levels') return;
  Object.assign(progress, { money: game.money, tool: game.tool, own: { ...game.own }, up: { ...game.up } });
  store.set(KEY, JSON.stringify(progress));
}
