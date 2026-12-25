/** Rekaman suara: pemutaran dengan efek, gerak mulut, dan jalur audio untuk ekspor. */
export type VoiceEffectId =
  | 'normal' | 'anak' | 'raksasa' | 'kakek' | 'robot' | 'monster' | 'gema';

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

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let speakers: GainNode | null = null;
let analyser: AnalyserNode | null = null;
let exportDest: MediaStreamAudioDestinationNode | null = null;
let active: { stop: () => void } | null = null;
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

export function playClip(dataUrl: string, effect: VoiceEffectId = 'normal', audible = true): void {
  stopClip();
  const mine = token;
  const start = (buffer: AudioBuffer) => {
    if (mine !== token) return;
    const { ctx, master, speakers } = graph();
    speakers.gain.value = audible ? 1 : 0;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = effectRate(effect);
    const extras: OscillatorNode[] = [];
    let out: AudioNode = source;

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
      out.connect(gain);
      out = gain;
    }
    if (effect === 'monster') {
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 1800;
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
    }
    out.connect(master);
    source.start();
    active = {
      stop: () => {
        try {
          source.stop();
          extras.forEach((o) => o.stop());
        } catch {
          // sudah berhenti
        }
        out.disconnect();
      },
    };
    source.onended = () => extras.forEach((o) => o.stop());
  };

  const cached = cache.get(dataUrl);
  if (cached) start(cached);
  else void loadClip(dataUrl).then(start).catch(() => {});
}

/** Bukaan mulut 0..1 dari volume rekaman; null bila tidak ada rekaman yang diputar. */
export function getVoiceLevel(): number | null {
  if (!active || !analyser) return null;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (const v of data) sum += ((v - 128) / 128) ** 2;
  return Math.min(1, Math.sqrt(sum / data.length) * 6);
}

export function startAudioCapture(): MediaStream {
  const { ctx, master } = graph();
  exportDest = ctx.createMediaStreamDestination();
  master.connect(exportDest);
  return exportDest.stream;
}

export function stopAudioCapture(): void {
  if (exportDest) master?.disconnect(exportDest);
  exportDest = null;
}
