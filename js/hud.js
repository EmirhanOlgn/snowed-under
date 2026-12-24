import { saltPrice, TOOLS, upgradeCost } from './config.js';
import { $, formatClock, touchScreen } from './utils.js';
import { game } from './state.js';
import { LEVELS, levelRules, progress, reached, UNLOCK } from './levels.js';

let msg = '',
  shown = 0;
// Types a message into the box, chat style.
export function say(t) {
  if (t !== msg) {
    msg = t;
    shown = 0;
  }
}

export const locked = (tool) => game.mode === 'levels' && Math.max(game.level, reached()) < UNLOCK[tool];

export function renderTools() {
  const items = Object.entries(TOOLS).map(([k, t]) => [
    k,
    t.name,
    game.own[k]
      ? game.tool === k
        ? 'Rank ' + (game.up[k] + 1)
        : 'Select'
      : locked(k)
        ? 'From level ' + UNLOCK[k]
        : t.price + ' coins',
    game.own[k] || (!locked(k) && game.money >= t.price),
    game.tool === k,
  ]);
  const u = upgradeCost(game.tool, game.up[game.tool]);
  items.push(['up', 'Upgrade', u ? u + ' coins' : 'Max rank', u && game.money >= u]);
  items.push(['salt', 'Salt', saltPrice(game.saltUsed) + ' coins', game.money >= saltPrice(game.saltUsed)]);
  const key = JSON.stringify(items);
  if (key === renderTools.key) return;
  renderTools.key = key;
  if (!$('tools').children.length)
    $('tools').innerHTML = items.map((i) => `<button id="t-${i[0]}" data-k="${i[0]}"></button>`).join('');
  for (const [i, [k, ad, alt, ok, on]] of items.entries()) {
    const e = $('t-' + k);
    e.innerHTML = `${ad}<small>${alt}</small><kbd aria-hidden="true">${i + 1}</kbd>`;
    e.className = (on ? 'on ' : '') + (ok ? '' : 'no');
  }
}

const flake = (on) =>
  `<svg viewBox="0 0 20 20" class="${on ? 'won' : ''}" aria-hidden="true"><path d="M10 1v18M2.2 5.5l15.6 9M2.2 14.5l15.6-9M7 2l3 3 3-3M7 18l3-3 3 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const starRow = (n) => [1, 2, 3].map((i) => flake(i <= n)).join('');

export function showPaused(paused) {
  $('pause').classList.toggle('off', paused);
  $('pause').ariaLabel = $('pause').title = (paused ? 'Resume' : 'Pause') + (touchScreen ? '' : ' (P)');
}
export function showSound(on) {
  $('snd').classList.toggle('off', !on);
  $('snd').ariaLabel = $('snd').title = on ? 'Sound on' : 'Sound off';
}

export function showResult(title, text, button, stars = 0) {
  $('endTitle').textContent = title;
  $('sum').textContent = text;
  $('again').textContent = button;
  $('stars').innerHTML = stars ? starRow(stars) : '';
  $('levels').hidden = game.mode !== 'levels';
  $('grid').innerHTML = '';
}
export function showLevels() {
  showResult('Levels', 'Keep the load low to earn three flakes.', 'Close');
  $('levels').hidden = true;
  const count = Math.max(LEVELS.length, reached());
  $('grid').innerHTML = Array.from({ length: count }, (_, i) => {
    const n = i + 1,
      open = n <= reached();
    return `<button data-level="${n}" ${open ? '' : 'disabled'} aria-label="Level ${n}, ${levelRules(n).name}"><b>${n}</b><span>${starRow(progress.stars[i] || 0)}</span></button>`;
  }).join('');
  $('end').hidden = false;
}
export function openResult() {
  if ($('end').hidden) {
    $('end').hidden = false;
    $('again').focus();
  }
}
export function closeResult() {
  $('end').hidden = true;
}

export function updateHud(dt) {
  if (shown < msg.length) {
    shown += dt * 55;
    $('say').textContent = msg.slice(0, shown);
  }
  const m = String(game.money);
  if ($('money').textContent !== m) {
    $('money').textContent = m;
    renderTools();
  }
  const L = Math.min(game.load || 0, game.phase === 'dead' ? 0 : 9);
  $('load').firstElementChild.style.width = Math.min(100, L * 100) + '%';
  $('load').className = L > 0.8 && game.mode !== 'calm' ? 'bar bad' : 'bar';
  const q = 'Load ' + Math.round(L * 100) + '%';
  if ($('pct').textContent !== q) $('pct').textContent = q;
  if (game.goal) {
    const done = Math.min(100, Math.floor((game.out / game.goal) * 100));
    $('goal').firstElementChild.style.width = done + '%';
    const text = 'Goal ' + done + '%';
    if ($('goalPct').textContent !== text) $('goalPct').textContent = text;
  }
  const k = (game.level ? `Level ${game.level} · ` : '') + formatClock(game.t);
  if ($('time').textContent !== k) $('time').textContent = k;
  $('box').style.transform =
    game.phase === 'dead'
      ? `translateY(${game.sag + game.fall * game.fall * 700}px) rotate(${game.fall * 5}deg)`
      : `translateY(${game.sag.toFixed(1)}px)`;
  $('foot').style.transform = `translateY(${Math.min(game.sag, 20).toFixed(1)}px)`;
}
