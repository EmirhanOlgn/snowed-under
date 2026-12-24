export const $ = (id) => document.getElementById(id);
export const TAU = Math.PI * 2;
export const rand = Math.random;
export const randRange = (a, b) => a + rand() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const touchScreen = matchMedia('(pointer: coarse)').matches;
export const buzz = (ms) => touchScreen && navigator.vibrate?.(ms);
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// localStorage may be blocked, so every access is guarded.
export const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

// Filters an array in place.
export function keep(list, test) {
  let k = 0;
  for (const item of list) if (test(item)) list[k++] = item;
  list.length = k;
}

// Seconds to m:ss.
export const formatClock = (t) => ((t / 60) | 0) + ':' + String(t % 60 | 0).padStart(2, '0');
// Snow area (px²) to a readable weight.
export const formatWeight = (m) => {
  const v = m / 40;
  return v >= 1000
    ? (v / 1000).toLocaleString('en', { maximumFractionDigits: 1 }) + ' t'
    : Math.round(v) + ' kg';
};
