/**
 * Procedural sound effects via Web Audio API. No asset files required.
 * Unlock required on first user interaction (handled by game tap).
 */

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  return ctx;
}

export function unlockAudio(): void {
  const c = getContext();
  if (c?.state === 'suspended') c.resume();
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  decay = true
): void {
  const c = getContext();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now);
  if (decay) {
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  } else {
    gain.gain.setValueAtTime(volume, now + duration * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  }
  osc.start(now);
  osc.stop(now + duration);
}

export function playShoot(): void {
  const c = getContext();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.06);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playHitSame(): void {
  playTone(880, 0.06, 'sine', 0.12);
  setTimeout(() => playTone(1320, 0.05, 'sine', 0.08), 30);
}

export function playHitWrong(): void {
  playTone(180, 0.12, 'triangle', 0.1);
  setTimeout(() => playTone(120, 0.08, 'sine', 0.06), 40);
}

export function playExplosion(combo = 1): void {
  const c = getContext();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = 'sawtooth';
  const baseFreq = 140 + Math.min(combo * 8, 40);
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.start(now);
  osc.stop(now + 0.28);
  if (combo >= 2) {
    const osc2 = c.createOscillator();
    const gain2 = c.createGain();
    osc2.connect(gain2);
    gain2.connect(c.destination);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(200 + combo * 15, now);
    osc2.frequency.exponentialRampToValueAtTime(80, now + 0.12);
    gain2.gain.setValueAtTime(0.08, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc2.start(now);
    osc2.stop(now + 0.15);
  }
}

export function playGameOver(): void {
  const c = getContext();
  if (!c) return;
  const now = c.currentTime;
  [260, 220, 180].forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.start(now + i * 0.12);
    osc.stop(now + 0.5);
  });
}
