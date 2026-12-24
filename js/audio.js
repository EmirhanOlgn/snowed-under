import { rand, store } from './utils.js';

let muted = store.get('snowed-under:sound') === '0';
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  store.set('snowed-under:sound', muted ? '0' : '1');
  unlockAudio();
}

// Everything is synthesised, there are no audio files.
let ac, noise;
export function unlockAudio() {
  if (ac?.state === 'suspended') ac.resume(); // iOS suspends sound in the background
  if (ac || muted) return;
  try {
    ac = new AudioContext();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
  } catch {
    ac = null;
  }
}
export function hiss(f, len, vol) {
  if (!ac || muted) return;
  const s = ac.createBufferSource(),
    q = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime;
  s.buffer = noise;
  q.type = 'bandpass';
  q.frequency.value = f;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(q).connect(g).connect(ac.destination);
  s.start(t, rand() * 0.5, len);
}
export function tone(f, len = 0.12, vol = 0.06, type = 'sine', to = f) {
  if (!ac || muted) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + len);
}
