import { getSharedAudioContext, registerAuxAudioOutput } from './voiceAudio';

export type CartoonSfxId =
  | 'pop'
  | 'boing'
  | 'whoosh'
  | 'bonk'
  | 'twinkle'
  | 'cricket'
  | 'snore'
  | 'scream'
  | 'thunder';

let sfxBus: GainNode | null = null;
let unregisterSfxAux: (() => void) | null = null;
let sfxEnabled = true;
let sfxVolume = 0.55;
const lastPlayedAt = new Map<CartoonSfxId, number>();

function ensureSfxBus(): { ctx: AudioContext; out: GainNode } | null {
  try {
    const ctx = getSharedAudioContext();
    if (!sfxBus) {
      sfxBus = ctx.createGain();
      sfxBus.gain.value = sfxEnabled ? sfxVolume : 0;
      unregisterSfxAux = registerAuxAudioOutput(sfxBus);
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return null;
    return { ctx, out: sfxBus };
  } catch {
    return null;
  }
}

export function setCartoonSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
  if (sfxBus) {
    try {
      const ctx = getSharedAudioContext();
      sfxBus.gain.setTargetAtTime(enabled ? sfxVolume : 0, ctx.currentTime, 0.03);
    } catch {
      sfxBus.gain.value = enabled ? sfxVolume : 0;
    }
  }
}

export function setCartoonSfxVolume(vol: number): void {
  sfxVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.55));
  if (sfxBus && sfxEnabled) {
    try {
      const ctx = getSharedAudioContext();
      sfxBus.gain.setTargetAtTime(sfxVolume, ctx.currentTime, 0.03);
    } catch {
      sfxBus.gain.value = sfxVolume;
    }
  }
}

function makeNoiseBuffer(ctx: AudioContext, dur: number): AudioBuffer {
  const len = Math.max(128, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

/**
 * Memutar efek suara kartun otomatis (pop, boing, whoosh, bonk, twinkle, cricket, snore, scream, thunder).
 * Melalui auxiliary bus sehingga ikut terekam saat ekspor video namun TIDAK memicu gerakan mulut.
 */
export function playCartoonSfx(id: CartoonSfxId, cooldownMs = 260): void {
  if (!sfxEnabled || sfxVolume <= 0.01) return;
  const nowMs = performance.now();
  const prev = lastPlayedAt.get(id) ?? 0;
  if (nowMs - prev < cooldownMs) return;
  lastPlayedAt.set(id, nowMs);

  const bus = ensureSfxBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  if (id === 'pop') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.07);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.13);
    return;
  }

  if (id === 'boing') {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.36);
    lfo.frequency.setValueAtTime(18, now);
    lfoGain.gain.setValueAtTime(42, now);
    lfo.connect(lfoGain).connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(g).connect(out);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.42);
    osc.stop(now + 0.42);
    return;
  }

  if (id === 'whoosh') {
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.28);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 1.6;
    flt.frequency.setValueAtTime(260, now);
    flt.frequency.exponentialRampToValueAtTime(1800, now + 0.12);
    flt.frequency.exponentialRampToValueAtTime(420, now + 0.26);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    src.connect(flt).connect(g).connect(out);
    src.start(now);
    return;
  }

  if (id === 'bonk') {
    // Classic comic wood/hollow bonk
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.24);

    // Subtle slap crack
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.09);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1200;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    src.connect(flt).connect(ng).connect(out);
    src.start(now);
    return;
  }

  if (id === 'twinkle') {
    const notes = [880, 1175, 1397, 1760];
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
    return;
  }

  if (id === 'cricket') {
    for (let chirp = 0; chirp < 3; chirp++) {
      const t = now + chirp * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4200, t);
      osc.frequency.setValueAtTime(4450, t + 0.025);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.08);
    }
    return;
  }

  if (id === 'snore') {
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 0.55);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 3;
    flt.frequency.setValueAtTime(190, now);
    flt.frequency.linearRampToValueAtTime(280, now + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    src.connect(flt).connect(g).connect(out);
    src.start(now);
    return;
  }

  if (id === 'scream') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.28);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.15, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(flt).connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.32);
    return;
  }

  if (id === 'thunder') {
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 1.3);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(950, now);
    flt.frequency.exponentialRampToValueAtTime(120, now + 1.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.28);
    src.connect(flt).connect(g).connect(out);
    src.start(now);
  }
}

export function disposeCartoonSfx(): void {
  if (unregisterSfxAux) {
    unregisterSfxAux();
    unregisterSfxAux = null;
  }
  sfxBus = null;
  lastPlayedAt.clear();
}
