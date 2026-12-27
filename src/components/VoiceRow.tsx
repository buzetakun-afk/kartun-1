import {
  type ChangeEvent,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Loader2, Mic, Play, Sparkles, Square, Trash2, Upload } from 'lucide-react';
import type { StoryStep, TtsVoiceId, VoiceTuning } from '../types/puppet';
import {
  VOICE_EFFECTS,
  VoiceEffectId,
  getCombinedPlaybackRate,
  loadClip,
  playClip,
  stopClip,
  unlockAudio,
} from '../engine/voiceAudio';
import { buildCombinedTtsStyle } from '../engine/voiceEngine';

export interface VoiceContextValue {
  effects: Record<string, VoiceEffectId>;
  setEffect: (characterId: string, effect: VoiceEffectId) => void;
  tuning?: Record<string, VoiceTuning>;
  setTuning?: (characterId: string, tuning: VoiceTuning) => void;
  previewVoice?: (characterId: string, label: string, overrideTuning?: VoiceTuning) => void;
  ttsVoices?: Record<string, TtsVoiceId>;
  setTtsVoice?: (characterId: string, voice: TtsVoiceId) => void;
  updateStep: (stepId: string, patch: Partial<StoryStep>) => void;
}

export const VoiceContext = createContext<VoiceContextValue | null>(null);

export const TTS_VOICES: ReadonlyArray<{ id: TtsVoiceId; label: string }> = [
  { id: 'Puck', label: 'Ardi · Laki-laki ceria / ringan' },
  { id: 'Charon', label: 'Ardi · Laki-laki dewasa / berat' },
  { id: 'Kore', label: 'Gadis · Perempuan lembut / hangat' },
  { id: 'Fenrir', label: 'Ardi · Laki-laki tegas / mantap' },
  { id: 'Zephyr', label: 'Gadis · Perempuan ceria / ringan' },
];

export function getAvailableTtsVoices(characterId: string, characterName: string) {
  const key = `${characterId} ${characterName}`.toLowerCase();
  const female = /sari|dewi|perawat|nenek|kuntilanak|kunti|ibu|bunda|putri|wanita|perempuan/.test(key);
  return TTS_VOICES.filter((voice) =>
    female ? voice.id === 'Kore' || voice.id === 'Zephyr' : voice.id === 'Puck' || voice.id === 'Charon' || voice.id === 'Fenrir'
  );
}

export function getDefaultTtsVoice(characterId: string, characterName: string): TtsVoiceId {
  const key = `${characterId} ${characterName}`.toLowerCase();
  if (/sapi|moli|darma|hakim|satpam|pocong/.test(key)) return 'Charon';
  if (/polisi|tentara|pemadam|raka|petani/.test(key)) return 'Fenrir';
  if (/sari|dewi|perawat|nenek|kuntilanak|kunti/.test(key)) return 'Kore';
  if (/burung|pipit|ikan|kucing|anak|sd|sunny|guru/.test(key)) return 'Zephyr';
  return 'Puck';
}

const MAX_RECORD_MS = 30_000;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|webm|aac)$/i;

const SOURCE_LABELS: Record<'mic' | 'upload' | 'tts', string> = {
  mic: 'Mic',
  upload: 'File',
  tts: 'AI',
};

export function VoiceRow({ step }: { step: StoryStep }) {
  const voice = useContext(VoiceContext);
  const [recording, setRecording] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const limitRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const effectRef = useRef<VoiceEffectId>('normal');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (limitRef.current !== null) {
        window.clearTimeout(limitRef.current);
        limitRef.current = null;
      }
      if (recorderRef.current?.state === 'recording') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  if (!voice) return null;
  const effect = voice.effects[step.actorCharacterId] ?? 'normal';
  const charTuning = voice.tuning?.[step.actorCharacterId];
  effectRef.current = effect;

  const allowedVoices = getAvailableTtsVoices(step.actorCharacterId, step.actorLabel);
  const savedVoice = voice.ttsVoices?.[step.actorCharacterId];
  const selectedVoice =
    savedVoice && allowedVoices.some((item) => item.id === savedVoice)
      ? savedVoice
      : getDefaultTtsVoice(step.actorCharacterId, step.actorLabel);

  const busy = recording || generating || uploading;

  const saveDecodedAudio = async (
    audioDataUrl: string,
    source: 'mic' | 'upload' | 'tts',
    invalidMsg: string
  ) => {
    try {
      const buffer = await loadClip(audioDataUrl);
      if (!mountedRef.current) return false;
      const currentEffect = effectRef.current;
      voice.updateStep(step.id, {
        audioDataUrl,
        audioDurationSec: Number(buffer.duration.toFixed(2)),
        durationSec: Number((buffer.duration / getCombinedPlaybackRate(currentEffect, charTuning) + 0.35).toFixed(1)),
        autoDuration: true,
        audioSource: source,
      });
      return true;
    } catch {
      if (mountedRef.current) setError(invalidMsg);
      return false;
    }
  };

  const toggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (generating || uploading) return;
    setError('');
    stopClip();
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      limitRef.current = window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, MAX_RECORD_MS);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        if (limitRef.current !== null) {
          window.clearTimeout(limitRef.current);
          limitRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        if (mountedRef.current) setRecording(false);
        if (chunks.length === 0) {
          if (mountedRef.current) setError('Rekaman kosong. Coba ulangi.');
          return;
        }
        if (!mountedRef.current) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          if (!mountedRef.current) return;
          await saveDecodedAudio(
            String(reader.result),
            'mic',
            'Rekaman tidak bisa dibaca. Coba ulangi.'
          );
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      if (mountedRef.current) {
        setError('Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di browser.');
      }
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;

    setError('');
    const isAudioMime = file.type.startsWith('audio/');
    const isAudioExt = AUDIO_EXT_RE.test(file.name);
    if (!isAudioMime && !isAudioExt) {
      setError('Pilih file audio (MP3, WAV, OGG, M4A, atau WebM).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Ukuran file audio maksimal 10 MB.');
      return;
    }

    stopClip();
    unlockAudio();
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read-failed'));
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
      if (!mountedRef.current) return;
      await saveDecodedAudio(
        dataUrl,
        'upload',
        'File audio tidak bisa diputar di browser ini. Coba format MP3 atau WAV.'
      );
    } catch {
      if (mountedRef.current) setError('Gagal membaca file audio.');
    } finally {
      if (mountedRef.current) setUploading(false);
    }
  };

  const handleGenerateTts = async () => {
    const dialogue = step.dialogue?.trim() ?? '';
    if (!dialogue || busy) return;
    if (dialogue.length > 600) {
      setError('Dialog terlalu panjang untuk suara AI (maksimal 600 karakter).');
      return;
    }

    setError('');
    stopClip();
    unlockAudio();
    setGenerating(true);
    try {
      const style = buildCombinedTtsStyle(
        step.actorCharacterId,
        step.actorLabel,
        step.expression
      );
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: dialogue,
          voice: selectedVoice,
          language: 'id-ID',
          style,
          // Voice ID adalah sumber identitas suara. Jangan kirim ID karakter
          // untuk menimpa pilihan suara dengan preset bawaan server.
          characterId: '',
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        audioDataUrl?: string;
        error?: string;
      } | null;

      if (!mountedRef.current) return;
      if (!response.ok || !payload?.audioDataUrl) {
        setError(payload?.error || 'Gagal membuat suara AI. Silakan coba lagi.');
        return;
      }

      await saveDecodedAudio(
        payload.audioDataUrl,
        'tts',
        'Hasil suara AI tidak bisa dibaca browser.'
      );
    } catch {
      if (mountedRef.current) {
        setError('Tidak dapat terhubung ke server suara AI.');
      }
    } finally {
      if (mountedRef.current) setGenerating(false);
    }
  };

  const button =
    'p-1 rounded border border-[#2A303B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  const sourceTag = step.audioDataUrl
    ? SOURCE_LABELS[step.audioSource ?? 'mic']
    : null;

  return (
    <div className="flex flex-col gap-1 pt-1.5" onClick={(e) => e.stopPropagation()}>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.webm,.aac"
        className="hidden"
        onChange={(e) => void handleUploadFile(e)}
      />

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => void toggleRecord()}
          disabled={generating || uploading}
          className={`${button} ${recording ? 'bg-[#D94B4B] text-white border-[#D94B4B]' : 'text-[#E6E9EF]'}`}
          title={recording ? 'Selesai merekam' : 'Rekam suara dari mikrofon'}
        >
          {recording ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className={`${button} text-[#E6E9EF]`}
          title="Unggah file audio (MP3, WAV, OGG, M4A)"
        >
          {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
        </button>

        <button
          type="button"
          onClick={() => void handleGenerateTts()}
          disabled={busy || !step.dialogue?.trim()}
          className={`${button} text-[#E5A035]`}
          title="Buat suara AI otomatis (Gemini TTS)"
        >
          {generating ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Sparkles className="w-3 h-3" />
          )}
        </button>

        {step.audioDataUrl && !busy && (
          <>
            <button
              type="button"
              className={`${button} text-[#E6E9EF]`}
              title="Dengarkan audio dialog"
              onClick={() => {
                unlockAudio();
                playClip(step.audioDataUrl!, effect, true, 1, charTuning);
              }}
            >
              <Play className="w-3 h-3" />
            </button>
            <button
              type="button"
              className={`${button} text-[#8D96A5]`}
              title="Hapus audio dialog"
              onClick={() => {
                stopClip();
                voice.updateStep(step.id, {
                  audioDataUrl: undefined,
                  audioDurationSec: undefined,
                  audioSource: undefined,
                });
              }}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </>
        )}

        <div className="flex-1" />

        {generating && (
          <span className="text-[9px] text-[#E5A035] whitespace-nowrap">Membuat…</span>
        )}
        {!generating && sourceTag && (
          <span className="text-[9px] text-[#8D96A5] whitespace-nowrap">{sourceTag}</span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <select
          value={selectedVoice}
          onChange={(e) =>
            voice.setTtsVoice?.(step.actorCharacterId, e.target.value as TtsVoiceId)
          }
          disabled={generating}
          className="min-w-0 flex-1 bg-[#121418] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-0.5 px-1"
          title="Pilih suara AI untuk tokoh ini"
        >
          {getAvailableTtsVoices(step.actorCharacterId, step.actorLabel).map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>

        <select
          value={effect}
          onChange={(e) =>
            voice.setEffect(step.actorCharacterId, e.target.value as VoiceEffectId)
          }
          className="min-w-0 flex-1 bg-[#121418] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-0.5 px-1"
          title="Efek suara tokoh ini (berlaku untuk semua dialognya)"
        >
          {VOICE_EFFECTS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </div>

      {error && <span className="text-[10px] text-[#F08A8A] leading-tight">{error}</span>}
    </div>
  );
}
