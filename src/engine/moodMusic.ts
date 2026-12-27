import type { MoodMusicId } from '../types/puppet';
import { getSharedAudioContext, registerAuxAudioOutput } from './voiceAudio';

export interface MoodMusicMeta {
  id: MoodMusicId;
  label: string;
  desc: string;
  keywords: string[];
  isStinger?: boolean;
}

export const MOOD_MUSIC_LIST: ReadonlyArray<MoodMusicMeta> = [
  {
    id: 'santai',
    label: 'Santai',
    desc: 'hangat & rileks (ngobrol santai, warung, rumah)',
    keywords: ['santai', 'rileks', 'hangat', 'damai', 'tenang', 'nyaman', 'akrab', 'biasa', 'normal', 'pagi', 'sore', 'warung', 'acoustic'],
  },
  {
    id: 'lucu',
    label: 'Lucu',
    desc: 'kocak & memantul (komedi, salah paham, tingkah aneh)',
    keywords: ['lucu', 'kocak', 'komedi', 'humor', 'ngakak', 'konyol', 'iseng', 'jenaka', 'quirky', 'nyeleneh', 'aneh'],
  },
  {
    id: 'ceria',
    label: 'Ceria',
    desc: 'semangat & gembira (kabar baik, pesta, akhir bahagia)',
    keywords: ['ceria', 'bahagia', 'gembira', 'senang', 'riang', 'hepi', 'happy', 'menang', 'sukses', 'pesta', 'seru bahagia'],
  },
  {
    id: 'kaget',
    label: 'Kaget!',
    desc: 'efek kejutan pendek (jeng-jeng / plot twist)',
    keywords: ['kaget', 'terkejut', 'syok', 'shock', 'jeng', 'jeng-jeng', 'plot twist', 'kejutan', 'wow', 'waduh', 'astaga', 'bam', 'boom'],
    isStinger: true,
  },
  {
    id: 'marah',
    label: 'Marah',
    desc: 'tegang & tajam (debat, konflik panas, emosi)',
    keywords: ['marah', 'kesal', 'geram', 'emosi', 'berantem', 'debat', 'konflik', 'panas', 'ngamuk', 'angry', 'tawuran'],
  },
  {
    id: 'degdegan',
    label: 'Deg-degan',
    desc: 'detak jantung & cemas (menunggu rahasia, ketahuan, panik)',
    keywords: ['degdegan', 'deg-degan', 'deg degan', 'tegang', 'cemas', 'panik', 'grogi', 'jantung', 'gugup', 'takut', 'ketahuan', 'suspense'],
  },
  {
    id: 'sedih',
    label: 'Sedih',
    desc: 'pelan & menyentuh (haru, kecewa, minta maaf)',
    keywords: ['sedih', 'haru', 'terharu', 'galau', 'kecewa', 'menangis', 'nangis', 'pilu', 'murung', 'sad', 'melow', 'mellow'],
  },
  {
    id: 'seru',
    label: 'Seru',
    desc: 'bertenaga & cepat (kejar-kejaran, aksi, tantangan)',
    keywords: ['seru', 'aksi', 'action', 'cepat', 'kejar', 'lari', 'petualangan', 'tantangan', 'lomba', 'semangat', 'gas', 'epick', 'epik', 'epic'],
  },
  {
    id: 'misteri',
    label: 'Misteri',
    desc: 'malam & penasaran (rahasia, horor ringan, mengendap)',
    keywords: ['misteri', 'misterius', 'horor', 'seram', 'angker', 'malam', 'gelap', 'penasaran', 'rahasia', 'curiga', 'mengendap', 'spooky'],
  },
  {
    id: 'mati',
    label: 'Mati',
    desc: 'matikan musik latar perlahan',
    keywords: ['mati', 'stop', 'berhenti', 'hening', 'diam', 'sunyi', 'off', 'senyap', 'tanpa musik', 'kosong'],
  },
];

export function matchMoodMusic(raw: string): MoodMusicId | undefined {
  const norm = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return undefined;

  for (const m of MOOD_MUSIC_LIST) {
    if (norm === m.id) return m.id;
  }
  let best: { id: MoodMusicId; len: number } | null = null;
  for (const m of MOOD_MUSIC_LIST) {
    for (const kw of m.keywords) {
      if (norm.includes(kw) && (!best || kw.length > best.len)) {
        best = { id: m.id, len: kw.length };
      }
    }
  }
  return best?.id;
}

export function getMoodMusicLabel(id?: MoodMusicId): string {
  if (!id) return 'Mati';
  return MOOD_MUSIC_LIST.find((m) => m.id === id)?.label ?? id;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Persistent audio bus for background music & stingers
let busGain: GainNode | null = null;
let duckGain: GainNode | null = null;
let unregisterAux: (() => void) | null = null;

let activeMood: MoodMusicId = 'mati';
let baseVolume = 0.45;
let isDucked = false;
let loopTimer: number | null = null;
let stepIdx = 0;
let stingerOnlyTimer: number | null = null;

function ensureBus(): { ctx: AudioContext; out: GainNode } {
  const ctx = getSharedAudioContext();
  if (!busGain || !duckGain) {
    busGain = ctx.createGain();
    duckGain = ctx.createGain();
    busGain.gain.value = baseVolume;
    duckGain.gain.value = isDucked ? 0.34 : 1;
    busGain.connect(duckGain);
    unregisterAux = registerAuxAudioOutput(duckGain);
  }
  void ctx.resume().catch(() => {});
  return { ctx, out: busGain };
}

function playTone(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    gain: number;
    attack?: number;
    dur: number;
    filterHz?: number;
    filterType?: BiquadFilterType;
    when?: number;
    detune?: number;
  }
): void {
  const now = opts.when ?? ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.endFreq), now + opts.dur);
  }
  if (opts.detune) {
    osc.detune.setValueAtTime(opts.detune, now);
  }

  const atk = Math.min(opts.attack ?? 0.015, opts.dur * 0.4);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(opts.gain, now + atk);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);

  if (opts.filterHz) {
    const flt = ctx.createBiquadFilter();
    flt.type = opts.filterType ?? 'lowpass';
    flt.frequency.setValueAtTime(opts.filterHz, now);
    osc.connect(flt);
    flt.connect(amp);
  } else {
    osc.connect(amp);
  }
  amp.connect(dest);
  osc.start(now);
  osc.stop(now + opts.dur + 0.04);
}

function playKick(ctx: AudioContext, dest: AudioNode, gain: number, when = ctx.currentTime, deep = false): void {
  playTone(ctx, dest, {
    freq: deep ? 95 : 130,
    endFreq: deep ? 36 : 42,
    type: 'sine',
    gain,
    attack: 0.006,
    dur: deep ? 0.24 : 0.16,
    when,
  });
}

function playNoiseTick(ctx: AudioContext, dest: AudioNode, gain: number, freq = 3800, dur = 0.035): void {
  const len = Math.max(128, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = 'highpass';
  flt.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(flt).connect(amp).connect(dest);
  src.start();
}

function triggerShockStinger(ctx: AudioContext, out: AudioNode): void {
  const now = ctx.currentTime;
  // Punchy dramatic orchestral hit ("JENG!") + brief high shock shimmer
  playKick(ctx, out, 0.55, now, true);
  playTone(ctx, out, { freq: midiToHz(38), type: 'sawtooth', gain: 0.24, attack: 0.008, dur: 0.72, filterHz: 950, when: now });
  playTone(ctx, out, { freq: midiToHz(45), type: 'sawtooth', gain: 0.2, attack: 0.008, dur: 0.68, filterHz: 1100, when: now });
  playTone(ctx, out, { freq: midiToHz(50), type: 'sawtooth', gain: 0.18, attack: 0.008, dur: 0.65, filterHz: 1400, when: now });
  // Diminished shock stab for comedic surprise
  playTone(ctx, out, { freq: midiToHz(62), type: 'triangle', gain: 0.22, attack: 0.006, dur: 0.62, filterHz: 2200, when: now });
  playTone(ctx, out, { freq: midiToHz(65), type: 'triangle', gain: 0.19, attack: 0.006, dur: 0.62, filterHz: 2400, when: now });
  playTone(ctx, out, { freq: midiToHz(68), type: 'sawtooth', gain: 0.16, attack: 0.006, dur: 0.6, filterHz: 2600, when: now });
  // Quick upward zip accent
  playTone(ctx, out, { freq: 520, endFreq: 1180, type: 'sine', gain: 0.1, attack: 0.005, dur: 0.11, when: now });
  playNoiseTick(ctx, out, 0.16, 1800, 0.12);
}

function getMoodIntervalMs(mood: MoodMusicId): number {
  switch (mood) {
    case 'santai': return 340;
    case 'lucu': return 245;
    case 'ceria': return 255;
    case 'marah': return 230;
    case 'degdegan': return 310;
    case 'sedih': return 680;
    case 'seru': return 215;
    case 'misteri': return 540;
    default: return 360;
  }
}

function playLoopStep(mood: MoodMusicId, idx: number, ctx: AudioContext, out: AudioNode): void {
  if (mood === 'santai') {
    const chords = [
      [48, 55, 60, 64], // C
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [43, 50, 55, 59], // G
    ];
    const bar = Math.floor(idx / 8) % chords.length;
    const beat = idx % 8;
    const chord = chords[bar];
    if (beat === 0) {
      playTone(ctx, out, { freq: midiToHz(chord[0]), type: 'sine', gain: 0.22, dur: 1.5, filterHz: 600 });
      playTone(ctx, out, { freq: midiToHz(chord[2]), type: 'triangle', gain: 0.09, dur: 1.1, filterHz: 1100 });
    }
    const pattern = [2, 3, 2, 1, 3, 2, 1, 3];
    const note = chord[pattern[beat]];
    playTone(ctx, out, { freq: midiToHz(note + (beat === 4 ? 12 : 0)), type: 'triangle', gain: 0.11, attack: 0.012, dur: 0.42, filterHz: 1400 });
    return;
  }

  if (mood === 'lucu') {
    const bass = [48, 43, 45, 41];
    const melody = [
      [72, 0, 76, 79, 76, 0, 74, 72],
      [71, 0, 74, 79, 74, 0, 72, 71],
      [69, 0, 72, 76, 72, 0, 74, 76],
      [67, 72, 74, 0, 76, 74, 72, 0],
    ];
    const bar = Math.floor(idx / 8) % bass.length;
    const beat = idx % 8;
    if (beat === 0 || beat === 4) {
      playTone(ctx, out, { freq: midiToHz(bass[bar] + (beat === 4 ? 7 : 0)), type: 'triangle', gain: 0.22, dur: 0.18, filterHz: 650 });
    }
    if (beat === 2 || beat === 6) {
      playTone(ctx, out, { freq: midiToHz(bass[bar] + 12), type: 'sine', gain: 0.1, dur: 0.12 });
    }
    const m = melody[bar][beat];
    if (m > 0) {
      playTone(ctx, out, { freq: midiToHz(m), type: 'sine', gain: 0.14, attack: 0.008, dur: 0.17 });
      playTone(ctx, out, { freq: midiToHz(m), type: 'triangle', gain: 0.06, attack: 0.006, dur: 0.12, filterHz: 2200 });
    }
    if (beat === 7 && bar === 3) {
      playTone(ctx, out, { freq: 520, endFreq: 860, type: 'sine', gain: 0.07, dur: 0.11 });
    }
    return;
  }

  if (mood === 'ceria') {
    const prog = [
      [48, 60, 64, 67],
      [43, 59, 62, 67],
      [45, 60, 64, 69],
      [41, 57, 60, 65],
    ];
    const bar = Math.floor(idx / 8) % prog.length;
    const beat = idx % 8;
    const c = prog[bar];
    if (beat === 0 || beat === 4) playKick(ctx, out, 0.22);
    if (beat === 2 || beat === 6) playNoiseTick(ctx, out, 0.055, 4200, 0.03);
    const arp = [0, 2, 1, 3, 2, 3, 1, 2];
    playTone(ctx, out, {
      freq: midiToHz(c[arp[beat]] + (beat >= 4 ? 12 : 0)),
      type: 'triangle',
      gain: 0.13,
      attack: 0.01,
      dur: 0.28,
      filterHz: 2000,
    });
    return;
  }

  if (mood === 'marah') {
    const roots = [38, 38, 41, 40]; // D - D - F - E
    const bar = Math.floor(idx / 8) % roots.length;
    const beat = idx % 8;
    const r = roots[bar];
    if (beat % 2 === 0) {
      playKick(ctx, out, 0.34, ctx.currentTime, true);
      playTone(ctx, out, { freq: midiToHz(r), type: 'sawtooth', gain: 0.18, dur: 0.24, filterHz: 750 });
      playTone(ctx, out, { freq: midiToHz(r + 7), type: 'sawtooth', gain: 0.12, dur: 0.22, filterHz: 850 });
    }
    if (beat === 2 || beat === 6) {
      playNoiseTick(ctx, out, 0.09, 1900, 0.05);
    }
    if (beat === 3 || beat === 7) {
      playTone(ctx, out, { freq: midiToHz(r + 13), type: 'sawtooth', gain: 0.08, dur: 0.16, filterHz: 1400 });
    }
    return;
  }

  if (mood === 'degdegan') {
    const beat = idx % 8;
    // Realistic heartbeat lub-dub
    if (beat === 0) playKick(ctx, out, 0.42, ctx.currentTime, true);
    if (beat === 1) playKick(ctx, out, 0.26, ctx.currentTime, true);
    if (beat === 4) playKick(ctx, out, 0.38, ctx.currentTime, true);
    if (beat === 5) playKick(ctx, out, 0.22, ctx.currentTime, true);
    // Suspense clock tick
    playNoiseTick(ctx, out, beat % 2 === 0 ? 0.055 : 0.032, 3400, 0.028);
    // Eerie minor tension drone pulse
    if (beat === 0) {
      playTone(ctx, out, { freq: midiToHz(45), type: 'sawtooth', gain: 0.075, dur: 1.9, filterHz: 380 });
      playTone(ctx, out, { freq: midiToHz(51), type: 'sine', gain: 0.06, dur: 1.9 });
    }
    if (beat === 6) {
      playTone(ctx, out, { freq: midiToHz(69), type: 'sine', gain: 0.055, dur: 0.35 });
    }
    return;
  }

  if (mood === 'sedih') {
    const chords = [
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [48, 55, 60, 64], // C
      [43, 50, 55, 59], // G
    ];
    const bar = Math.floor(idx / 4) % chords.length;
    const beat = idx % 4;
    const c = chords[bar];
    if (beat === 0) {
      playTone(ctx, out, { freq: midiToHz(c[0]), type: 'sine', gain: 0.2, attack: 0.06, dur: 2.3 });
      playTone(ctx, out, { freq: midiToHz(c[1]), type: 'triangle', gain: 0.09, attack: 0.08, dur: 2.1, filterHz: 900 });
    }
    const n = c[[2, 3, 2, 1][beat]] + 12;
    playTone(ctx, out, { freq: midiToHz(n), type: 'sine', gain: 0.1, attack: 0.04, dur: 1.05 });
    return;
  }

  if (mood === 'seru') {
    const roots = [45, 45, 41, 43];
    const bar = Math.floor(idx / 8) % roots.length;
    const beat = idx % 8;
    const r = roots[bar];
    if (beat === 0 || beat === 3 || beat === 6) playKick(ctx, out, 0.3);
    if (beat === 2 || beat === 6) playNoiseTick(ctx, out, 0.075, 2900, 0.04);
    const riff = [0, 7, 12, 7, 10, 7, 12, 15];
    playTone(ctx, out, {
      freq: midiToHz(r + riff[beat]),
      type: 'sawtooth',
      gain: beat % 2 === 0 ? 0.13 : 0.095,
      dur: 0.18,
      filterHz: 1500,
    });
    if (beat === 0) {
      playTone(ctx, out, { freq: midiToHz(r + 24), type: 'triangle', gain: 0.09, dur: 0.45 });
    }
    return;
  }

  if (mood === 'misteri') {
    const beat = idx % 8;
    if (beat === 0) {
      playTone(ctx, out, { freq: midiToHz(38), type: 'sine', gain: 0.18, attack: 0.18, dur: 3.6 });
      playTone(ctx, out, { freq: midiToHz(44), type: 'triangle', gain: 0.06, attack: 0.2, dur: 3.4, filterHz: 420 });
    }
    const bellNotes = [74, 0, 77, 0, 73, 0, 70, 0];
    const b = bellNotes[beat];
    if (b > 0) {
      playTone(ctx, out, { freq: midiToHz(b), type: 'sine', gain: 0.09, attack: 0.02, dur: 1.1 });
      playTone(ctx, out, { freq: midiToHz(b + 12), type: 'sine', gain: 0.035, attack: 0.015, dur: 0.75 });
    }
  }
}

function clearLoopTimer(): void {
  if (loopTimer !== null) {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
  if (stingerOnlyTimer !== null) {
    window.clearTimeout(stingerOnlyTimer);
    stingerOnlyTimer = null;
  }
}

export function setMoodMusicVolume(vol: number): void {
  baseVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
  if (busGain) {
    const ctx = getSharedAudioContext();
    busGain.gain.cancelScheduledValues(ctx.currentTime);
    busGain.gain.setTargetAtTime(baseVolume, ctx.currentTime, 0.08);
  }
}

export function setMoodMusicDucking(ducking: boolean): void {
  if (isDucked === ducking) return;
  isDucked = ducking;
  if (duckGain) {
    const ctx = getSharedAudioContext();
    duckGain.gain.cancelScheduledValues(ctx.currentTime);
    duckGain.gain.setTargetAtTime(ducking ? 0.34 : 1, ctx.currentTime, ducking ? 0.1 : 0.24);
  }
}

export function stopMoodMusic(fadeSec = 0.35): void {
  clearLoopTimer();
  activeMood = 'mati';
  if (!busGain) return;
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  busGain.gain.cancelScheduledValues(now);
  busGain.gain.setValueAtTime(Math.max(0.0001, busGain.gain.value), now);
  busGain.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fadeSec));
}

export function playMoodMusic(mood: MoodMusicId, volume?: number): void {
  if (typeof volume === 'number') {
    baseVolume = Math.max(0, Math.min(1, volume));
  }
  if (mood === 'mati') {
    stopMoodMusic(0.45);
    return;
  }

  const { ctx, out } = ensureBus();
  const now = ctx.currentTime;

  if (mood === 'kaget') {
    if (baseVolume <= 0.001) return;
    // Punchy stinger hit that briefly dips active loop without erasing or overriding user volume
    const wasMood = activeMood;
    const hitVolume = Math.min(1, baseVolume * 1.15);
    if (duckGain) {
      duckGain.gain.cancelScheduledValues(now);
      duckGain.gain.setValueAtTime(1, now);
    }
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(hitVolume, now, 0.015);
    triggerShockStinger(ctx, out);
    if (wasMood === 'mati' || wasMood === 'kaget') {
      if (stingerOnlyTimer !== null) window.clearTimeout(stingerOnlyTimer);
      stingerOnlyTimer = window.setTimeout(() => {
        stingerOnlyTimer = null;
        if (busGain) {
          busGain.gain.setTargetAtTime(baseVolume, ctx.currentTime, 0.12);
        }
        if (activeMood === 'mati' && duckGain) {
          duckGain.gain.setTargetAtTime(isDucked ? 0.34 : 1, ctx.currentTime, 0.12);
        }
      }, 950);
    } else {
      out.gain.setTargetAtTime(baseVolume, now + 0.85, 0.18);
      if (duckGain) {
        duckGain.gain.setTargetAtTime(isDucked ? 0.34 : 1, now + 0.85, 0.2);
      }
    }
    return;
  }

  if (activeMood === mood && loopTimer !== null) {
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(baseVolume, now, 0.15);
    return;
  }

  clearLoopTimer();
  activeMood = mood;
  stepIdx = 0;

  out.gain.cancelScheduledValues(now);
  out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now);
  out.gain.linearRampToValueAtTime(baseVolume, now + 0.22);

  // Trigger beat 0 immediately so the mood shifts without lag
  playLoopStep(mood, stepIdx, ctx, out);
  stepIdx += 1;

  loopTimer = window.setInterval(() => {
    if (activeMood !== mood) {
      clearLoopTimer();
      return;
    }
    if (ctx.state !== 'running') return;
    playLoopStep(mood, stepIdx, ctx, out);
    stepIdx += 1;
  }, getMoodIntervalMs(mood));
}

export function getActiveMoodMusic(): MoodMusicId {
  return activeMood;
}

export function disposeMoodMusic(): void {
  clearLoopTimer();
  activeMood = 'mati';
  if (unregisterAux) {
    unregisterAux();
    unregisterAux = null;
  }
  busGain = null;
  duckGain = null;
}
