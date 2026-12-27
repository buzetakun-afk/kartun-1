import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AudioLines,
  Brain,
  Check,
  Copy,
  LoaderCircle,
  Lock,
  Plus,
  Subtitles,
  Trash2,
  Unlock,
  WandSparkles,
} from 'lucide-react';
import {
  AudioSegmentKind,
  AudioSyncSegment,
  CharacterAsset,
} from '../types/puppet';
import {
  computeWaveformPeaks,
  detectLocalAudioSegments,
  makeAudioSegmentId,
  matchSpeakerToCharacterId,
  normalizeSegmentKind,
  snapSegmentsToWaveform,
} from '../engine/audioSync';
import { getShortCharacterName } from '../engine/storyScript';

interface AudioDirectorPanelProps {
  audioDataUrl?: string;
  audioName?: string;
  audioDurationSec?: number;
  characters: CharacterAsset[];
  activeCharacterId: string;
  segments: AudioSyncSegment[];
  summary?: string;
  notes?: string[];
  audioSyncEnabled: boolean;
  showVideoSubtitles: boolean;
  showSfxSubtitles: boolean;
  playheadTime: number;
  onSegmentsChange: (segments: AudioSyncSegment[], summary?: string, notes?: string[]) => void;
  onToggleAudioSync: (enabled: boolean) => void;
  onToggleVideoSubtitles: (enabled: boolean) => void;
  onToggleSfxSubtitles: (enabled: boolean) => void;
  onSeek: (timeSec: number) => void;
  onApplyToProject: (payload: {
    segments: AudioSyncSegment[];
    scriptText: string;
    durationSec: number;
    summary?: string;
    notes?: string[];
  }) => void;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const encoded = dataUrl.split(',')[1] || '';
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function encodePcmWav(buffer: AudioBuffer): Uint8Array {
  const rate = 16000;
  const length = Math.ceil(buffer.duration * rate);
  const mono = new Float32Array(length);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const pos = (i * buffer.sampleRate) / rate;
      const left = Math.floor(pos);
      const frac = pos - left;
      const a = src[Math.min(left, src.length - 1)] || 0;
      const b = src[Math.min(left + 1, src.length - 1)] || 0;
      mono[i] += (a + (b - a) * frac) / buffer.numberOfChannels;
    }
  }
  const out = new ArrayBuffer(44 + length * 2);
  const view = new DataView(out);
  const write = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, mono[i]));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return new Uint8Array(out);
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function stamp(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = safe - mins * 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`;
}

const KIND_STYLE: Record<
  AudioSegmentKind,
  { label: string; block: string; border: string; badge: string }
> = {
  dialogue: {
    label: 'Dialog',
    block: 'bg-[#4A90D9]/30',
    border: 'border-[#4A90D9]',
    badge: 'text-[#8DBBFF]',
  },
  sfx: {
    label: 'SFX',
    block: 'bg-[#E5A035]/30',
    border: 'border-[#E5A035]',
    badge: 'text-[#F6C453]',
  },
  music: {
    label: 'Musik',
    block: 'bg-[#9B72CF]/30',
    border: 'border-[#9B72CF]',
    badge: 'text-[#C8A6F5]',
  },
  silence: {
    label: 'Jeda',
    block: 'bg-[#5A6577]/25',
    border: 'border-[#6B7688]',
    badge: 'text-[#AAB4C2]',
  },
};

const MAX_AUDIO_BASE64_LENGTH = 17_000_000;

export const AudioDirectorPanel: React.FC<AudioDirectorPanelProps> = ({
  audioDataUrl,
  audioName,
  audioDurationSec,
  characters,
  activeCharacterId,
  segments,
  summary,
  notes,
  audioSyncEnabled,
  showVideoSubtitles,
  showSfxSubtitles,
  playheadTime,
  onSegmentsChange,
  onToggleAudioSync,
  onToggleVideoSubtitles,
  onToggleSfxSubtitles,
  onSeek,
  onApplyToProject,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [scriptText, setScriptText] = useState('');
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const [snapToWave, setSnapToWave] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [decodedDur, setDecodedDur] = useState<number>(0);
  const [dragging, setDragging] = useState<{
    id: string;
    edge: 'start' | 'end';
  } | null>(null);

  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const waveRef = useRef<HTMLDivElement>(null);

  const effectiveDuration = Math.max(
    1,
    decodedDur || audioDurationSec || (segments.length ? segments[segments.length - 1].end : 60)
  );

  // Decode waveform immediately whenever Audio Full changes (works offline, no API key needed)
  useEffect(() => {
    let cancelled = false;
    if (!audioDataUrl) {
      audioBufferRef.current = null;
      setPeaks([]);
      setDecodedDur(0);
      setSelectedId(null);
      return;
    }
    const ctx = new AudioContext();
    const bytes = dataUrlToBytes(audioDataUrl);
    ctx
      .decodeAudioData(bytes.buffer.slice(0) as ArrayBuffer)
      .then((buffer) => {
        if (cancelled) return;
        audioBufferRef.current = buffer;
        setDecodedDur(buffer.duration);
        setPeaks(computeWaveformPeaks(buffer, 180));
      })
      .catch(() => {
        if (!cancelled) {
          audioBufferRef.current = null;
          setPeaks([]);
        }
      })
      .finally(() => {
        void ctx.close().catch(() => {});
      });
    return () => {
      cancelled = true;
    };
  }, [audioDataUrl]);

  const sortedSegments = useMemo(
    () => [...segments].sort((a, b) => a.start - b.start),
    [segments]
  );

  const selectedSegment = useMemo(
    () => sortedSegments.find((s) => s.id === selectedId) ?? sortedSegments[0] ?? null,
    [sortedSegments, selectedId]
  );

  const clientXToTime = (clientX: number): number => {
    const el = waveRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * effectiveDuration).toFixed(2));
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const t = clientXToTime(e.clientX);
      const next = segments.map((s) => {
        if (s.id !== dragging.id) return s;
        if (dragging.edge === 'start') {
          return { ...s, start: Math.max(0, Math.min(s.end - 0.15, t)) };
        }
        return { ...s, end: Math.min(effectiveDuration, Math.max(s.start + 0.15, t)) };
      });
      onSegmentsChange(next, summary, notes);
    };
    const onUp = () => setDragging(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, segments, effectiveDuration, onSegmentsChange, summary, notes]);

  const decodeCurrentBuffer = async (): Promise<AudioBuffer> => {
    if (audioBufferRef.current) return audioBufferRef.current;
    if (!audioDataUrl) throw new Error('Impor Audio Full terlebih dahulu.');
    const ctx = new AudioContext();
    try {
      const bytes = dataUrlToBytes(audioDataUrl);
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0) as ArrayBuffer);
      audioBufferRef.current = decoded;
      setDecodedDur(decoded.duration);
      setPeaks(computeWaveformPeaks(decoded, 180));
      return decoded;
    } finally {
      await ctx.close().catch(() => {});
    }
  };

  const analyzeWithAi = async () => {
    if (!audioDataUrl) return;
    setBusy(true);
    setError('');
    setCopied(false);
    setApplied(false);
    try {
      const decoded = await decodeCurrentBuffer();
      const wav = encodePcmWav(decoded);
      const audioBase64 = toBase64(wav);
      if (audioBase64.length > MAX_AUDIO_BASE64_LENGTH) {
        throw new Error('Audio terlalu panjang untuk dianalisis. Gunakan audio sekitar 60 detik (maks ~6 menit).');
      }
      const response = await fetch('/api/audio-director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: 'audio/wav',
          durationSec: decoded.duration,
          fileName: audioName || 'audio-full',
          userPrompt: userPrompt.trim(),
          characterNames: characters.map((c) => getShortCharacterName(c.name)),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Analisis audio gagal.');

      const rawSegments = Array.isArray(payload.segments) ? payload.segments : [];
      let nextSegments: AudioSyncSegment[] = rawSegments.map(
        (s: Record<string, unknown>, idx: number) => {
          const speaker = typeof s.speaker === 'string' ? s.speaker : '';
          return {
            id: typeof s.id === 'string' && s.id ? s.id : makeAudioSegmentId() + `-${idx}`,
            start: Number(s.start) || 0,
            end: Math.max((Number(s.start) || 0) + 0.15, Number(s.end) || 0.5),
            kind: normalizeSegmentKind(typeof s.kind === 'string' ? s.kind : undefined),
            speaker,
            actorCharacterId: matchSpeakerToCharacterId(speaker, characters, activeCharacterId),
            text: typeof s.text === 'string' ? s.text : '',
            event: typeof s.event === 'string' ? s.event : '',
            emotion: typeof s.emotion === 'string' ? s.emotion : '',
            visual: typeof s.visual === 'string' ? s.visual : '',
          };
        }
      );

      if (snapToWave) {
        nextSegments = snapSegmentsToWaveform(nextSegments, decoded);
      }

      const nextSummary = typeof payload.summary === 'string' ? payload.summary : '';
      const nextNotes = Array.isArray(payload.notes) ? (payload.notes as string[]) : [];
      const nextScript = typeof payload.scriptText === 'string' ? payload.scriptText : '';
      setScriptText(nextScript);
      onSegmentsChange(nextSegments, nextSummary, nextNotes);
      if (nextSegments[0]) setSelectedId(nextSegments[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio tidak dapat dianalisis.');
    } finally {
      setBusy(false);
    }
  };

  const detectLocal = async () => {
    if (!audioDataUrl) return;
    setBusy(true);
    setError('');
    setApplied(false);
    try {
      const decoded = await decodeCurrentBuffer();
      const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[0];
      const detected = detectLocalAudioSegments(
        decoded,
        activeChar ? getShortCharacterName(activeChar.name) : 'Pembicara 1',
        activeChar?.id
      );
      if (detected.length === 0) {
        setError('Tidak ditemukan suara yang cukup kuat. Tambahkan segmen manual dengan tombol + Segmen.');
        return;
      }
      onSegmentsChange(
        detected,
        `Deteksi lokal menemukan ${detected.length} bagian suara.`,
        ['Isi teks subtitle tiap segmen di editor di bawah agar langsung tampil di video.']
      );
      setSelectedId(detected[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca gelombang suara.');
    } finally {
      setBusy(false);
    }
  };

  const handleSnapNow = () => {
    const buffer = audioBufferRef.current;
    if (!buffer || segments.length === 0) return;
    onSegmentsChange(snapSegmentsToWaveform(segments, buffer), summary, notes);
  };

  const updateSegment = (id: string, patch: Partial<AudioSyncSegment>) => {
    onSegmentsChange(
      segments.map((s) => {
        if (s.id !== id) return s;
        const merged = { ...s, ...patch };
        merged.start = Math.max(0, Math.min(effectiveDuration - 0.1, Number(merged.start.toFixed(2))));
        merged.end = Math.max(merged.start + 0.1, Math.min(effectiveDuration, Number(merged.end.toFixed(2))));
        return merged;
      }),
      summary,
      notes
    );
  };

  const addSegmentAtPlayhead = () => {
    const start = Number(Math.max(0, Math.min(effectiveDuration - 0.5, playheadTime)).toFixed(2));
    const end = Number(Math.min(effectiveDuration, start + 2.0).toFixed(2));
    const activeChar = characters.find((c) => c.id === activeCharacterId) ?? characters[0];
    const nextSeg: AudioSyncSegment = {
      id: makeAudioSegmentId(),
      start,
      end,
      kind: 'dialogue',
      speaker: activeChar ? getShortCharacterName(activeChar.name) : 'Pembicara 1',
      actorCharacterId: activeChar?.id,
      text: '',
      event: '',
      emotion: 'normal',
      visual: 'diam',
    };
    onSegmentsChange([...segments, nextSeg].sort((a, b) => a.start - b.start), summary, notes);
    setSelectedId(nextSeg.id);
  };

  const deleteSegment = (id: string) => {
    const next = segments.filter((s) => s.id !== id);
    onSegmentsChange(next, summary, notes);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
  };

  const handleApply = () => {
    if (sortedSegments.length === 0) return;
    onApplyToProject({
      segments: sortedSegments,
      scriptText,
      durationSec: effectiveDuration,
      summary,
      notes,
    });
    setApplied(true);
    window.setTimeout(() => setApplied(false), 2200);
  };

  const copyScript = async () => {
    if (!scriptText) return;
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Gagal menyalin naskah otomatis.');
    }
  };

  const playheadPct = Math.max(
    0,
    Math.min(100, (playheadTime / Math.max(0.1, effectiveDuration)) * 100)
  );

  return (
    <section className="px-3 py-2.5 border-b border-[#2A303B] bg-[#171C24] text-[#E6E9EF] space-y-2.5 max-h-[340px] overflow-y-auto">
      {/* Header & Actions */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Brain className="w-4 h-4 text-[#8DBBFF] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold flex items-center gap-2">
              <span>Audio-First Sync Director</span>
              <span className="text-[10px] font-mono text-[#E5A035]">
                Ideal ≤ 60d
              </span>
              {audioDurationSec ? (
                <span className="text-[10px] font-mono text-[#8D96A5]">
                  ({audioDurationSec.toFixed(1)}d)
                </span>
              ) : null}
            </div>
            <div className="text-[10px] text-[#8D96A5]">
              Kunci subtitle, lip-sync volume suara, dan pergantian ekspresi langsung ke detik audio asli.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={!audioDataUrl || busy}
            onClick={() => void detectLocal()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] disabled:opacity-40 text-[#E6E9EF] text-[11px] font-medium cursor-pointer disabled:cursor-not-allowed"
            title="Deteksi bagian bersuara langsung di browser tanpa kunci AI"
          >
            <Activity className="w-3.5 h-3.5 text-[#6CC4A1]" />
            <span>Deteksi Cepat</span>
          </button>
          <button
            type="button"
            disabled={!audioDataUrl || busy}
            onClick={() => void analyzeWithAi()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#2869A8] hover:bg-[#347DBF] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {busy ? (
              <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <WandSparkles className="w-3.5 h-3.5" />
            )}
            <span>{busy ? 'Menganalisis...' : 'Analisis AI + Snap'}</span>
          </button>
        </div>
      </div>

      {/* Hybrid Prompt Guidance + Subtitle Toggles */}
      {audioDataUrl && (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2 items-start">
          <textarea
            rows={2}
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder="Opsional: tempel teks dialog/prompt kamu untuk dicocokkan ke timestamp audio. Kosongkan agar AI menyusun otomatis dari audio."
            className="w-full rounded border border-[#2A303B] bg-[#11161D] px-2.5 py-1.5 text-[11px] text-[#E6E9EF] placeholder:text-[#667085] focus:outline-none focus:border-[#4A90D9] resize-none"
          />
          <div className="flex flex-wrap md:flex-col gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={() => onToggleAudioSync(!audioSyncEnabled)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border cursor-pointer ${
                audioSyncEnabled
                  ? 'bg-[#2869A8]/25 border-[#4A90D9] text-[#B5D3FF]'
                  : 'bg-[#121418] border-[#2A303B] text-[#8D96A5]'
              }`}
            >
              {audioSyncEnabled ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{audioSyncEnabled ? 'Kunci Jam Audio: ON' : 'Kunci Jam Audio: OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleVideoSubtitles(!showVideoSubtitles)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border cursor-pointer ${
                showVideoSubtitles
                  ? 'bg-[#E5A035]/20 border-[#E5A035] text-[#F6C453]'
                  : 'bg-[#121418] border-[#2A303B] text-[#8D96A5]'
              }`}
            >
              <Subtitles className="w-3 h-3" />
              <span>{showVideoSubtitles ? 'Subtitle Video: ON' : 'Subtitle Video: OFF'}</span>
            </button>
            <label className="inline-flex items-center gap-1.5 text-[#AAB4C2] px-1 cursor-pointer">
              <input
                type="checkbox"
                checked={showSfxSubtitles}
                onChange={(e) => onToggleSfxSubtitles(e.target.checked)}
                className="accent-[#E5A035]"
              />
              <span>Tampil [SFX/Musik]</span>
            </label>
          </div>
        </div>
      )}

      {!audioDataUrl && (
        <div className="text-[11px] text-[#AAB4C2]">
          Impor Audio Full (MP3/WAV, ideal ≤ 60 detik) di bar atas untuk menampilkan waveform, lip-sync otomatis, dan subtitle di layar video.
        </div>
      )}

      {audioDurationSec && audioDurationSec > 68 && (
        <div className="rounded border border-[#6E5629] bg-[#2B2418] px-2.5 py-1.5 text-[10px] text-[#F1CF83]">
          Durasi audio {stamp(audioDurationSec)}. Untuk akurasi paling rapat, disarankan sekitar 60 detik per klip.
        </div>
      )}

      {error && (
        <div className="rounded border border-[#713B42] bg-[#321F24] p-2 text-[11px] text-[#FFB8BD]">
          {error}
        </div>
      )}

      {/* Interactive Waveform Strip */}
      {audioDataUrl && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] text-[#8D96A5]">
            <span>
              Waveform ({stamp(playheadTime)} / {stamp(effectiveDuration)}) · Klik untuk lompat, tarik tepi blok untuk presisi.
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={snapToWave}
                  onChange={(e) => setSnapToWave(e.target.checked)}
                  className="accent-[#4A90D9]"
                />
                <span>Auto-snap AI</span>
              </label>
              {sortedSegments.length > 0 && (
                <button
                  type="button"
                  onClick={handleSnapNow}
                  className="text-[#8DBBFF] hover:text-[#B5D3FF] cursor-pointer"
                >
                  Snap Ulang
                </button>
              )}
              <button
                type="button"
                onClick={addSegmentAtPlayhead}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#E6E9EF] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Segmen</span>
              </button>
            </div>
          </div>

          <div
            ref={waveRef}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).dataset.handle) return;
              onSeek(clientXToTime(e.clientX));
            }}
            className="relative h-14 rounded border border-[#303B4A] bg-[#0F1319] overflow-hidden cursor-pointer select-none"
          >
            {/* Waveform Bars */}
            <div className="absolute inset-0 flex items-center gap-[1px] px-0.5 pointer-events-none">
              {(peaks.length ? peaks : Array(90).fill(0.1)).map((p, i) => (
                <div
                  key={i}
                  className="flex-1 bg-[#4A90D9]/45 rounded-[1px]"
                  style={{ height: `${Math.max(6, Math.round(p * 88))}%` }}
                />
              ))}
            </div>

            {/* Segment Blocks */}
            {sortedSegments.map((seg) => {
              const left = (seg.start / effectiveDuration) * 100;
              const width = Math.max(0.8, ((seg.end - seg.start) / effectiveDuration) * 100);
              const isSelected = selectedSegment?.id === seg.id;
              const st = KIND_STYLE[seg.kind];
              return (
                <div
                  key={seg.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(seg.id);
                    onSeek(seg.start);
                  }}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  className={`absolute top-0 bottom-0 border-l-2 border-r-2 ${st.block} ${
                    isSelected ? 'border-[#FFFFFF] z-10' : st.border
                  }`}
                  title={`${stamp(seg.start)}–${stamp(seg.end)} ${seg.text || seg.event || st.label}`}
                >
                  <div
                    data-handle="start"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(seg.id);
                      setDragging({ id: seg.id, edge: 'start' });
                    }}
                    className="absolute left-[-4px] top-0 bottom-0 w-2 cursor-ew-resize"
                  />
                  <div
                    data-handle="end"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(seg.id);
                      setDragging({ id: seg.id, edge: 'end' });
                    }}
                    className="absolute right-[-4px] top-0 bottom-0 w-2 cursor-ew-resize"
                  />
                </div>
              );
            })}

            {/* Playhead */}
            <div
              style={{ left: `${playheadPct}%` }}
              className="absolute top-0 bottom-0 w-[2px] bg-[#E5A035] pointer-events-none z-20"
            />
          </div>
        </div>
      )}

      {/* Summary & Selected Segment Editor */}
      {summary && (
        <div className="rounded border border-[#303B4A] bg-[#11161D] px-2.5 py-1.5 text-[10px] text-[#C8CFD9]">
          <span className="font-semibold text-[#E6E9EF]">Ringkasan: </span>
          {summary}
        </div>
      )}

      {selectedSegment && (
        <div className="rounded border border-[#38465A] bg-[#11161D] p-2.5 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`font-semibold ${KIND_STYLE[selectedSegment.kind].badge}`}>
                Edit Segmen
              </span>
              <span className="font-mono text-[#8D96A5]">
                {stamp(selectedSegment.start)}–{stamp(selectedSegment.end)}
              </span>
              <button
                type="button"
                onClick={() => updateSegment(selectedSegment.id, { start: selectedSegment.start - 0.1 })}
                className="px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] text-[10px] cursor-pointer"
              >
                Awal -0.1d
              </button>
              <button
                type="button"
                onClick={() => updateSegment(selectedSegment.id, { start: selectedSegment.start + 0.1 })}
                className="px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] text-[10px] cursor-pointer"
              >
                Awal +0.1d
              </button>
              <button
                type="button"
                onClick={() => updateSegment(selectedSegment.id, { end: selectedSegment.end - 0.1 })}
                className="px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] text-[10px] cursor-pointer"
              >
                Akhir -0.1d
              </button>
              <button
                type="button"
                onClick={() => updateSegment(selectedSegment.id, { end: selectedSegment.end + 0.1 })}
                className="px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] text-[10px] cursor-pointer"
              >
                Akhir +0.1d
              </button>
            </div>
            <button
              type="button"
              onClick={() => deleteSegment(selectedSegment.id)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[#F0A6AA] hover:bg-[#3A2024] text-[10px] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus</span>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
            <select
              value={selectedSegment.kind}
              onChange={(e) =>
                updateSegment(selectedSegment.id, { kind: e.target.value as AudioSegmentKind })
              }
              className="bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-1 text-[10px]"
            >
              <option value="dialogue">Dialog</option>
              <option value="sfx">SFX</option>
              <option value="music">Musik</option>
              <option value="silence">Jeda</option>
            </select>

            <select
              value={selectedSegment.actorCharacterId ?? activeCharacterId}
              onChange={(e) => {
                const ch = characters.find((c) => c.id === e.target.value);
                updateSegment(selectedSegment.id, {
                  actorCharacterId: e.target.value,
                  speaker: ch ? getShortCharacterName(ch.name) : selectedSegment.speaker,
                });
              }}
              className="bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-1 text-[10px]"
            >
              {characters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {getShortCharacterName(ch.name)}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={selectedSegment.emotion ?? ''}
              onChange={(e) => updateSegment(selectedSegment.id, { emotion: e.target.value })}
              placeholder="Ekspresi (senang, kaget...)"
              className="bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-1 text-[10px]"
            />

            <input
              type="text"
              value={selectedSegment.visual ?? ''}
              onChange={(e) => updateSegment(selectedSegment.id, { visual: e.target.value })}
              placeholder="Gerakan (diam, tunjuk...)"
              className="bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-1 text-[10px]"
            />
          </div>

          {selectedSegment.kind === 'dialogue' ? (
            <input
              type="text"
              value={selectedSegment.text ?? ''}
              onChange={(e) => updateSegment(selectedSegment.id, { text: e.target.value })}
              placeholder="Teks dialog & subtitle yang tampil di layar video..."
              className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-[11px]"
            />
          ) : (
            <input
              type="text"
              value={selectedSegment.event ?? ''}
              onChange={(e) => updateSegment(selectedSegment.id, { event: e.target.value })}
              placeholder="Label SFX / musik (contoh: telepon berdering, tepuk tangan, intro gitar)"
              className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-[11px]"
            />
          )}
        </div>
      )}

      {/* Segment List + Apply Button */}
      {sortedSegments.length > 0 && (
        <div className="space-y-2">
          <div className="max-h-36 overflow-auto rounded border border-[#303B4A] divide-y divide-[#232A36]">
            {sortedSegments.map((s) => {
              const st = KIND_STYLE[s.kind];
              const isSelected = selectedSegment?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(s.id);
                    onSeek(s.start);
                  }}
                  className={`w-full text-left grid grid-cols-[88px_46px_1fr] gap-2 px-2 py-1.5 text-[10px] cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#2869A8]/20' : 'hover:bg-[#1E242E]'
                  }`}
                >
                  <span className="font-mono text-[#8DBBFF] tabular-nums">
                    {stamp(s.start)}–{stamp(s.end)}
                  </span>
                  <span className={`font-semibold ${st.badge}`}>{st.label}</span>
                  <span className="truncate text-[#E6E9EF]">
                    {s.kind === 'dialogue'
                      ? `${s.speaker ? `${s.speaker}: ` : ''}${s.text || '(belum ada teks subtitle)'}`
                      : s.event || st.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-[10px] text-[#8D96A5] flex items-center gap-1">
              <AudioLines className="w-3 h-3" />
              <span>{sortedSegments.length} segmen terkunci. Putar di atas untuk cek lip-sync & subtitle.</span>
            </div>
            <div className="flex items-center gap-1.5">
              {scriptText && (
                <button
                  type="button"
                  onClick={() => void copyScript()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] text-[#8DBBFF] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copied ? 'Tersalin!' : 'Salin Naskah'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#E5A035] hover:bg-[#f0b048] text-[#121418] text-[11px] font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{applied ? 'Diterapkan!' : 'Terapkan ke Video & Timeline'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {notes?.length ? (
        <div className="text-[10px] text-[#D6B77A]">Catatan: {notes.join(' ')}</div>
      ) : null}
    </section>
  );
};
