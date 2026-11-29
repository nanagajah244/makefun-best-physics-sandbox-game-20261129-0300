// audio.js — RIVET FALLS synthesized sound: no audio files, all WebAudio.
// One clear job: tiny bleeps for place, snap, explosion and win.
let ctx = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

function blip(freq, dur, type, gain) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {
    // sound is decoration; never break the game
  }
}

export function playPlaceSound() { blip(660, 0.08, 'square', 0.05); }
export function playSnapSound() { blip(140, 0.25, 'sawtooth', 0.09); blip(90, 0.3, 'sawtooth', 0.07); }
export function playBoomSound() { blip(60, 0.5, 'sawtooth', 0.12); }
export function playWinSound() {
  blip(523, 0.15, 'sine', 0.08);
  setTimeout(() => blip(659, 0.15, 'sine', 0.08), 140);
  setTimeout(() => blip(784, 0.3, 'sine', 0.1), 280);
}
