import { saltPrice, TOOLS, upgradeCost } from './config.js';
import { $, formatClock } from './utils.js';
import { game } from './state.js';

let msg = '',
  shown = 0;
// Types a message into the box, chat style.
export function say(t) {
  if (t !== msg) {
    msg = t;
    shown = 0;
  }
}

export function renderTools() {
  const items = Object.entries(TOOLS).map(([k, t]) => [
    k,
    t.name,
    game.own[k] ? (game.tool === k ? 'Level ' + (game.up[k] + 1) : 'Select') : t.price + ' coins',
    game.own[k] || game.money >= t.price,
    game.tool === k,
  ]);
  const u = upgradeCost(game.tool, game.up[game.tool]);
  items.push(['up', 'Upgrade', u ? u + ' coins' : 'Max level', u && game.money >= u]);
  items.push(['salt', 'Salt', saltPrice(game.saltUsed) + ' coins', game.money >= saltPrice(game.saltUsed)]);
  const key = JSON.stringify(items);
  if (key === renderTools.key) return;
  renderTools.key = key;
  if (!$('tools').children.length)
    $('tools').innerHTML = items.map((i) => `<button id="t-${i[0]}" data-k="${i[0]}"></button>`).join('');
  for (const [k, ad, alt, ok, on] of items) {
    const e = $('t-' + k);
    e.innerHTML = `${ad}<small>${alt}</small>`;
    e.className = (on ? 'on ' : '') + (ok ? '' : 'no');
  }
}

export function showResult(text) {
  $('sum').textContent = text;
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
  $('load').className = L > 0.8 && game.mode !== 'calm' ? 'bad' : '';
  const q = 'Load ' + Math.round(L * 100) + '%';
  if ($('pct').textContent !== q) $('pct').textContent = q;
  const k = formatClock(game.t);
  if ($('time').textContent !== k) $('time').textContent = k;
  $('box').style.transform =
    game.phase === 'dead'
      ? `translateY(${game.sag + game.fall * game.fall * 700}px) rotate(${game.fall * 5}deg)`
      : `translateY(${game.sag}px)`;
  $('foot').style.transform = `translateY(${Math.min(game.sag, 20)}px)`;
}
