import {
  AudioSegmentKind,
  AudioSyncSegment,
  CharacterAsset,
  ExpressionId,
  MovementId,
  StoryStep,
  TimelineClip,
  TimelineKeyframe,
} from '../types/puppet';
import { getShortCharacterName, makeStoryStepId } from './storyScript';
import { createDefaultTimeline, getEasingForAction, getTransitionDurationForStep } from './timeline';

export function makeAudioSegmentId(): string {
  return `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Hitung bar amplitudo ternormalisasi (0..1) dari AudioBuffer untuk visualisasi waveform. */
export function computeWaveformPeaks(buffer: AudioBuffer, bars = 180): number[] {
  const safeBars = Math.max(24, Math.min(400, Math.round(bars)));
  const totalSamples = buffer.length;
  if (totalSamples === 0) return Array(safeBars).fill(0);
  const samplesPerBar = Math.max(1, Math.floor(totalSamples / safeBars));
  const channels = buffer.numberOfChannels;
  const channelData: Float32Array[] = [];
  for (let c = 0; c < channels; c++) channelData.push(buffer.getChannelData(c));

  const raw: number[] = [];
  let maxPeak = 0.001;
  for (let b = 0; b < safeBars; b++) {
    const start = b * samplesPerBar;
    const end = Math.min(totalSamples, start + samplesPerBar);
    const step = Math.max(1, Math.floor((end - start) / 120));
    let sumSq = 0;
    let count = 0;
    let peak = 0;
    for (let i = start; i < end; i += step) {
      let s = 0;
      for (let c = 0; c < channels; c++) s += channelData[c][i];
      s /= channels;
      const abs = Math.abs(s);
      if (abs > peak) peak = abs;
      sumSq += s * s;
      count += 1;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    const blended = rms * 0.65 + peak * 0.35;
    if (blended > maxPeak) maxPeak = blended;
    raw.push(blended);
  }
  return raw.map((v) => Number(Math.min(1, v / maxPeak).toFixed(3)));
}

export interface EnergyFrame {
  time: number;
  rms: number;
}

/** Hitung profil energi per jendela 25ms untuk deteksi suara lokal & snapping timestamp AI. */
export function computeEnergyEnvelope(buffer: AudioBuffer, frameSec = 0.025): {
  frames: EnergyFrame[];
  noiseFloor: number;
  peakRms: number;
} {
  const rate = buffer.sampleRate;
  const frameLen = Math.max(128, Math.floor(rate * frameSec));
  const totalFrames = Math.ceil(buffer.length / frameLen);
  const channels = buffer.numberOfChannels;
  const chArrays: Float32Array[] = [];
  for (let c = 0; c < channels; c++) chArrays.push(buffer.getChannelData(c));

  const frames: EnergyFrame[] = [];
  const values: number[] = [];
  let peakRms = 0.001;
  for (let f = 0; f < totalFrames; f++) {
    const start = f * frameLen;
    const end = Math.min(buffer.length, start + frameLen);
    let sumSq = 0;
    const step = Math.max(1, Math.floor((end - start) / 64));
    let count = 0;
    for (let i = start; i < end; i += step) {
      let s = 0;
      for (let c = 0; c < channels; c++) s += chArrays[c][i];
      s /= channels;
      sumSq += s * s;
      count += 1;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    if (rms > peakRms) peakRms = rms;
    values.push(rms);
    frames.push({ time: f * frameSec, rms });
  }
  const sorted = [...values].sort((a, b) => a - b);
  const noiseFloor = sorted[Math.floor(sorted.length * 0.15)] ?? 0;
  return { frames, noiseFloor, peakRms };
}

/** Deteksi bagian bersuara secara lokal di browser (jalan tanpa GEMINI_API_KEY). */
export function detectLocalAudioSegments(
  buffer: AudioBuffer,
  defaultSpeaker = 'Pembicara 1',
  defaultCharId?: string
): AudioSyncSegment[] {
  const { frames, noiseFloor, peakRms } = computeEnergyEnvelope(buffer, 0.03);
  const threshold = Math.max(noiseFloor * 2.2, peakRms * 0.11, 0.012);
  const minActiveSec = 0.28;
  const minGapSec = 0.38;

  const rawRanges: Array<{ start: number; end: number }> = [];
  let inSound = false;
  let segStart = 0;
  let lastSoundEnd = 0;

  for (const frame of frames) {
    if (frame.rms >= threshold) {
      if (!inSound) {
        inSound = true;
        segStart = frame.time;
      }
      lastSoundEnd = frame.time + 0.03;
    } else if (inSound && frame.time - lastSoundEnd >= minGapSec) {
      if (lastSoundEnd - segStart >= minActiveSec) {
        rawRanges.push({ start: segStart, end: lastSoundEnd });
      }
      inSound = false;
    }
  }
  if (inSound && lastSoundEnd - segStart >= minActiveSec) {
    rawRanges.push({ start: segStart, end: Math.min(buffer.duration, lastSoundEnd) });
  }

  // Merge ranges that are very short into brief neighbor or emit clean dialogue stubs
  const segments: AudioSyncSegment[] = [];
  const dur = buffer.duration;
  rawRanges.forEach((r, idx) => {
    const start = Math.max(0, Number((r.start - 0.04).toFixed(2)));
    const end = Math.min(dur, Number((r.end + 0.05).toFixed(2)));
    if (end - start < 0.2) return;
    segments.push({
      id: `local-${idx + 1}-${Math.round(start * 10)}`,
      start,
      end,
      kind: 'dialogue',
      speaker: defaultSpeaker,
      actorCharacterId: defaultCharId,
      text: '',
      event: '',
      emotion: 'normal',
      visual: 'diam',
    });
  });
  return segments;
}

/**
 * Selaraskan batas start/end hasil AI dengan awal & akhir energi suara asli (±maxSnapSec)
 * untuk mengurangi selisih timestamp AI agar lip-sync dan subtitle menempel presisi.
 */
export function snapSegmentsToWaveform(
  segments: AudioSyncSegment[],
  buffer: AudioBuffer,
  maxSnapSec = 0.32
): AudioSyncSegment[] {
  if (segments.length === 0) return [];
  const { frames, noiseFloor, peakRms } = computeEnergyEnvelope(buffer, 0.025);
  const threshold = Math.max(noiseFloor * 1.9, peakRms * 0.09, 0.01);
  const frameStep = 0.025;
  const dur = buffer.duration;

  const findNearestOnset = (target: number, prevEnd: number): number => {
    const lo = Math.max(prevEnd, target - maxSnapSec);
    const hi = Math.min(dur, target + maxSnapSec);
    const startIdx = Math.max(0, Math.floor(lo / frameStep));
    const endIdx = Math.min(frames.length - 1, Math.ceil(hi / frameStep));
    for (let i = startIdx; i <= endIdx; i++) {
      if (frames[i].rms >= threshold) {
        return Math.max(prevEnd, Number((frames[i].time - 0.02).toFixed(2)));
      }
    }
    return Number(Math.max(prevEnd, Math.min(dur, target)).toFixed(2));
  };

  const findNearestOffset = (target: number, minStart: number, nextStart: number): number => {
    const lo = Math.max(minStart + 0.12, target - maxSnapSec);
    const hi = Math.min(nextStart, dur, target + maxSnapSec);
    const startIdx = Math.max(0, Math.floor(lo / frameStep));
    const endIdx = Math.min(frames.length - 1, Math.ceil(hi / frameStep));
    for (let i = endIdx; i >= startIdx; i--) {
      if (frames[i].rms >= threshold) {
        return Math.min(dur, Math.max(minStart + 0.12, Number((frames[i].time + 0.04).toFixed(2))));
      }
    }
    return Number(Math.min(dur, Math.max(minStart + 0.12, target)).toFixed(2));
  };

  const sorted = [...segments].sort((a, b) => a.start - b.start);
  let prevEnd = 0;
  return sorted.map((seg, idx) => {
    const nextStart = sorted[idx + 1]?.start ?? dur;
    if (seg.kind === 'silence' || seg.kind === 'music') {
      const start = Math.max(prevEnd, Math.min(dur, Number(seg.start.toFixed(2))));
      const end = Math.max(start + 0.12, Math.min(dur, Number(seg.end.toFixed(2))));
      prevEnd = end;
      return { ...seg, start, end };
    }
    const start = findNearestOnset(seg.start, prevEnd);
    const end = findNearestOffset(seg.end, start, Math.max(start + 0.15, nextStart));
    prevEnd = end;
    return { ...seg, start, end };
  });
}

export function normalizeSegmentKind(value?: string): AudioSegmentKind {
  if (value === 'dialogue' || value === 'music' || value === 'sfx' || value === 'silence') {
    return value;
  }
  return 'dialogue';
}

export function findActiveAudioSegment(
  segments: AudioSyncSegment[] | undefined,
  timeSec: number
): AudioSyncSegment | undefined {
  if (!segments || segments.length === 0) return undefined;
  for (const seg of segments) {
    if (timeSec >= seg.start && timeSec < seg.end) return seg;
  }
  // Toleransi kecil di ujung audio
  const last = segments[segments.length - 1];
  if (last && timeSec >= last.end && timeSec <= last.end + 0.08) return last;
  return undefined;
}

export function formatSubtitleForSegment(
  seg: AudioSyncSegment | undefined,
  showSfx = true
): string | undefined {
  if (!seg) return undefined;
  if (seg.kind === 'silence') return undefined;
  if (seg.kind === 'dialogue') {
    const txt = seg.text?.trim();
    if (!txt) return undefined;
    const spk = seg.speaker?.trim();
    return spk && !/^pembicara\s*\d+$/i.test(spk) ? `${spk}: ${txt}` : txt;
  }
  if (!showSfx) return undefined;
  const label = seg.event?.trim() || seg.text?.trim();
  if (!label) return undefined;
  if (seg.kind === 'music') return `♪ [${label}]`;
  return `[${label}]`;
}

export function mapEmotionToExpression(emotion?: string): ExpressionId | undefined {
  if (!emotion) return undefined;
  const e = emotion.toLowerCase();
  if (/tertawa|ketawa|ngakak|bahak/.test(e)) return 'laughing';
  if (/menangis|nangis|isak/.test(e)) return 'crying';
  if (/marah|kesal|geram|bentak|teriak/.test(e)) return 'angry';
  if (/terkejut|kaget|heran|syok/.test(e)) return 'surprised';
  if (/takut|cemas|ngeri|panik/.test(e)) return 'afraid';
  if (/bingung|ragu|aneh/.test(e)) return 'confused';
  if (/berpikir|mikir|renung/.test(e)) return 'thinking';
  if (/malu|tersipu/.test(e)) return 'shy';
  if (/sedih|murung|kecewa/.test(e)) return 'sad';
  if (/bangga|sombong|yakin|pd/.test(e)) return 'proud';
  if (/sakit|aduh/.test(e)) return 'pain';
  if (/senang|gembira|ceria|bahagia|hepi/.test(e)) return 'happy';
  if (/senyum/.test(e)) return 'smile';
  if (/normal|netral|datar|biasa/.test(e)) return 'neutral';
  return undefined;
}

export function mapVisualToMovement(visual?: string): MovementId | undefined {
  if (!visual) return undefined;
  const v = visual.toLowerCase();
  if (/lari|berlari|kabur/.test(v)) return 'run';
  if (/jalan|berjalan|melangkah|keluar|masuk|pulang/.test(v)) return 'walk';
  if (/lompat|loncat/.test(v)) return 'jump';
  if (/lambai|menyapa|dadah/.test(v)) return 'wave';
  if (/tari|joget|dansa/.test(v)) return 'dance';
  if (/tepuk/.test(v)) return 'clap';
  if (/tunjuk|tuding/.test(v)) return 'point';
  if (/angguk/.test(v)) return 'nod';
  if (/geleng/.test(v)) return 'shake';
  if (/duduk/.test(v)) return 'sit';
  if (/sorak|hore/.test(v)) return 'cheer';
  if (/gemetar|menggigil/.test(v)) return 'tremble';
  if (/jatuh|tersungkur/.test(v)) return 'fall';
  if (/bungkuk|hormat/.test(v)) return 'bow';
  if (/tidur/.test(v)) return 'sleep';
  if (/bahu/.test(v)) return 'shrug';
  if (/dagu/.test(v)) return 'ponder';
  if (/endap/.test(v)) return 'sneak';
  if (/hentak/.test(v)) return 'stomp';
  if (/pukul|gebrak/.test(v)) return 'punch';
  if (/tendang/.test(v)) return 'kick';
  if (/diam|berhenti|stop/.test(v)) return 'idle';
  return undefined;
}

export function matchSpeakerToCharacterId(
  speaker: string | undefined,
  characters: CharacterAsset[],
  fallbackId?: string
): string | undefined {
  if (!speaker || characters.length === 0) return fallbackId;
  const norm = speaker.toLowerCase().trim();
  if (!norm) return fallbackId;
  for (const ch of characters) {
    const shortName = getShortCharacterName(ch.name).toLowerCase();
    if (shortName === norm || ch.name.toLowerCase() === norm) return ch.id;
  }
  for (const ch of characters) {
    const shortName = getShortCharacterName(ch.name).toLowerCase();
    if (shortName.length >= 3 && (norm.includes(shortName) || shortName.includes(norm))) {
      return ch.id;
    }
  }
  // Heuristik peran umum
  if (/guru|dosen|pengajar/.test(norm)) {
    const guru = characters.find((c) => /guru/i.test(c.name));
    if (guru) return guru.id;
  }
  if (/murid|siswa|mukidi|anak/.test(norm)) {
    const anak = characters.find((c) => /anak sd|budi|raka/i.test(c.name));
    if (anak) return anak.id;
  }
  if (/nenek|kakek|oma|opa/.test(norm)) {
    const elder = characters.find((c) => /nenek|pak darma/i.test(c.name));
    if (elder) return elder.id;
  }
  return fallbackId;
}

export function audioSegmentsToStorySteps(
  segments: AudioSyncSegment[],
  characters: CharacterAsset[],
  fallbackCharacterId?: string
): { steps: StoryStep[]; scriptText: string } {
  const safeChars = characters;
  const fallbackChar =
    safeChars.find((c) => c.id === fallbackCharacterId) ?? safeChars[0];
  if (!fallbackChar || segments.length === 0) {
    return { steps: [], scriptText: '' };
  }

  const steps: StoryStep[] = [];
  const scriptLines: string[] = [];

  for (const seg of [...segments].sort((a, b) => a.start - b.start)) {
    const dur = Math.max(0.3, Number((seg.end - seg.start).toFixed(2)));
    const charId =
      seg.actorCharacterId && safeChars.some((c) => c.id === seg.actorCharacterId)
        ? seg.actorCharacterId
        : matchSpeakerToCharacterId(seg.speaker, safeChars, fallbackChar.id) ?? fallbackChar.id;
    const ch = safeChars.find((c) => c.id === charId) ?? fallbackChar;
    const actorLabel = seg.speaker?.trim() || getShortCharacterName(ch.name);
    const expression = mapEmotionToExpression(seg.emotion);
    const movement = mapVisualToMovement(seg.visual);

    if (seg.kind === 'dialogue' && (seg.text?.trim() || seg.event?.trim())) {
      const text = seg.text?.trim() || seg.event?.trim() || '';
      const step: StoryStep = {
        id: makeStoryStepId(),
        actorCharacterId: ch.id,
        actorLabel: getShortCharacterName(ch.name),
        action: 'talk',
        dialogue: text,
        subtitleText: formatSubtitleForSegment(seg, true),
        expression: expression ?? 'talking',
        movement: movement ?? 'idle',
        durationSec: dur,
        autoDuration: false,
        rawText: `${getShortCharacterName(ch.name)}: "${text}"`,
        recognized: true,
      };
      step.transitionDurationSec = getTransitionDurationForStep(step);
      step.transitionEasing = getEasingForAction(step.action, step.movement, step.expression);
      steps.push(step);
      scriptLines.push(`${getShortCharacterName(ch.name)}: "${text}"`);
    } else if (seg.kind === 'sfx' || seg.kind === 'music') {
      const label = seg.event?.trim() || (seg.kind === 'music' ? 'Musik' : 'Efek suara');
      const step: StoryStep = {
        id: makeStoryStepId(),
        actorCharacterId: ch.id,
        actorLabel: getShortCharacterName(ch.name),
        action: 'action',
        movement: movement ?? (seg.kind === 'music' ? 'idle' : 'clap'),
        expression: expression ?? (seg.kind === 'sfx' ? 'surprised' : 'happy'),
        subtitleText: formatSubtitleForSegment(seg, true),
        durationSec: dur,
        autoDuration: false,
        rawText: `${actorLabel} [${label}]`,
        recognized: true,
      };
      step.transitionDurationSec = getTransitionDurationForStep(step);
      step.transitionEasing = getEasingForAction(step.action, step.movement, step.expression);
      steps.push(step);
    } else if (seg.kind === 'silence') {
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: ch.id,
        actorLabel: getShortCharacterName(ch.name),
        action: 'action',
        movement: movement ?? 'idle',
        expression: expression ?? 'thinking',
        durationSec: dur,
        autoDuration: false,
        rawText: '[Jeda diam]',
        recognized: true,
        transitionDurationSec: 0.25,
        transitionEasing: 'power2.out',
      });
    }
  }

  return { steps, scriptText: scriptLines.join('\n') };
}

/** Susun keyframe timeline yang terkunci persis ke timestamp detik AudioSyncSegment. */
export function buildTimelineFromAudioSegments(
  segments: AudioSyncSegment[],
  audioDurationSec: number,
  characters: CharacterAsset[],
  actorInstanceByCharId: Record<string, string>,
  existingClip?: TimelineClip
): TimelineClip {
  const safeDur = Math.max(4, Math.ceil(audioDurationSec || 10));
  if (segments.length === 0) {
    return { ...(existingClip ?? createDefaultTimeline()), duration: safeDur, loop: false, keyframes: [] };
  }
  const keyframes: TimelineKeyframe[] = [];
  const sorted = [...segments].sort((a, b) => a.start - b.start);
  sorted.forEach((seg, idx) => {
    const fallbackId = Object.keys(actorInstanceByCharId)[0];
    const matchedCharId =
      seg.actorCharacterId ?? matchSpeakerToCharacterId(seg.speaker, characters, fallbackId);
    const mappedActorId = matchedCharId ? actorInstanceByCharId[matchedCharId] : undefined;
    const expression =
      mapEmotionToExpression(seg.emotion) ??
      (seg.kind === 'dialogue' ? 'talking' : seg.kind === 'sfx' ? 'surprised' : undefined);
    const movement = mapVisualToMovement(seg.visual) ?? 'idle';
    const easing = getEasingForAction(
      seg.kind === 'dialogue' ? 'talk' : 'action',
      movement,
      expression
    );
    keyframes.push({
      id: `kf-sync-${idx}-${seg.id}`,
      time: Number(Math.max(0, Math.min(safeDur, seg.start)).toFixed(2)),
      trackId: 'expression',
      actorId: mappedActorId,
      easing,
      label:
        seg.kind === 'dialogue'
          ? `${seg.speaker || 'Dialog'}: ${(seg.text || '').slice(0, 22)}`
          : `[${seg.event || seg.kind}]`,
      value: {
        expression: expression ?? 'neutral',
        movement,
      },
    });
    if (seg.kind === 'dialogue' || seg.kind === 'sfx') {
      keyframes.push({
        id: `kf-sync-cam-${idx}-${seg.id}`,
        time: Number(Math.max(0, Math.min(safeDur, seg.start)).toFixed(2)),
        trackId: 'camera',
        easing,
        label: seg.kind === 'sfx' ? `SFX: ${seg.event || ''}` : `Fokus ${seg.speaker || ''}`,
        value: { cameraView: 'front' },
      });
    }
  });
  return {
    id: existingClip?.id ?? 'clip-audio-sync',
    name: existingClip?.name ?? 'Audio Sync',
    duration: safeDur,
    fps: existingClip?.fps ?? 60,
    loop: false,
    keyframes: keyframes.sort((a, b) => a.time - b.time),
  };
}
