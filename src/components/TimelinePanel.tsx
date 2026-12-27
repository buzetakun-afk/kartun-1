import React, { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import {
  EasingType,
  TimelineClip,
  TimelineKeyframe,
} from '../types/puppet';
import { TRACK_GROUPS, formatTimecode } from '../engine/timeline';

interface TimelinePanelProps {
  clip: TimelineClip;
  playheadTime: number;
  isPlaying: boolean;
  isRecording: boolean;
  selectedKeyframeId: string | null;
  onSeek: (time: number) => void;
  onToggleRecord: () => void;
  onAddKeyframe: () => void;
  onSelectKeyframe: (id: string | null) => void;
  onDeleteSelectedKeyframe: () => void;
  onClearTimeline: () => void;
  onToggleLoop: () => void;
  onDurationChange: (seconds: number) => void;
  onMoveKeyframe: (id: string, nextTime: number, commit: boolean) => void;
  onChangeKeyframeEasing: (id: string, easing: EasingType) => void;
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  clip,
  playheadTime,
  isRecording,
  selectedKeyframeId,
  onSeek,
  onToggleRecord,
  onAddKeyframe,
  onSelectKeyframe,
  onDeleteSelectedKeyframe,
  onClearTimeline,
  onToggleLoop,
  onDurationChange,
  onMoveKeyframe,
  onChangeKeyframeEasing,
}) => {
  const lanesRef = useRef<HTMLDivElement>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [draggingKf, setDraggingKf] = useState<string | null>(null);

  const selectedKf: TimelineKeyframe | undefined = clip.keyframes.find(
    (k) => k.id === selectedKeyframeId
  );

  const clientXToTime = (clientX: number): number => {
    const el = lanesRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * clip.duration).toFixed(2));
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (draggingKf) {
        onMoveKeyframe(draggingKf, clientXToTime(e.clientX), false);
      } else if (scrubbing) {
        onSeek(clientXToTime(e.clientX));
      }
    };
    const onUp = (e: PointerEvent) => {
      if (draggingKf) {
        onMoveKeyframe(draggingKf, clientXToTime(e.clientX), true);
        setDraggingKf(null);
      }
      setScrubbing(false);
    };
    if (scrubbing || draggingKf) {
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
    }
    return undefined;
  }, [scrubbing, draggingKf, clip.duration]);

  const tickStep =
    clip.duration <= 16 ? 1 : clip.duration <= 32 ? 2 : clip.duration <= 70 ? 5 : clip.duration <= 140 ? 10 : 15;
  const ticks: number[] = [];
  for (let s = 0; s <= Math.floor(clip.duration); s += tickStep) {
    ticks.push(s);
  }
  const playheadPct = (Math.min(clip.duration, Math.max(0, playheadTime)) / Math.max(0.1, clip.duration)) * 100;

  return (
    <section className="h-[136px] shrink-0 bg-[#181B21] border-t border-[#2A303B] flex flex-col">
      {/* Bilah kontrol timeline */}
      <div className="h-8 px-2.5 border-b border-[#2A303B] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleRecord}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isRecording
                ? 'bg-[#D94B4B] border-[#D94B4B] text-white'
                : 'bg-[#1F242C] hover:bg-[#272D37] border-[#2A303B] text-[#E6E9EF]'
            }`}
            title="Aktifkan perekaman gerakan mouse secara langsung (keyframe lama tidak menimpa saat merekam)"
          >
            <Circle
              className={`w-2.5 h-2.5 ${isRecording ? 'fill-white' : 'text-[#D94B4B] fill-[#D94B4B]'}`}
            />
            <span>{isRecording ? 'Merekam' : 'Rekam'}</span>
          </button>

          <button
            type="button"
            onClick={onAddKeyframe}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[11px] text-[#E6E9EF] cursor-pointer whitespace-nowrap"
            title="Tambah keyframe di posisi playhead saat ini"
          >
            <Plus className="w-3 h-3 text-[#4A90D9]" />
            <span>Keyframe</span>
          </button>

          <button
            type="button"
            onClick={onDeleteSelectedKeyframe}
            disabled={!selectedKf}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#272D37] disabled:opacity-35 border border-[#2A303B] text-[11px] text-[#E6E9EF] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            title="Hapus keyframe terpilih"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs cursor-pointer whitespace-nowrap ${
              clip.loop
                ? 'bg-[#4A90D9]/20 border-[#4A90D9] text-[#E6E9EF]'
                : 'bg-[#1F242C] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
            title="Putar berulang"
          >
            <Repeat className="w-3 h-3" />
            <span>Ulang</span>
          </button>

          {selectedKf && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-[#2A303B]">
              <span className="text-[11px] text-[#8D96A5]">Kurva</span>
              <select
                value={selectedKf.easing}
                onChange={(e) =>
                  onChangeKeyframeEasing(selectedKf.id, e.target.value as EasingType)
                }
                className="bg-[#121418] border border-[#2A303B] rounded px-1.5 py-0.5 text-[11px] text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
              >
                <option value="linear">Linear</option>
                <option value="smooth">Halus</option>
                <option value="easeInOut">Ease In-Out</option>
                <option value="power2.out">Power2 Out</option>
                <option value="back.out">Back Out</option>
                <option value="elastic.out">Elastic Out</option>
              </select>
            </div>
          )}
        </div>

        {/* Kanan: Waktu & durasi */}
        <div className="flex items-center gap-3 shrink-0 text-xs">
          <div className="font-mono tabular-nums text-[#E6E9EF]">
            {formatTimecode(playheadTime)}{' '}
            <span className="text-[#8D96A5]">/ {formatTimecode(clip.duration)}</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#8D96A5]">
            <span>Durasi</span>
            <select
              value={clip.duration}
              onChange={(e) => onDurationChange(Number(e.target.value))}
              className="bg-[#121418] border border-[#2A303B] rounded px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
            >
              {[4, 8, 12, 20, 30, 60, 90, 120, 180].map((d) => (
                <option key={d} value={d}>{d}d</option>
              ))}
              {![4, 8, 12, 20, 30, 60, 90, 120, 180].includes(clip.duration) && (
                <option value={clip.duration}>{clip.duration}d</option>
              )}
            </select>
          </label>
          {clip.keyframes.length > 0 && (
            <button
              type="button"
              onClick={onClearTimeline}
              className="text-[11px] text-[#8D96A5] hover:text-[#D94B4B] cursor-pointer whitespace-nowrap"
            >
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {/* Area jalur keyframe */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="w-[152px] shrink-0 border-r border-[#2A303B] bg-[#16191F] flex flex-col">
          <div className="h-6 border-b border-[#2A303B] px-3 flex items-center text-[10px] text-[#8D96A5]">
            Jalur
          </div>
          <div className="flex-1 flex flex-col">
            {TRACK_GROUPS.map((t) => (
              <div
                key={t.id}
                className="flex-1 border-b border-[#232833] px-3 flex items-center justify-between text-[11px] text-[#C8CFD9]"
              >
                <span className="truncate">{t.label}</span>
                <span
                  className="w-2 h-2 rounded-sm shrink-0 opacity-80"
                  style={{ backgroundColor: t.color }}
                />
              </div>
            ))}
          </div>
        </div>

        <div
          ref={lanesRef}
          className="flex-1 relative flex flex-col bg-[#121418] overflow-hidden select-none"
        >
          {/* Penggaris waktu */}
          <div
            onPointerDown={(e) => {
              setScrubbing(true);
              onSelectKeyframe(null);
              onSeek(clientXToTime(e.clientX));
            }}
            className="h-6 border-b border-[#2A303B] bg-[#16191F] relative cursor-ew-resize shrink-0"
          >
            {ticks.map((sec) => {
              const pct = (sec / Math.max(0.1, clip.duration)) * 100;
              return (
                <div
                  key={sec}
                  style={{ left: `${pct}%` }}
                  className="absolute top-0 bottom-0 border-l border-[#2F3643] pl-1 flex items-center pointer-events-none"
                >
                  <span className="text-[10px] font-mono tabular-nums text-[#8D96A5]">
                    {sec}d
                  </span>
                </div>
              );
            })}
          </div>

          {/* Baris keyframe */}
          <div
            className="flex-1 flex flex-col relative"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setScrubbing(true);
                onSelectKeyframe(null);
                onSeek(clientXToTime(e.clientX));
              }
            }}
          >
            {TRACK_GROUPS.map((track) => {
              const kfs = clip.keyframes.filter((k) => k.trackId === track.id);
              return (
                <div
                  key={track.id}
                  onPointerDown={(e) => {
                    onSelectKeyframe(null);
                    setScrubbing(true);
                    onSeek(clientXToTime(e.clientX));
                  }}
                  className="flex-1 border-b border-[#1E232C] relative"
                >
                  {kfs.map((kf) => {
                    const pct = (kf.time / Math.max(0.1, clip.duration)) * 100;
                    const isSelected = kf.id === selectedKeyframeId;
                    return (
                      <button
                        key={kf.id}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onSelectKeyframe(kf.id);
                          onSeek(kf.time);
                          setDraggingKf(kf.id);
                        }}
                        style={{
                          left: `${pct}%`,
                          backgroundColor: isSelected ? '#FFFFFF' : track.color,
                          borderColor: isSelected ? '#E5A035' : '#121418',
                        }}
                        title={`${track.label} @ ${formatTimecode(kf.time)} (${kf.easing})${
                          kf.label ? ` · ${kf.label}` : ''
                        }`}
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rotate-45 border cursor-ew-resize transition-transform hover:scale-125"
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Garis playhead */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="absolute top-0 bottom-0 w-px bg-[#E5A035] pointer-events-none z-20"
          >
            <div className="absolute -top-0.5 -left-[5px] w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-l-transparent border-r-transparent border-t-[#E5A035]" />
          </div>
        </div>
      </div>
    </section>
  );
};
