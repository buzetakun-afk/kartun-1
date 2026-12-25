import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, Trash2 } from 'lucide-react';
import type { StoryStep } from '../types/puppet';
import {
  VOICE_EFFECTS,
  VoiceEffectId,
  effectRate,
  loadClip,
  playClip,
  stopClip,
  unlockAudio,
} from '../engine/voiceAudio';

export interface VoiceContextValue {
  effects: Record<string, VoiceEffectId>;
  setEffect: (characterId: string, effect: VoiceEffectId) => void;
  updateStep: (stepId: string, patch: Partial<StoryStep>) => void;
}

export const VoiceContext = createContext<VoiceContextValue | null>(null);

const MAX_RECORD_MS = 30_000;

export function VoiceRow({ step }: { step: StoryStep }) {
  const voice = useContext(VoiceContext);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(
    () => () => {
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    },
    []
  );

  if (!voice) return null;
  const effect = voice.effects[step.actorCharacterId] ?? 'normal';

  const toggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    setError('');
    stopClip();
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const limit = window.setTimeout(() => recorder.stop(), MAX_RECORD_MS);
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        window.clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const reader = new FileReader();
        reader.onload = async () => {
          const audioDataUrl = String(reader.result);
          try {
            const buffer = await loadClip(audioDataUrl);
            voice.updateStep(step.id, {
              audioDataUrl,
              audioDurationSec: Number(buffer.duration.toFixed(2)),
              durationSec: Number((buffer.duration / effectRate(effect) + 0.35).toFixed(1)),
              autoDuration: true,
            });
          } catch {
            setError('Rekaman tidak bisa dibaca. Coba ulangi.');
          }
        };
        reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di browser.');
    }
  };

  const button = 'p-1 rounded border border-[#2A303B] cursor-pointer';

  return (
    <div className="flex items-center gap-1 pt-1.5" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => void toggleRecord()}
        className={`${button} ${recording ? 'bg-[#D94B4B] text-white' : 'text-[#E6E9EF]'}`}
        title={recording ? 'Selesai merekam' : 'Rekam suara dialog'}
      >
        {recording ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
      </button>
      {step.audioDataUrl && !recording && (
        <>
          <button
            type="button"
            className={`${button} text-[#E6E9EF]`}
            title="Dengarkan"
            onClick={() => {
              unlockAudio();
              playClip(step.audioDataUrl!, effect);
            }}
          >
            <Play className="w-3 h-3" />
          </button>
          <button
            type="button"
            className={`${button} text-[#8D96A5]`}
            title="Hapus rekaman"
            onClick={() => {
              stopClip();
              voice.updateStep(step.id, { audioDataUrl: undefined, audioDurationSec: undefined });
            }}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </>
      )}
      <select
        value={effect}
        onChange={(e) => voice.setEffect(step.actorCharacterId, e.target.value as VoiceEffectId)}
        className="min-w-0 flex-1 bg-[#121418] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-0.5"
        title="Efek suara tokoh ini (berlaku untuk semua dialognya)"
      >
        {VOICE_EFFECTS.map((e) => (
          <option key={e.id} value={e.id}>{e.label}</option>
        ))}
      </select>
      {error && <span className="text-[10px] text-[#F08A8A]">{error}</span>}
    </div>
  );
}
