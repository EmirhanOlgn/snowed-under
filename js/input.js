import { heightAt } from './snowpack.js';
import { COLS, saltPrice, TOOLS, upgradeCost } from './config.js';
import { $, touchScreen, rand, randRange } from './utils.js';
import { game, snow, title, mouse, boxX, boxW, popups } from './state.js';
import { isMuted, toggleMute, unlockAudio, hiss, tone } from './audio.js';
import { measure } from './layout.js';
import { shakeTitle } from './simulation.js';
import { newGame } from './game.js';
import { showPaused, showSound, closeResult, locked, say, renderTools, showLevels } from './hud.js';
import { saveProgress, UNLOCK } from './levels.js';

export function useItem(k) {
  if (!['ready', 'run'].includes(game.phase) || game.paused) return;
  const buy = (n) => {
    if (game.money < n) {
      say(`You need ${n - game.money} more coins. Clear snow off the edges to earn them.`);
      tone(180, 0.15, 0.06, 'square');
      return false;
    }
    game.money -= n;
    tone(660, 0.1, 0.06, 'triangle', 990);
    return true;
  };
  if (k === 'up') {
    const n = upgradeCost(game.tool, game.up[game.tool]);
    if (n && buy(n)) {
      game.up[game.tool]++;
      say(TOOLS[game.tool].name + ' upgraded.');
    }
  } else if (k === 'salt') {
    if (buy(saltPrice(game.saltUsed))) {
      game.saltUsed++;
      for (let i = 0; i < COLS; i++) snow[i] *= 0.6;
      for (let i = 0; i < 30; i++)
        popups.push({
          x: rand() * boxW,
          y: -heightAt(rand() * boxW) - rand() * 14,
          t: randRange(0, 0.5),
          s: '·',
        });
      say('The salt melted almost half of the snow.');
      hiss(3200, 0.6, 0.08);
    }
  } else if (!game.own[k] && locked(k)) {
    say(`The ${TOOLS[k].name.toLowerCase()} goes on sale at level ${UNLOCK[k]}.`);
  } else if (game.own[k] || buy(TOOLS[k].price)) {
    if (!game.own[k])
      say(
        k === 'plow'
          ? 'Plow ready. Hold to lower the blade and push snow over the edge.'
          : 'Blower ready. Hold it near the snow. It always throws past the edge on the cursor side.',
      );
    game.own[k] = 1;
    game.tool = k;
  }
  saveProgress(game);
  renderTools();
}
$('tools').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (t) {
    unlockAudio();
    useItem(t.dataset.k);
  }
});
$('mode').onclick = () => {
  saveProgress(game);
  newGame({ levels: 'endless', endless: 'calm', calm: 'levels' }[game.mode]);
};
// The panel button means next level, try again or close, depending on what the panel shows.
$('again').onclick = () => {
  if ($('grid').children.length && ['ready', 'run'].includes(game.phase)) {
    closeResult();
    if (game.paused) pause();
    return;
  }
  newGame(game.mode, game.level + (game.phase === 'won' ? 1 : 0));
};
$('levels').onclick = showLevels;
$('time').onclick = () => {
  if (game.phase === 'dead' || game.phase === 'won') return;
  if (!game.paused) pause();
  showLevels();
};
$('grid').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  saveProgress(game);
  newGame('levels', +b.dataset.level);
};
$('snd').onclick = () => {
  toggleMute();
  updateSoundLabel();
};
export const updateSoundLabel = () => showSound(!isMuted());
function pause() {
  if (game.phase === 'dead' || game.phase === 'won') return;
  game.paused = !game.paused;
  mouse.down = false;
  showPaused(game.paused);
}
$('pause').onclick = pause;
// Only one finger steers. Others can press the tool buttons in the meantime.
let finger = null;
const follow = (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
};
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return e.pointerId === finger && follow(e);
  // reaching for a button with the mouse should not drag the character along
  if (!mouse.down && e.target.closest?.('#tools,#foot')) mouse.x = boxX + game.p.x;
  else follow(e);
});
addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('button,#end') || (finger !== null && e.pointerId !== finger)) return;
  unlockAudio();
  finger = e.pointerId;
  follow(e);
  if (game.paused) return pause();
  if (game.phase === 'ready') game.phase = 'run';
  if (game.phase !== 'run') return;
  if (
    e.clientX > title.x &&
    e.clientX < title.x + title.w &&
    e.clientY > title.y - title.fs &&
    e.clientY < title.y + 8
  )
    shakeTitle();
  mouse.down = mouse.tapped = true;
});
const release = (e) => {
  if (e.pointerId !== undefined && e.pointerId !== finger) return;
  finger = null;
  mouse.down = false;
};
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, release);
addEventListener('click', unlockAudio); // iOS only starts sound after a full tap

// iPhones have no full screen for pages; there the game can be added to the home screen instead.
const root = document.documentElement;
$('full').hidden = !(touchScreen && document.fullscreenEnabled && root.requestFullscreen);
$('full').onclick = () =>
  (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {});
for (const n of ['touchmove', 'gesturestart', 'dblclick'])
  document.addEventListener(n, (e) => e.target.closest?.('#end') || (e.cancelable && e.preventDefault()), {
    passive: false,
  });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'run' && !game.paused) pause();
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; // holding a key must not keep buying
  const digit = e.code.match(/^(?:Digit|Numpad)([1-5])$/)?.[1] ?? e.key,
    k = { 1: 'shovel', 2: 'blower', 3: 'plow', 4: 'up', 5: 'salt' }[digit];
  if (k) useItem(k);
  if (e.key === 'p' || e.key === 'P') pause();
});
addEventListener('resize', measure);
// Catches every other reason for the box to move, such as a font arriving late.
let boxSize = '';
new ResizeObserver(([entry]) => {
  const size = entry.contentRect.width + 'x' + entry.contentRect.height;
  if (boxSize && size !== boxSize && game) measure();
  boxSize = size;
}).observe($('box'));
addEventListener('orientationchange', () => setTimeout(measure, 300)); // iOS reports the new size late
