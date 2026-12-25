// Tuning values shared by the simulation and the renderer.
export const COLS = 240; // snow columns across the box
export const CAPACITY = 42; // average snow depth (px) the box can carry
export const GRAVITY = 900;

// Snowfall in px of depth per second: gentle at first, then it surges.
export const SNOWFALL = { base: 0.5, linear: 1 / 280, surge: 1 / 340 };
export const snowfall = (t) => SNOWFALL.base + t * SNOWFALL.linear + (t * SNOWFALL.surge) ** 2;

export const SNOW_PER_COIN = 260; // px² of cleared snow that earns one coin
// Every bag of salt costs more than the last one.
export const saltPrice = (used) => Math.round(40 * 1.4 ** used);

export const SHOVEL = { load: 820, scoop: 1500, rest: 0.45, reach: 620 }; // px², px²/s, s, px/s
export const BLOWER_INTAKE = 1150; // px² per second
export const BLADE = { height: 74, perLevel: 8 }; // deepest pile the plow can hold, px
// Engine heat per second (0 to 1). A heavy heap adds `strain`; at 1 the engine stalls.
export const HEAT = { plow: 0.13, blower: 0.11, strain: 0.13, cool: 0.38, perRank: 0.05, stall: 2.6 };
export const ICE = { hits: 3, max: 4, load: 0.04, coins: 12 };
// A penguin tips you for a safe walk. Only pushing it off the wrong edge costs you, and `forgiven`
// of those are free before a flake is lost.
export const PENGUIN = { safe: 20, setback: 0.04, fine: 20, forgiven: 1 };
export const MAX_FLAKES = 480;
export const REPOSE = 0.65; // steepest slope snow holds before it slides
export const SNOW = '#eceae4';
export const SHADE = '#c3c1ba';

export const TOOLS = {
  shovel: { name: 'Shovel', price: 0, speed: 270 },
  blower: { name: 'Snow blower', price: 140, speed: 230 },
  plow: { name: 'Snow plow', price: 450, speed: 330 },
};

const UPGRADE_FACTOR = { shovel: 1, blower: 1.5, plow: 2.5 };
const MAX_LEVEL = 7;
export const upgradeCost = (tool, level) =>
  level >= MAX_LEVEL ? 0 : Math.round(70 * 1.75 ** level * UPGRADE_FACTOR[tool]);
