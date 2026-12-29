import type { VoiceTuning } from '../types/puppet';

/** Rekaman suara: pemutaran dengan efek, nada/kecepatan/tone kustom, gerak mulut, dan jalur ekspor. */
export type VoiceEffectId =
  | 'normal' | 'anak' | 'raksasa' | 'kakek' | 'robot' | 'monster' | 'gema';

export const DEFAULT_VOICE_TUNING: VoiceTuning = {
  pitchSemitones: 0,
  speed: 1,
  tone: 0,
};

export interface VoiceTuningPreset {
  id: string;
  label: string;
  tuning: VoiceTuning;
}

export const VOICE_TUNING_PRESETS: VoiceTuningPreset[] = [
  { id: 'asli', label: 'Asli', tuning: { pitchSemitones: 0, speed: 1, tone: 0 } },
  { id: 'bocil', label: 'Bocil', tuning: { pitchSemitones: 5, speed: 0.92, tone: 4 } },
  { id: 'cempreng', label: 'Cempreng', tuning: { pitchSemitones: 7, speed: 0.95, tone: 8 } },
  { id: 'ngebass', label: 'Ngebass', tuning: { pitchSemitones: -4, speed: 1.05, tone: -8 } },
  { id: 'kakek', label: 'Kakek', tuning: { pitchSemitones: -2, speed: 0.86, tone: -3 } },
  { id: 'raksasa', label: 'Raksasa', tuning: { pitchSemitones: -7, speed: 1.08, tone: -9 } },
  { id: 'lucu', label: 'Lucu', tuning: { pitchSemitones: 9, speed: 0.88, tone: 6 } },
];

export function normalizeVoiceTuning(tuning?: Partial<VoiceTuning>): VoiceTuning {
  const pitchRaw = Number(tuning?.pitchSemitones);
  const speedRaw = Number(tuning?.speed);
  const toneRaw = Number(tuning?.tone);
  return {
    pitchSemitones: Number.isFinite(pitchRaw) ? Math.max(-12, Math.min(12, Math.round(pitchRaw))) : 0,
    speed: Number.isFinite(speedRaw) ? Math.max(0.7, Math.min(1.5, Number(speedRaw.toFixed(2)))) : 1,
    tone: Number.isFinite(toneRaw) ? Math.max(-10, Math.min(10, Math.round(toneRaw))) : 0,
  };
}

export function isDefaultVoiceTuning(tuning?: Partial<VoiceTuning>): boolean {
  const t = normalizeVoiceTuning(tuning);
  return t.pitchSemitones === 0 && Math.abs(t.speed - 1) < 0.01 && t.tone === 0;
}

export const VOICE_EFFECTS: Array<{ id: VoiceEffectId; label: string; rate: number }> = [
  { id: 'normal', label: 'Asli', rate: 1 },
  { id: 'anak', label: 'Anak kecil', rate: 1.35 },
  { id: 'raksasa', label: 'Raksasa', rate: 0.76 },
  { id: 'kakek', label: 'Kakek', rate: 0.9 },
  { id: 'robot', label: 'Robot', rate: 1 },
  { id: 'monster', label: 'Monster', rate: 0.66 },
  { id: 'gema', label: 'Gema', rate: 1 },
];

export function effectRate(effect: VoiceEffectId = 'normal'): number {
  return VOICE_EFFECTS.find((e) => e.id === effect)?.rate ?? 1;
}

export function getCombinedPlaybackRate(
  effect: VoiceEffectId = 'normal',
  tuning?: Partial<VoiceTuning>
): number {
  const t = normalizeVoiceTuning(tuning);
  const pitchRatio = Math.pow(2, t.pitchSemitones / 12);
  const combined = effectRate(effect) * t.speed * pitchRatio;
  return Math.max(0.45, Math.min(2.6, combined));
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let speakers: GainNode | null = null;
let analyser: AnalyserNode | null = null;
let exportDest: MediaStreamAudioDestinationNode | null = null;
const auxOutputs = new Set<AudioNode>();
let active: { stop: () => void } | null = null;
let fullTrackSource: AudioBufferSourceNode | null = null;
let fullTrackStartCtxTime = 0;
let fullTrackOffsetSec = 0;
let fullTrackDurationSec = 0;
let token = 0;
const cache = new Map<string, AudioBuffer>();

function graph() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    speakers = ctx.createGain();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    master.connect(analyser);
    master.connect(speakers);
    speakers.connect(ctx.destination);
  }
  return { ctx, master: master!, speakers: speakers! };
}

/** Panggil dari klik pengguna supaya browser mengizinkan suara. */
export function unlockAudio(): void {
  void graph().ctx.resume().catch(() => {});
}

export async function loadClip(dataUrl: string): Promise<AudioBuffer> {
  const hit = cache.get(dataUrl);
  if (hit) return hit;
  const bytes = await (await fetch(dataUrl)).arrayBuffer();
  const buffer = await graph().ctx.decodeAudioData(bytes);
  cache.set(dataUrl, buffer);
  return buffer;
}

export function stopClip(): void {
  token += 1;
  active?.stop();
  active = null;
}

export function playClip(
  dataUrl: string,
  effect: VoiceEffectId = 'normal',
  audible = true,
  speed = 1,
  tuning?: Partial<VoiceTuning>,
  onEnded?: () => void,
  onStart?: () => void
): void {
  stopClip();
  const mine = token;
  const start = (buffer: AudioBuffer) => {
    if (mine !== token) return;
    const { ctx, master, speakers } = graph();
    speakers.gain.value = audible ? 1 : 0;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const safeSpeed = Number.isFinite(speed) ? Math.max(0.5, Math.min(3, speed)) : 1;
    const normTuning = normalizeVoiceTuning(tuning);
    source.playbackRate.value = Math.max(
      0.45,
      Math.min(3, getCombinedPlaybackRate(effect, normTuning) * safeSpeed)
    );
    const extras: OscillatorNode[] = [];
    const nodesToDisconnect: AudioNode[] = [];
    let out: AudioNode = source;

    // 2-band EQ Tone: negatif = Bass tebal (ngebass), positif = Treble nyaring (cempreng)
    if (normTuning.tone !== 0) {
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 240;
      lowShelf.gain.value = -normTuning.tone * 1.15;

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 2600;
      highShelf.gain.value = normTuning.tone * 1.15;

      out.connect(lowShelf);
      lowShelf.connect(highShelf);
      nodesToDisconnect.push(lowShelf, highShelf);
      out = highShelf;
    }

    if (effect === 'robot' || effect === 'kakek') {
      const gain = ctx.createGain();
      const osc = ctx.createOscillator();
      const depth = ctx.createGain();
      gain.gain.value = effect === 'robot' ? 0 : 0.75;
      osc.frequency.value = effect === 'robot' ? 55 : 6.5;
      depth.gain.value = effect === 'robot' ? 1 : 0.25;
      osc.connect(depth).connect(gain.gain);
      osc.start();
      extras.push(osc);
      nodesToDisconnect.push(osc, depth, gain);
      out.connect(gain);
      out = gain;
    }
    if (effect === 'monster') {
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 1800;
      nodesToDisconnect.push(low);
      out.connect(low);
      out = low;
    }
    if (effect === 'gema') {
      const delay = ctx.createDelay(1);
      const feedback = ctx.createGain();
      delay.delayTime.value = 0.18;
      feedback.gain.value = 0.35;
      out.connect(delay);
      delay.connect(feedback).connect(delay);
      delay.connect(master);
      nodesToDisconnect.push(delay, feedback);
    }
    out.connect(master);
    nodesToDisconnect.push(source);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      extras.forEach((o) => {
        try {
          o.stop();
        } catch {
          // sudah berhenti
        }
      });
      nodesToDisconnect.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // sudah terputus
        }
      });
      if (mine === token) {
        active = null;
      }
    };

    source.start();
    onStart?.();
    active = {
      stop: () => {
        try {
          source.stop();
        } catch {
          // sudah berhenti
        }
        cleanup();
      },
    };
    source.onended = () => {
      const finishedNaturally = mine === token;
      cleanup();
      if (finishedNaturally) onEnded?.();
    };
  };

  const cached = cache.get(dataUrl);
  if (cached) start(cached);
  else void loadClip(dataUrl).then(start).catch(() => onEnded?.());
}

export function isClipPlaying(): boolean {
  return Boolean(active);
}

/** Bukaan mulut 0..1 dari volume rekaman/Audio Full; null bila tidak ada audio aktif. */
export function getVoiceLevel(): number | null {
  if ((!active && !fullTrackSource) || !analyser) return null;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (const v of data) sum += ((v - 128) / 128) ** 2;
  const rms = Math.sqrt(sum / data.length);
  // Noise gate halus agar mulut menutup rapat saat jeda diam.
  if (rms < 0.018) return 0;
  return Math.min(1, (rms - 0.018) * 7.2);
}

export function startAudioCapture(): MediaStream {
  const { ctx, master } = graph();
  exportDest = ctx.createMediaStreamDestination();
  master.connect(exportDest);
  for (const aux of auxOutputs) {
    try {
      aux.connect(exportDest);
    } catch {
      // sudah terhubung
    }
  }
  return exportDest.stream;
}

export function stopAudioCapture(): void {
  if (exportDest) {
    try {
      master?.disconnect(exportDest);
    } catch {
      // sudah terputus
    }
    for (const aux of auxOutputs) {
      try {
        aux.disconnect(exportDest);
      } catch {
        // sudah terputus
      }
    }
  }
  exportDest = null;
}

/** Akses AudioContext bersama & sambungkan jalur audio latar ke speaker + rekaman video (tanpa memicu gerak mulut). */
export function getSharedAudioContext(): AudioContext {
  return graph().ctx;
}

export function registerAuxAudioOutput(node: AudioNode): () => void {
  const { ctx } = graph();
  auxOutputs.add(node);
  node.connect(ctx.destination);
  if (exportDest) {
    try {
      node.connect(exportDest);
    } catch {
      // sudah terhubung
    }
  }
  return () => {
    auxOutputs.delete(node);
    try {
      node.disconnect(ctx.destination);
    } catch {
      // sudah terputus
    }
    if (exportDest) {
      try {
        node.disconnect(exportDest);
      } catch {
        // sudah terputus
      }
    }
  };
}

/** Putar satu audio utuh melalui jalur master agar ikut tertangkap saat ekspor video. */
export async function playFullTrack(dataUrl: string, offsetSec = 0): Promise<void> {
  stopFullTrack();
  const buffer = await loadClip(dataUrl);
  const { ctx, master, speakers } = graph();
  speakers.gain.value = 1;
  await ctx.resume();
  const safeOffset = Number.isFinite(offsetSec)
    ? Math.max(0, Math.min(Math.max(0, buffer.duration - 0.05), offsetSec))
    : 0;
  if (safeOffset >= buffer.duration - 0.05) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  fullTrackSource = source;
  fullTrackOffsetSec = safeOffset;
  fullTrackDurationSec = buffer.duration;
  fullTrackStartCtxTime = ctx.currentTime;
  source.onended = () => {
    if (fullTrackSource === source) {
      fullTrackSource = null;
      fullTrackStartCtxTime = 0;
      fullTrackOffsetSec = 0;
      fullTrackDurationSec = 0;
    }
  };
  source.start(0, safeOffset);
}

export function stopFullTrack(): void {
  if (!fullTrackSource) return;
  try { fullTrackSource.stop(); } catch { /* sudah berhenti */ }
  try { fullTrackSource.disconnect(); } catch { /* sudah terputus */ }
  fullTrackSource = null;
  fullTrackStartCtxTime = 0;
  fullTrackOffsetSec = 0;
  fullTrackDurationSec = 0;
}

/** Posisi detik akurat dari AudioContext saat Audio Full sedang diputar (master clock). */
export function getFullTrackTime(): number | null {
  if (!fullTrackSource || !ctx) return null;
  const elapsed = Math.max(0, ctx.currentTime - fullTrackStartCtxTime);
  const pos = fullTrackOffsetSec + elapsed;
  return fullTrackDurationSec > 0 ? Math.min(fullTrackDurationSec, pos) : pos;
}

export function isFullTrackPlaying(): boolean {
  return Boolean(fullTrackSource);
}
