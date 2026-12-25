import { stopClip } from './voiceAudio';

export interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
}

export function getVoiceProfileForCharacter(
  characterId: string,
  characterName: string
): CharacterVoiceProfile {
  const key = `${characterId} ${characterName}`.toLowerCase();
  if (key.includes('sapi') || key.includes('moli')) return { pitch: 0.65, rate: 0.9 };
  if (key.includes('burung') || key.includes('pipit')) return { pitch: 1.55, rate: 1.15 };
  if (key.includes('ikan') || key.includes('koki')) return { pitch: 1.38, rate: 1.06 };
  if (key.includes('darma')) return { pitch: 0.72, rate: 0.92 };
  if (key.includes('raka')) return { pitch: 0.88, rate: 1.0 };
  if (key.includes('sari')) return { pitch: 1.24, rate: 1.02 };
  if (key.includes('dewi')) return { pitch: 1.32, rate: 1.04 };
  if (key.includes('sunny')) return { pitch: 1.18, rate: 1.05 };
  return { pitch: 1.02, rate: 1.03 };
}

function pickIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;
  const exactId = voices.find((v) => v.lang.toLowerCase() === 'id-id');
  if (exactId) return exactId;
  const anyId = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
  if (anyId) return anyId;
  const indoName = voices.find((v) => v.name.toLowerCase().includes('indonesia'));
  if (indoName) return indoName;
  return null;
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
  enabled: boolean
): void {
  if (!enabled) return;
  const clean = text.trim();
  if (!clean) return;
  if (!isSpeechSupported()) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const profile = getVoiceProfileForCharacter(characterId, characterName);
    utterance.lang = 'id-ID';
    utterance.pitch = profile.pitch;
    utterance.rate = profile.rate;
    utterance.volume = 1;
    const indoVoice = pickIndonesianVoice();
    if (indoVoice) utterance.voice = indoVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech playback restriction errors silently
  }
}
