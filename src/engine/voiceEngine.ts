import { getDefaultTtsVoice } from '../components/VoiceRow';
import type { TtsVoiceId, VoiceTuning } from '../types/puppet';
import { normalizeVoiceTuning, stopClip } from './voiceAudio';

export interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
}

const TTS_VOICE_SHIFT: Record<TtsVoiceId, { pitchOffset: number; rateOffset: number }> = {
  Puck: { pitchOffset: 0.04, rateOffset: 0.03 },
  Charon: { pitchOffset: -0.18, rateOffset: -0.07 },
  Kore: { pitchOffset: 0.14, rateOffset: 0.01 },
  Fenrir: { pitchOffset: -0.1, rateOffset: -0.02 },
  Zephyr: { pitchOffset: 0.09, rateOffset: 0.05 },
};

const EXPORT_EXPRESSION_STYLE: Partial<Record<string, string>> = {
  happy: 'cheerful and bright delivery',
  smile: 'warm and friendly delivery',
  laughing: 'laughing and playful delivery',
  angry: 'firm and angry delivery',
  sad: 'sad and gentle delivery',
  crying: 'emotional and teary delivery',
  surprised: 'surprised and energetic delivery',
  afraid: 'nervous and trembling delivery',
  confused: 'curious and puzzled delivery',
  thinking: 'thoughtful and calm delivery',
  shy: 'soft and shy delivery',
  love: 'sweet and affectionate delivery',
  sleepy: 'sleepy and drowsy delivery',
  disgusted: 'reluctant and disgusted delivery',
  proud: 'confident and proud delivery',
  pain: 'strained delivery',
  wink: 'playful and cheeky delivery',
};

export function getCharacterVoicePersona(
  characterId: string,
  characterName: string
): string {
  const key = `${characterId} ${characterName}`.toLowerCase();
  if (key.includes('burung') || key.includes('pipit')) {
    return 'Cute squeaky tiny bird cartoon voice, high-pitched, chirpy and fast';
  }
  if (key.includes('kucing')) {
    return 'Playful cheeky cute cat cartoon voice, bright, light and slightly high-pitched';
  }
  if (key.includes('pocong')) {
    return 'Goofy nasal Indonesian cartoon ghost voice, deep echoing spooky-funny tone, slightly sluggish and dramatic';
  }
  if (key.includes('kuntilanak') || key.includes('kunti')) {
    return 'Theatrical spooky-funny Indonesian lady ghost voice, airy high-pitched, playful eerie giggle vibe';
  }
  if (key.includes('tuyul')) {
    return 'Cheeky mischievous tiny imp cartoon voice, squeaky high-pitched, giggling and fast';
  }
  if (key.includes('ikan')) {
    return 'Bubbly innocent small fish cartoon voice, high and light';
  }
  if (key.includes('sapi') || key.includes('moli')) {
    return 'Big plump friendly cow cartoon voice, very deep, warm, slow and gentle';
  }
  if (key.includes('anak') || key.includes('sd')) {
    return 'Cheerful Indonesian elementary school child voice, bright, high-pitched and energetic';
  }
  if (key.includes('nenek')) {
    return 'Warm gentle elderly Indonesian grandmother voice, soft, caring and unhurried';
  }
  if (key.includes('hakim')) {
    return 'Solemn authoritative mature judge voice, deep resonant baritone, measured pace';
  }
  if (key.includes('darma')) {
    return 'Wise older Indonesian gentleman voice, deep, calm, warm and fatherly';
  }
  if (key.includes('polisi')) {
    return 'Confident Indonesian police officer voice, strong firm low baritone, crisp articulation';
  }
  if (key.includes('tentara')) {
    return 'Tough disciplined soldier voice, very deep commanding chest voice, brisk cadence';
  }
  if (key.includes('pemadam')) {
    return 'Brave energetic firefighter voice, sturdy mid-low pitch, lively urgency';
  }
  if (key.includes('satpam')) {
    return 'Steady friendly security guard voice, relaxed low-mid voice, calm pace';
  }
  if (key.includes('dokter')) {
    return 'Calm trustworthy Indonesian doctor voice, clear reassuring neutral pitch, steady pace';
  }
  if (key.includes('perawat')) {
    return 'Kind soothing female nurse voice, warm gentle bright tone';
  }
  if (key.includes('guru')) {
    return 'Clear expressive school teacher voice, articulate friendly encouraging tone';
  }
  if (key.includes('koki')) {
    return 'Lively passionate chef voice, theatrical warm upbeat energy';
  }
  if (key.includes('petani')) {
    return 'Humble earthy Indonesian farmer voice, relaxed warm slightly husky rural tone';
  }
  if (key.includes('proyek') || key.includes('tukang')) {
    return 'Hearty upbeat construction worker voice, robust friendly energetic delivery';
  }
  if (key.includes('ojol')) {
    return 'Casual cheerful Jakarta rider voice, fast friendly street-smart energy';
  }
  if (key.includes('pedagang')) {
    return 'Animated friendly market vendor voice, persuasive bright brisk rhythm';
  }
  if (key.includes('dewi')) {
    return 'Graceful poised Indonesian young woman voice, smooth melodic calm tone';
  }
  if (key.includes('sari')) {
    return 'Bright bubbly Indonesian young woman voice, expressive friendly upbeat tone';
  }
  if (key.includes('raka')) {
    return 'Cool relaxed Indonesian young man voice, smooth mid-low casual tone';
  }
  if (key.includes('budi')) {
    return 'Adventurous enthusiastic Indonesian young man voice, clear lively upbeat tone';
  }
  if (key.includes('sunny')) {
    return 'Cheerful playful cartoon mascot voice, bright youthful energetic tone';
  }
  return 'Distinct expressive Indonesian cartoon character voice';
}

export function buildCombinedTtsStyle(
  characterId: string,
  characterName: string,
  expression?: string
): string {
  const persona = getCharacterVoicePersona(characterId, characterName);
  const expr = expression ? EXPORT_EXPRESSION_STYLE[expression] ?? '' : '';
  const conversational = 'natural everyday Indonesian conversation, relaxed unhurried pace, warm human-like phrasing, gentle pauses at commas and sentence ends, varied intonation, no announcer or robotic delivery';
  return [persona, conversational, expr].filter(Boolean).join(', ').slice(0, 420);
}

export class TtsApiError extends Error {
  status: number;
  retryAfterSec?: number;
  code?: string;

  constructor(message: string, status: number, retryAfterSec?: number, code?: string) {
    super(message);
    this.name = 'TtsApiError';
    this.status = status;
    this.retryAfterSec = retryAfterSec;
    this.code = code;
  }
}

/** Buat audio permanen untuk dialog yang sebelumnya hanya memakai SpeechSynthesis browser.
 * SpeechSynthesis tidak dapat diambil oleh MediaRecorder, sehingga ekspor memerlukan audio buffer. */
export async function generateExportSpeech(
  text: string,
  voice: TtsVoiceId | undefined,
  expression?: string,
  characterId = '',
  characterName = ''
): Promise<string> {
  const style = characterId || characterName
    ? buildCombinedTtsStyle(characterId, characterName, expression)
    : expression
    ? EXPORT_EXPRESSION_STYLE[expression] ?? ''
    : '';
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text.trim(),
      voice: voice && TTS_VOICE_SHIFT[voice] ? voice : 'Puck',
      language: 'id-ID',
      style,
      // Pertahankan suara yang dipilih per karakter; server tidak boleh menimpanya
      // dengan preset berdasarkan ID karakter.
      characterId: '',
    }),
  });
  const payload = (await response.json().catch(() => null)) as {
    audioDataUrl?: string;
    error?: string;
    retryAfterSec?: number;
    code?: string;
  } | null;
  if (!response.ok || !payload?.audioDataUrl) {
    throw new TtsApiError(
      payload?.error || 'Gagal membuat audio dialog untuk ekspor.',
      response.status,
      payload?.retryAfterSec,
      payload?.code
    );
  }
  return payload.audioDataUrl;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function getBaseCharacterVoiceProfile(
  characterId: string,
  characterName: string
): CharacterVoiceProfile {
  const key = `${characterId} ${characterName}`.toLowerCase();
  if (key.includes('burung') || key.includes('pipit')) return { pitch: 1.68, rate: 1.2 };
  if (key.includes('kucing')) return { pitch: 1.52, rate: 1.15 };
  if (key.includes('pocong')) return { pitch: 0.74, rate: 0.85 };
  if (key.includes('kuntilanak') || key.includes('kunti')) return { pitch: 1.36, rate: 0.86 };
  if (key.includes('tuyul')) return { pitch: 1.62, rate: 1.24 };
  if (key.includes('ikan')) return { pitch: 1.44, rate: 1.09 };
  if (key.includes('sapi') || key.includes('moli')) return { pitch: 0.56, rate: 0.82 };
  if (key.includes('anak') || key.includes('sd')) return { pitch: 1.38, rate: 1.14 };
  if (key.includes('nenek')) return { pitch: 1.06, rate: 0.82 };
  if (key.includes('hakim')) return { pitch: 0.66, rate: 0.86 };
  if (key.includes('darma')) return { pitch: 0.72, rate: 0.88 };
  if (key.includes('tentara')) return { pitch: 0.68, rate: 0.99 };
  if (key.includes('satpam')) return { pitch: 0.74, rate: 0.92 };
  if (key.includes('polisi')) return { pitch: 0.78, rate: 0.96 };
  if (key.includes('pemadam')) return { pitch: 0.82, rate: 1.07 };
  if (key.includes('petani')) return { pitch: 0.84, rate: 0.88 };
  if (key.includes('raka')) return { pitch: 0.86, rate: 1.02 };
  if (key.includes('proyek') || key.includes('tukang')) return { pitch: 0.9, rate: 1.08 };
  if (key.includes('dokter')) return { pitch: 0.96, rate: 0.93 };
  if (key.includes('budi')) return { pitch: 0.98, rate: 1.06 };
  if (key.includes('ojol')) return { pitch: 1.04, rate: 1.14 };
  if (key.includes('guru')) return { pitch: 1.08, rate: 0.94 };
  if (key.includes('koki')) return { pitch: 1.12, rate: 1.12 };
  if (key.includes('pedagang')) return { pitch: 1.16, rate: 1.16 };
  if (key.includes('dewi')) return { pitch: 1.2, rate: 0.94 };
  if (key.includes('sunny')) return { pitch: 1.22, rate: 1.08 };
  if (key.includes('sari')) return { pitch: 1.28, rate: 1.04 };
  if (key.includes('perawat')) return { pitch: 1.34, rate: 1.03 };

  // Give custom uploaded characters distinct deterministic pitch & pace instead of identical defaults
  const h = hashString(key || 'custom');
  const pitch = 0.72 + ((h % 13) / 12) * 0.72;
  const rate = 0.88 + (((h >> 5) % 9) / 8) * 0.28;
  return {
    pitch: Number(pitch.toFixed(2)),
    rate: Number(rate.toFixed(2)),
  };
}

export function getVoiceProfileForCharacter(
  characterId: string,
  characterName: string,
  ttsVoice?: TtsVoiceId
): CharacterVoiceProfile {
  const base = getBaseCharacterVoiceProfile(characterId, characterName);
  if (ttsVoice && TTS_VOICE_SHIFT[ttsVoice]) {
    const shift = TTS_VOICE_SHIFT[ttsVoice];
    return {
      pitch: Math.max(0.5, Math.min(1.85, Number((base.pitch + shift.pitchOffset * 0.55).toFixed(2)))),
      rate: Math.max(0.75, Math.min(1.35, Number((base.rate + shift.rateOffset * 0.5).toFixed(2)))),
    };
  }
  return base;
}

function pickIndonesianVoice(voiceId?: TtsVoiceId): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const indoVoices = voices.filter((v) =>
    v.lang.toLowerCase() === 'id-id' ||
    v.lang.toLowerCase().startsWith('id') ||
    v.name.toLowerCase().includes('indonesia')
  );
  if (indoVoices.length === 0) return null;

  // Nama gender pada suara browser tidak selalu tersedia. Jangan memilih suara acak.
  const female = voiceId === 'Kore' || voiceId === 'Zephyr';
  const male = voiceId === 'Puck' || voiceId === 'Charon' || voiceId === 'Fenrir';
  const hints = female
    ? /female|woman|gadis|siti|tuti|zira|aria/i
    : male
      ? /male|man|ardi|dimas|david|mark/i
      : null;
  if (!hints) return null;
  return indoVoices.find((v) => hints.test(v.name)) ?? null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopCharacterSpeech(): void {
  stopClip();
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancel edge cases
  }
}

export function speakCharacterLine(
  text: string,
  characterId: string,
  characterName: string,
  enabled: boolean,
  onEnd?: () => void,
  ttsVoice?: TtsVoiceId,
  speed = 1,
  tuning?: Partial<VoiceTuning>
): void {
  if (!enabled) return;
  const clean = text.trim();
  if (!clean) return;
  if (!isSpeechSupported()) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const profile = getVoiceProfileForCharacter(characterId, characterName, ttsVoice);
    const norm = normalizeVoiceTuning(tuning);
    const safeSpeed = Number.isFinite(speed) ? Math.max(0.5, Math.min(2.2, speed)) : 1;
    // Perceptual shift: semitones + gentle tone influence so Browser TTS reflects ngebass / bocil / cempreng
    const pitchMul = Math.pow(2, (norm.pitchSemitones + norm.tone * 0.2) / 14);
    utterance.lang = 'id-ID';
    utterance.pitch = Math.max(0.35, Math.min(2.0, Number((profile.pitch * pitchMul).toFixed(2))));
    utterance.rate = Math.max(0.5, Math.min(2.2, Number((profile.rate * norm.speed * safeSpeed).toFixed(2))));
    utterance.volume = 1;
    const indoVoice = pickIndonesianVoice(ttsVoice ?? getDefaultTtsVoice(characterId, characterName));
    if (indoVoice) utterance.voice = indoVoice;
    if (onEnd) {
      let called = false;
      const done = () => {
        if (called) return;
        called = true;
        onEnd();
      };
      utterance.onend = done;
      utterance.onerror = done;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}
