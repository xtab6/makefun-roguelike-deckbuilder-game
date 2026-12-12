// Synthesised sound effects (WebAudio, no audio files). The context is created
// on the first user gesture; every cue is a short oscillator blip.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freqStart, freqEnd, duration, type, volume) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration);
}

/** Play a named cue: play, hit, hurt, skill, win, lose, click, reward. */
export function playCue(name) {
  switch (name) {
    case 'play': blip(520, 760, 0.08, 'triangle', 0.12); break;
    case 'hit': blip(180, 60, 0.16, 'square', 0.14); break;
    case 'hurt': blip(140, 50, 0.28, 'sawtooth', 0.16); break;
    case 'skill': blip(660, 990, 0.12, 'sine', 0.12); break;
    case 'click': blip(880, 880, 0.04, 'sine', 0.08); break;
    case 'reward': blip(520, 520, 0.09, 'sine', 0.12); setTimeout(() => blip(780, 780, 0.12, 'sine', 0.12), 90); break;
    case 'win': blip(392, 392, 0.12, 'triangle', 0.14); setTimeout(() => blip(523, 523, 0.12, 'triangle', 0.14), 110); setTimeout(() => blip(659, 659, 0.2, 'triangle', 0.14), 220); break;
    case 'lose': blip(220, 110, 0.4, 'sawtooth', 0.12); break;
    default: break;
  }
}
