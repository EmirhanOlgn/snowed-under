import { heightAt } from './snowpack.js';
import { COLS, saltPrice, TOOLS, upgradeCost } from './config.js';
import { $, rand, randRange } from './utils.js';
import { game, snow, title, mouse, boxW, popups } from './state.js';
import { isMuted, toggleMute, unlockAudio, hiss, tone } from './audio.js';
import { measure } from './layout.js';
import { shakeTitle } from './simulation.js';
import { newGame } from './game.js';
import { say, renderTools } from './hud.js';

export function useItem(k) {
  if (game.phase === 'dead' || game.paused) return;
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
  } else if (game.own[k] || buy(TOOLS[k].price)) {
    if (!game.own[k])
      say(
        k === 'plow'
          ? 'Plow ready. Hold to lower the blade and push snow over the edge.'
          : 'Blower ready. Hold to blast snow toward the cursor.',
      );
    game.own[k] = 1;
    game.tool = k;
  }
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
  newGame(game.mode === 'calm' ? 'storm' : 'calm');
  if (game.mode === 'calm') say('Calm mode: the box never breaks. Shovel as long as you like.');
};
$('again').onclick = () => newGame(game.mode);
$('snd').onclick = () => {
  toggleMute();
  updateSoundLabel();
};
export const updateSoundLabel = () => ($('snd').textContent = isMuted() ? 'Sound off' : 'Sound on');
function pause() {
  if (game.phase === 'dead') return;
  game.paused = !game.paused;
  mouse.down = false;
  $('pause').textContent = game.paused ? 'Resume' : 'Pause';
}
$('pause').onclick = pause;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('button,#end')) return;
  unlockAudio();
  mouse.x = e.clientX;
  mouse.y = e.clientY;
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
  mouse.down = true;
});
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => (mouse.down = false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'run' && !game.paused) pause();
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  const k = { 1: 'shovel', 2: 'blower', 3: 'plow', 4: 'up', 5: 'salt' }[e.key];
  if (k) useItem(k);
  if (e.key === 'p' || e.key === 'P') pause();
});
addEventListener('resize', measure);
