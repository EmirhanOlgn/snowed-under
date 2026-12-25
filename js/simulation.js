import {
  HEAT,
  ICE,
  MAX_FLAKES,
  PENGUIN,
  BLADE,
  BLOWER_INTAKE,
  COLS,
  GRAVITY,
  SHOVEL,
  SNOW_PER_COIN,
  TOOLS,
  snowfall,
} from './config.js';
import {
  buzz,
  touchScreen,
  TAU,
  rand,
  randRange,
  clamp,
  store,
  keep,
  formatClock,
  formatWeight,
} from './utils.js';
import {
  game,
  screenW,
  boxX,
  cell,
  snow,
  title,
  moon,
  mouse,
  flakes,
  screenH,
  boxY,
  boxW,
  scale,
  toolScale,
  floorMax,
  pace,
  widthRatio,
  chunks,
  popups,
} from './state.js';
import { hiss, tone } from './audio.js';
import {
  floorAt,
  heightAt,
  deposit,
  spill,
  pushHeap,
  setWall,
  relax,
  totalLoad,
  depositFloor,
} from './snowpack.js';
import { progress, saveProgress, STAR_LOAD, starsFor } from './levels.js';
import { say, showResult, openResult } from './hud.js';

// The blower throws just past the edge on the cursor's side; the cursor's height sets the arc.
function aimBlower(px, py) {
  const right = mouse.x - boxX === px ? game.p.dir > 0 : mouse.x - boxX > px,
    top = clamp(boxY + game.sag - mouse.y, 120, 460),
    rise = Math.max(40, top + py),
    vy = -Math.sqrt(2 * GRAVITY * rise),
    T = -vy / GRAVITY + Math.sqrt((2 * (rise - py)) / GRAVITY);
  return [((right ? boxW + 60 : -60) - px) / T - game.wind * 0.15, vy];
}
export function aim(px, py) {
  if (game.tool === 'blower') return aimBlower(px, py);
  // launch velocity toward the cursor
  // near the edge of the box (or of a phone screen) the throw always goes over it
  let rx = mouse.x - boxX;
  if (rx > boxW * 0.9) rx = Math.max(rx, boxW + 45);
  if (rx < boxW * 0.1) rx = Math.min(rx, -45);
  const tx = rx - px,
    ty = mouse.y - boxY - game.sag - py,
    T = clamp(0.42 + Math.hypot(tx, ty) / 1300, 0.4, 1);
  let vx = tx / T,
    vy = (ty - 0.5 * GRAVITY * T * T) / T;
  const v = Math.hypot(vx, vy),
    m = SHOVEL.reach * Math.sqrt(toolScale) * (1 + game.up.shovel * 0.08);
  return v > m ? [(vx * m) / v, (vy * m) / v] : [vx, vy];
}
function throwSnow(m, n, px, py, sp) {
  const [vx, vy] = aim(px, py);
  for (let i = 0; i < n; i++)
    chunks.push({
      x: px + randRange(-5, 5),
      y: py + randRange(-5, 5),
      vx: vx + randRange(-sp, sp),
      vy: vy + randRange(-sp, sp),
      m: m / n,
      thrown: 1,
    });
}
export function shakeTitle() {
  let m = 0;
  title.top.forEach((t, i) => {
    if (t !== null && title.cap[i] > 1) {
      const a = title.cap[i] - 0.5;
      title.cap[i] = 0.5;
      m += a * 2;
      if (m > 22) {
        chunks.push({
          x: title.x + i * 2 - boxX,
          y: title.y + t - boxY - game.sag,
          vx: randRange(-25, 25),
          vy: randRange(-30, 10),
          m,
        });
        m = 0;
      }
    }
  });
  hiss(700, 0.35, 0.09);
}
function pay(n, x, y, label) {
  game.money += n;
  popups.push({ x, y, t: 0, s: label || '+' + n });
  tone(880, 0.09, 0.05, 'triangle');
  setTimeout(() => tone(1320, 0.13, 0.05, 'triangle'), 70);
}
// Snow that left the box counts toward the goal and pays coins.
function earn(area) {
  const m = area / widthRatio;
  game.out += m;
  game.cash = (game.cash || 0) + m / SNOW_PER_COIN;
  const n = Math.floor(game.cash);
  game.cash -= n;
  game.money += n;
}
export const power = () => 1 + game.up[game.tool] * 0.25;

export function step(dt) {
  const p = game.p,
    run = game.phase === 'run',
    dead = game.phase === 'dead';
  if (run) game.t += dt;
  // weather
  const R = game.rules,
    due = (key, every) => every && (game.next[key] = (game.next[key] ?? every * 0.6) - dt) <= 0;
  let rate = game.mode === 'endless' ? snowfall(game.t) * pace : R.rate * pace * (1 + game.t / 150);
  if (run) {
    if (game.storm > 0) {
      game.storm -= dt;
      rate *= 2;
      if (game.storm <= 0) say('The blizzard has passed. Catch your breath and clear the drifts.');
    } else if (due('storm', R.storm)) {
      game.storm = 9;
      game.next.storm = R.storm;
      game.gust = rand() < 0.5 ? -1 : 1;
      say('Blizzard incoming! The wind will pile snow to one side.');
      hiss(420, 1.6, 0.14);
    }
    if (due('gold', R.gold)) {
      game.next.gold = R.gold * randRange(0.8, 1.25);
      game.gold.push({ x: randRange(0.08, 0.92) * boxW, y: -boxY - 20, a: 0, life: 7 });
    }
    if (due('men', R.men)) {
      game.next.men = R.men * randRange(0.8, 1.2);
      if (game.men.length < (R.men < 10 ? 5 : 3)) {
        game.men.push({ x: randRange(0.15, 0.85) * boxW, y: -boxY - 40, v: 0, land: 0, t: 0 });
        say('A snowman is dropping in. Hold and push him off the edge!');
      }
    }
    if (due('balls', R.balls)) {
      game.next.balls =
        R.balls * randRange(0.8, 1.2) * (game.mode === 'endless' ? Math.max(0.45, 1 - game.t / 600) : 1);
      game.balls.push({
        x: clamp(p.x + randRange(-160, 160) * toolScale, 40, boxW - 40),
        y: -boxY - 60,
        vy: 0,
        wait: 1.6,
        a: 0,
      });
    }
  }
  if (run) {
    if (due('ice', R.ice)) {
      game.next.ice = R.ice * randRange(0.8, 1.2);
      const x = randRange(0.1, 0.9) * boxW;
      if (game.ice.length < ICE.max && Math.abs(x - p.x) > 60 * scale) {
        game.ice.push({ x, hp: ICE.hits, hit: 0, t: 0 });
        say(
          `Ice is forming. Switch to the shovel and break it with three ${touchScreen ? 'taps' : 'clicks'}.`,
        );
      }
    }
    if (due('birds', R.birds)) {
      game.next.birds = R.birds * randRange(0.8, 1.2);
      if (game.birds.length < 3) {
        // drops in by parachute and heads for the far side, so there is time to see it coming
        const x = randRange(0.12, 0.88) * boxW;
        game.birds.push({ x, y: -boxY - 5, dir: x < boxW / 2 ? 1 : -1, v: 0, pushed: 0, t: 0, air: 1 });
        say('A penguin is dropping in. Let it walk to the edge it is facing.');
      }
    }
  }
  const breeze = Math.sin(performance.now() / 5000) * 22 + (R.wind || 0) * (game.level % 2 ? -1 : 1);
  game.wind += ((game.storm > 0 ? game.gust * 150 : breeze) - game.wind) * dt * 1.5;
  // heavier snowfall means heavier flakes, so the number of particles stays bounded
  const fm = Math.max(13, (rate * screenW * (screenH / 110)) / MAX_FLAKES);
  game.acc = (game.acc || 0) + ((rate * screenW) / fm) * dt;
  while (game.acc > 1) {
    game.acc--;
    flakes.push({
      x: randRange(-120, screenW + 120) - game.wind * 1.5,
      y: -8,
      v: randRange(75, 150),
      r: randRange(0.8, 2.3),
      w: randRange(0, TAU),
      m: fm,
      t: rand() < 0.4,
    });
  }
  let k = 0;
  for (const f of flakes) {
    f.w += dt * 2;
    f.x += (game.wind + Math.sin(f.w) * 14) * dt;
    f.y += f.v * dt;
    const lx = f.x - boxX;
    if (f.t && f.y > title.y - title.fs * 1.2 && f.y < title.y) {
      const i = ((f.x - title.x) / 2) | 0,
        t = title.top[i];
      if (t != null && f.y > title.y + t - title.cap[i]) {
        for (let j = -2; j <= 2; j++)
          if (title.top[i + j] != null && Math.abs(title.top[i + j] - t) < 5) title.cap[i + j] += 0.45;
        continue;
      }
    }
    if (
      !dead &&
      lx >= 0 &&
      lx <= boxW &&
      f.y >= boxY + game.sag - heightAt(lx) &&
      f.y < boxY + game.sag + 14
    ) {
      if (game.phase === 'run') deposit(lx, f.m, 5);
      continue;
    }
    if (f.y > screenH - floorAt(f.x)) {
      depositFloor(f.x, f.m * 0.12);
      continue;
    }
    flakes[k++] = f;
  }
  flakes.length = k;
  let cm = 0,
    cn = 0;
  title.top.forEach((t, i) => {
    if (t !== null) {
      cm += title.cap[i];
      cn++;
    }
  });
  if (cm / cn > 7) shakeTitle();
  // player
  p.stun = Math.max(0, p.stun - dt);
  p.blink -= dt;
  if (p.blink < -0.12) p.blink = randRange(1.5, 4);
  const T = TOOLS[game.tool],
    truck = game.tool === 'plow',
    lx = mouse.x - boxX,
    blower = game.tool === 'blower',
    shovel = game.tool === 'shovel';
  p.rest = Math.max(0, (p.rest || 0) - dt);
  game.stall = Math.max(0, game.stall - dt);
  const stalled = game.stall > 0 && !shovel,
    dig = mouse.down && !p.stun && !dead && !stalled && !(shovel && p.rest),
    h = heightAt(p.x);
  const d = lx - p.x;
  if (Math.abs(d) > 10) p.dir = Math.sign(d);
  const capn = SHOVEL.load * toolScale * power(),
    full = shovel && p.load >= capn;
  const slow =
    (1 / (1 + Math.max(0, h - (truck ? 14 : 5)) / 38)) *
    (full ? 0.6 : 1) *
    (dig && !truck ? (blower ? 0.6 : 0.85) : 1) *
    (dig && truck ? 1 / (1 + (p.heap || 0) / (4500 * toolScale * power())) : 1);
  const want =
    dead || p.stun
      ? 0
      : clamp(d * 5, -1, 1) *
        Math.min(1, Math.abs(d) / 14) *
        T.speed *
        (0.5 + 0.5 * scale) *
        slow *
        (stalled ? 0.35 : 1) *
        (truck ? 1 + game.up.plow * 0.1 : 1);
  p.v += (want - p.v) * Math.min(1, dt * (truck ? 5 : 11));
  p.x = clamp(p.x + p.v * dt, 8, boxW - 8);
  p.step += Math.abs(p.v) * dt * 0.075;
  p.y += (-heightAt(p.x) * 0.8 - p.y) * Math.min(1, dt * 14);
  const reach = (truck ? 46 : 30) * (0.7 + 0.3 * scale),
    bx = p.x + p.dir * reach;
  if (mouse.tapped && shovel && !p.stun && !dead) chopIce();
  mouse.tapped = false;
  p.dig = dig;
  if (game.mode !== 'calm') runEngine(dt, dig && !shovel);
  setWall(-1);
  if (dig) {
    const a = clamp(Math.round((p.x + p.dir * (truck ? 14 : 2)) / cell), 0, COLS - 1),
      blade = Math.round(bx / cell),
      z = clamp(blade, 0, COLS - 1);
    // how much snow the tool can take in during this step
    let room = Infinity;
    if (shovel) room = Math.min(SHOVEL.scoop * toolScale * power() * dt, capn - p.load);
    if (blower) room = BLOWER_INTAKE * toolScale * power() * dt;
    let got = 0;
    for (let i = a; p.dir > 0 ? i <= z : i >= z; i += p.dir) {
      const q = Math.min(snow[i], truck ? 25 : 6 * power(), (room - got) / cell);
      if (q <= 0) continue;
      snow[i] -= q;
      got += q * cell;
    }
    if (truck) {
      const { off, over } = pushHeap(
        blade + p.dir,
        p.dir,
        got,
        (BLADE.height + BLADE.perLevel * game.up.plow) * Math.sqrt(toolScale),
      );
      if (off) spill(p.dir > 0 ? 1 : 0, off, 130);
      if (over) deposit(clamp(p.x - p.dir * 44 * scale, 0, boxW), over); // spills over and stays behind
      setWall(p.dir > 0 ? blade : blade - 1);
      p.heap = 0;
      for (let j = 1; j < 24; j++) p.heap += (snow[blade + p.dir * j] || 0) * cell;
    } else p.load += got;
    while (blower && p.load > 38) {
      p.load -= 38;
      throwSnow(38, 1, p.x + p.dir * 14, p.y - 40 * scale, 22);
    }
    game.hz = (game.hz || 0) - dt;
    if (game.hz <= 0 && (Math.abs(p.v) > 40 || game.tool === 'blower')) {
      game.hz = 0.11;
      hiss(game.tool === 'blower' ? 1500 : truck ? 380 : 900, 0.14, 0.05);
    }
  } else if (p.load > 0) {
    const m = p.load;
    p.load = 0;
    if (!dead) {
      throwSnow(m, Math.max(3, Math.round(m / 42)), p.x + p.dir * 16, p.y - 26, 38);
      p.swing = 0.25;
      if (shovel) p.rest = SHOVEL.rest;
      hiss(1200, 0.22, 0.12);
    }
  }
  p.swing = Math.max(0, (p.swing || 0) - dt);
  // snowmen
  game.men = game.men.filter((o) => {
    o.t += dt;
    if (!o.land) {
      o.y += 70 * dt;
      o.x = clamp(o.x + game.wind * 0.2 * dt, 20, boxW - 20);
      if (o.y >= -heightAt(o.x)) {
        o.land = 1;
        deposit(o.x, 300 * toolScale);
        hiss(300, 0.2, 0.12);
      }
      return true;
    }
    if (o.off) {
      o.vy += GRAVITY * dt;
      o.y += o.vy * dt;
      o.x += o.v * dt;
      return o.y < screenH;
    }
    if (dig && Math.abs(o.x - bx - p.dir * 8) < 20) o.v = p.dir * Math.max(Math.abs(p.v) * 1.1, 60);
    o.x += o.v * dt;
    o.v *= 1 - 3 * dt;
    o.y += (-heightAt(clamp(o.x, 0, boxW)) * 0.7 - o.y) * Math.min(1, dt * 10);
    if ((o.x < 2 || o.x > boxW - 2) && !dead) {
      o.off = 1;
      o.vy = -160;
      o.v = (o.x < 2 ? -1 : 1) * 110;
      pay(25, clamp(o.x, 20, boxW - 20), -70);
    }
    return true;
  });
  // ice
  for (const o of game.ice) {
    o.t += dt;
    o.hit = Math.max(0, o.hit - dt);
    // its weight flattens the snow below, and it follows that snow slowly, so a passing heap
    // never carries it along and it never hovers over a slope
    const from = clamp(Math.round((o.x - 32 * scale) / cell), 0, COLS - 1),
      to = clamp(Math.round((o.x + 32 * scale) / cell), 0, COLS - 1);
    let ground = 0;
    for (let i = from; i <= to; i++) ground += snow[i] / (to - from + 1);
    for (let i = from; i <= to; i++) snow[i] += (ground - snow[i]) * Math.min(1, dt * 9);
    o.y = o.y === undefined ? -ground : o.y + (-ground - o.y) * Math.min(1, dt * 3.5);
    if (truck && dig && Math.abs(o.x - bx) < 18 * scale) {
      p.stun = 0.7;
      p.v = -p.dir * 220;
      game.heat.plow = Math.min(0.98, game.heat.plow + 0.25);
      o.hit = 0.3;
      tone(210, 0.3, 0.14, 'square', 90);
      hiss(2600, 0.25, 0.16);
      buzz(40);
      say('Clang! The plow cannot cut ice. Use the shovel, or lift the blade over it.');
    }
  }
  keep(game.splinters, (o) => {
    o.life -= dt;
    o.vy += GRAVITY * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.a += o.spin * dt;
    if (o.x > 0 && o.x < boxW && o.vy > 0 && o.y > -heightAt(o.x) - 2) {
      o.y = -heightAt(o.x) - 2;
      o.vy *= -0.3;
      o.vx *= 0.55;
      o.spin *= 0.5;
    }
    return o.life > 0;
  });
  // penguins walk to the edge they face; pushing one off the other edge costs you
  keep(game.birds, (o) => {
    o.t += dt;
    o.pushed = Math.max(0, o.pushed - dt);
    if (o.off) {
      o.vy += GRAVITY * dt;
      o.y += o.vy * dt;
      o.x += o.v * dt;
      return o.y < screenH;
    }
    if (o.air) {
      o.y += 80 * dt;
      o.x = clamp(o.x + game.wind * 0.15 * dt, 24, boxW - 24);
      if (o.y >= -heightAt(o.x)) {
        o.air = 0;
        hiss(500, 0.15, 0.08);
      }
      return true;
    }
    if (dig && !blower && Math.abs(o.x - bx - p.dir * 6) < 20 * scale) {
      if (!o.pushed) tone(900, 0.12, 0.08, 'square', 600);
      o.v = p.dir * Math.max(Math.abs(p.v) * 1.1, 70);
      o.pushed = 0.5;
    }
    o.x += (o.v + (o.pushed ? 0 : o.dir * 46 * Math.sqrt(toolScale))) * dt;
    o.v *= 1 - 4 * dt;
    o.y += (-heightAt(clamp(o.x, 0, boxW)) * 0.85 - o.y) * Math.min(1, dt * 9);
    if ((o.x < 2 || o.x > boxW - 2) && !dead) {
      o.off = 1;
      o.vy = -190;
      o.v = (o.x < 2 ? -1 : 1) * 80;
      if (o.pushed && Math.sign(o.v) !== o.dir) losePenguin(o);
      else if (o.pushed) say('A bumpy ride, but that was its way. No harm done, just no tip.');
      else if (run) pay(PENGUIN.safe, clamp(o.x, 20, boxW - 20), -60);
    }
    return true;
  });
  // golden flakes
  game.gold = game.gold.filter((o) => {
    o.a += dt * 1.6;
    const g = -heightAt(o.x) - 8;
    if (o.y < g) {
      o.y = Math.min(g, o.y + 95 * dt);
      o.x = clamp(o.x + (game.wind * 0.35 + Math.sin(o.a) * 20) * dt, 8, boxW - 8);
    } else {
      o.y = g;
      o.life -= dt;
    }
    if (!dead && Math.abs(o.x - p.x) < 34 && o.y > p.y - 62) {
      pay(15, o.x, o.y - 20);
      return false;
    }
    return o.life > 0;
  });
  // giant snowball
  game.balls = game.balls.filter((o) => {
    if (o.wait > 0) {
      if (o.wait === 1.6) say('Look up, giant snowball!');
      o.wait -= dt;
      return true;
    }
    o.vy += 520 * dt;
    o.y += o.vy * dt;
    o.a += dt * 3;
    if (o.y + 18 >= -heightAt(o.x)) {
      deposit(o.x, 2300 * toolScale);
      for (let i = 0; i < 16; i++)
        chunks.push({
          x: o.x,
          y: -heightAt(o.x) - 20,
          vx: randRange(-240, 240),
          vy: randRange(-330, -60),
          m: 16,
        });
      game.sagV += 90;
      buzz(60);
      hiss(180, 0.5, 0.3);
      if (Math.abs(o.x - p.x) < 38 && !dead) {
        p.stun = 1.1;
        p.load = 0;
        say('Direct hit! Step aside for the next one.');
      }
      return false;
    }
    return true;
  });
  // airborne snow
  k = 0;
  for (const o of chunks) {
    o.vy += GRAVITY * dt;
    o.x += (o.vx + game.wind * 0.15) * dt;
    o.y += o.vy * dt;
    const gx = o.x + boxX,
      gy = o.y + boxY + game.sag;
    if (o.thrown) {
      if (moon.cool <= 0 && run && Math.hypot(gx - moon.x, gy - moon.y) < moon.r + 6) {
        moon.cool = 25;
        moon.hit = 1.6;
        for (let i = 0; i < 3; i++)
          game.gold.push({
            x: clamp(moon.x - boxX + randRange(-90, 90), 10, boxW - 10),
            y: gy - boxY,
            a: randRange(0, 6),
            life: 7,
          });
        say('You woke the moon! Grab the golden flakes.');
        tone(520, 0.4, 0.08, 'sine', 1040);
      }
      const i = ((gx - title.x) / 2) | 0,
        t = title.top[i];
      if (t != null && title.cap[i] > 3 && Math.abs(gy - title.y - t) < 14) shakeTitle();
      for (const s of game.men)
        if (s.land && !s.off && Math.abs(s.x - o.x) < 16 && o.y > s.y - 52 && o.y < s.y) {
          s.v += clamp(o.vx, -400, 400) * 0.09;
          o.thrown = 0;
        }
    }
    if (!o.gone && !dead && o.x >= 0 && o.x <= boxW && o.vy > 0 && o.y >= -heightAt(o.x) && o.y < 30) {
      deposit(o.x, o.m);
      continue;
    }
    const offScreen = gx < -60 || gx > screenW + 60;
    if (!o.gone && (o.x < 0 || o.x > boxW) && (o.y > 24 || offScreen)) {
      o.gone = 1;
      if (run) earn(o.m);
    }
    if (gy > screenH - floorAt(gx)) {
      depositFloor(gx, o.m * 0.5);
      continue;
    }
    if (offScreen) continue;
    chunks[k++] = o;
  }
  chunks.length = k;
  moon.cool -= dt;
  moon.hit = Math.max(0, moon.hit - dt);
  for (const q of popups) q.t += dt;
  keep(popups, (q) => q.t < 1);
  // sliding snow is tuned for 60 steps a second, whatever the screen refresh rate
  game.slide = (game.slide || 0) + dt;
  while (game.slide >= 1 / 61) {
    game.slide -= 1 / 60;
    relax();
  }
  // load, sag and collapse
  const L = (game.load = totalLoad());
  game.sagV += ((L * (floorMax < 20 ? 6 : 17) - game.sag) * 70 - game.sagV * 9) * dt;
  game.sag += game.sagV * dt;
  if (run) game.peak = Math.max(game.peak, L);
  if (run && game.goal && game.out >= game.goal) return winLevel();
  if (run && game.mode !== 'calm') {
    if (L >= 1) {
      if (!game.danger) {
        say('The box is cracking! Clear snow now!');
        tone(140, 0.5, 0.12, 'sawtooth', 70);
      }
      game.danger += dt;
      if (game.danger > 5) collapse();
    } else game.danger = Math.max(0, game.danger - dt * 2);
  }
  if (dead) {
    game.fall += dt;
    if (game.fall > 1.3) openResult();
  }
  if (game.phase === 'won' && (game.fall += dt) > 0.9) openResult();
}
// Machines heat up while they work and stall when they overheat. Both cool down whenever idle.
function runEngine(dt, working) {
  const p = game.p;
  for (const k of ['blower', 'plow']) {
    if (working && k === game.tool) {
      const strain = k === 'plow' ? Math.min(1, (p.heap || 0) / (3000 * toolScale)) * HEAT.strain : 0;
      game.heat[k] += (HEAT[k] + strain) * (1 - HEAT.perRank * game.up[k]) * dt;
      if (game.heat[k] >= 1) {
        game.heat[k] = 0.9;
        game.stall = HEAT.stall;
        say('Overheated! Let go before the gauge fills up. The shovel still works.');
        tone(160, 0.6, 0.12, 'sawtooth', 50);
        hiss(1800, 1.2, 0.12);
      }
    } else game.heat[k] = Math.max(0, game.heat[k] - HEAT.cool * dt);
  }
}
function chopIce() {
  const p = game.p,
    o = game.ice.find((o) => Math.abs(o.x - p.x) < 48 * scale);
  if (!o) return;
  o.hp--;
  o.hit = 0.2;
  p.swing = 0.25;
  const last = !o.hp;
  // a dull knock first, then a bright shatter
  tone(last ? 1900 : 1250 - o.hp * 160, 0.08, 0.08, 'triangle', last ? 900 : 620);
  hiss(last ? 5200 : 3400, last ? 0.4 : 0.1, last ? 0.2 : 0.12);
  if (last)
    [2637, 3136, 3520, 4186, 3729].forEach((f, i) =>
      setTimeout(() => tone(f * randRange(0.97, 1.03), 0.22, 0.03, 'sine'), 30 + i * 45),
    );
  buzz(last ? 35 : 12);
  for (let i = 0; i < (last ? 20 : 5); i++)
    game.splinters.push({
      x: o.x + randRange(-20, 20) * scale,
      y: (o.y ?? 0) - randRange(4, 34) * scale,
      vx: randRange(-1, 1) * (last ? 210 : 130),
      vy: randRange(-300, -60),
      a: randRange(0, TAU),
      spin: randRange(-12, 12),
      r: randRange(2.2, last ? 7.5 : 4) * (0.7 + 0.3 * scale),
      life: randRange(0.9, 1.7),
    });
  if (o.hp) return;
  keep(game.ice, (q) => q !== o);
  pay(ICE.coins, o.x, -heightAt(o.x) - 40);
}
function losePenguin(o) {
  game.lost++;
  buzz(120);
  tone(700, 0.5, 0.12, 'triangle', 180);
  const x = clamp(o.x, 50, boxW - 50);
  if (game.goal) {
    game.out = Math.max(0, game.out - game.goal * PENGUIN.setback);
    popups.push({ x, y: -70, t: 0, s: `Goal -${PENGUIN.setback * 100}%`, bad: 1 });
  } else {
    game.money = Math.max(0, game.money - PENGUIN.fine);
    popups.push({ x, y: -70, t: 0, s: '-' + PENGUIN.fine, bad: 1 });
  }
  say('Wrong way! Lift the blade when a penguin walks toward you.');
}
function collapse() {
  game.phase = 'dead';
  mouse.down = false;
  hiss(120, 1.2, 0.4);
  tone(110, 0.9, 0.15, 'sawtooth', 40);
  for (let i = 0; i < COLS; i += 3) {
    chunks.push({
      x: i * cell,
      y: -snow[i] / 2,
      vx: randRange(-90, 90),
      vy: randRange(-160, 20),
      m: Math.min(90, snow[i] * cell * 3),
      gone: 1,
    });
  }
  snow.fill(0);
  const cleared = `You lasted ${formatClock(game.t)} and cleared ${formatWeight(game.out)} of snow. `;
  if (game.mode === 'levels') {
    saveProgress(game);
    const left = Math.max(1, Math.round((1 - game.out / game.goal) * 100));
    return showResult(
      'The box gave way',
      `You were ${left}% short of the goal. You keep your coins, so upgrade and try again.`,
      'Try again',
    );
  }
  const best = Math.max(+store.get('snowed-under:best') || 0, game.t);
  store.set('snowed-under:best', best);
  showResult(
    'The box gave way',
    cleared + (game.t >= best ? 'A new personal best!' : `Your best is ${formatClock(best)}.`),
    'Play again',
  );
}
function winLevel() {
  const stars = Math.max(1, starsFor(game.peak) - (game.lost > PENGUIN.forgiven ? 1 : 0)),
    before = progress.stars[game.level - 1] || 0,
    bonus = Math.max(0, stars - before) * 15 + (before ? 0 : 20 + game.level * 10);
  game.phase = 'won';
  game.danger = 0;
  mouse.down = false;
  game.p.load = 0;
  progress.stars[game.level - 1] = Math.max(before, stars);
  game.money += bonus;
  saveProgress(game);
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 0.07, 'triangle'), i * 110));
  const tips = { 2: ' The snow blower is now in the shop.', 4: ' The snow plow is now in the shop.' };
  showResult(
    `Level ${game.level} clear`,
    `Peak load ${Math.round(game.peak * 100)}%.` +
      (game.lost > PENGUIN.forgiven
        ? ' Losing more than one penguin cost you a flake.'
        : stars < 3
          ? ` Stay under ${Math.round(STAR_LOAD[stars - 1] * 100)}% for ${stars + 1} stars.`
          : ' Spotless work!') +
      (bonus ? ` Bonus: ${bonus} coins.` : '') +
      ((!before && tips[game.level]) || ''),
    'Next level',
    stars,
  );
}
