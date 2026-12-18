// Moonpetal sound: tiny WebAudio synth, no audio files.
// Paper-and-bamboo palette: soft plucks for cards, a wooden knock for attacks,
// a paper tear for deaths, and a pentatonic chime arpeggio for victory.

let ctx = null;
let enabled = true;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = on;
  return enabled;
}

export function soundEnabled() {
  return enabled;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (!enabled) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, freq, delay) {
  if (!enabled) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq || 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain || 0.1, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noiseBurst(0.09, 0.05, 2400); },
  play() { tone(523.25, 0.16, 'triangle', 0.12); tone(783.99, 0.2, 'sine', 0.08, null, 0.05); noiseBurst(0.07, 0.04, 1800); },
  resonance() { tone(880, 0.22, 'sine', 0.1); tone(1318.5, 0.3, 'sine', 0.09, null, 0.07); },
  attack() { noiseBurst(0.12, 0.14, 500); tone(180, 0.14, 'triangle', 0.14, 90); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.05, 140); },
  death() { noiseBurst(0.28, 0.12, 700); tone(392, 0.3, 'sine', 0.07, 196); },
  heal() { tone(659.25, 0.25, 'sine', 0.09); tone(987.77, 0.32, 'sine', 0.08, null, 0.08); },
  spell() { tone(440, 0.3, 'sine', 0.09, 880); noiseBurst(0.2, 0.05, 3200, 0.03); },
  ward() { tone(1174.66, 0.18, 'sine', 0.1); tone(1567.98, 0.22, 'sine', 0.07, null, 0.05); },
  select() { tone(740, 0.07, 'triangle', 0.06); },
  error() { tone(196, 0.16, 'square', 0.04); },
  turn() { tone(587.33, 0.14, 'triangle', 0.08); },
  win() {
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
      tone(f, 0.5, 'sine', 0.11, null, i * 0.11);
      tone(f * 2, 0.3, 'sine', 0.04, null, i * 0.11);
    });
  },
  lose() {
    [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.1, null, i * 0.16));
  },
};
