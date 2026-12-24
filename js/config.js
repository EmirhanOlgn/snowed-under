// Tuning values shared by the simulation and the renderer.
export const COLS = 240; // snow columns across the box
export const CAPACITY = 42; // average snow depth (px) the box can carry
export const GRAVITY = 900;

// Snowfall in px of depth per second: gentle at first, then it surges.
export const SNOWFALL = { calm: 0.75, base: 0.5, linear: 1 / 200, surge: 1 / 260 };
export const snowfall = (t) => SNOWFALL.base + t * SNOWFALL.linear + (t * SNOWFALL.surge) ** 2;

export const SNOW_PER_COIN = 180; // px² of cleared snow that earns one coin
// Every bag of salt costs more than the last one.
export const saltPrice = (used) => Math.round(40 * 1.4 ** used);
export const SNOW = '#eceae4';
export const SHADE = '#c3c1ba';

export const TOOLS = {
  shovel: { name: 'Shovel', price: 0, speed: 270 },
  blower: { name: 'Snow blower', price: 140, speed: 230 },
  plow: { name: 'Snow plow', price: 450, speed: 330 },
};

const MAX_LEVEL = 4;
export const upgradeCost = (tool, level) =>
  level >= MAX_LEVEL ? 0 : Math.round(70 * 1.7 ** level * (tool === 'shovel' ? 1 : 1.5));
