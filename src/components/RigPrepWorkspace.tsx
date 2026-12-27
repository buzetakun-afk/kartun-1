import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { BoneId, CharacterAsset } from '../types/puppet';
import { BONE_IDS, createStarterBones } from '../engine/skeleton';
import {
  DraftSliceMap,
  applyRigSlicesToCharacter,
  extractDraftSlices,
  loadHtmlImage,
  revertCharacterToFlatPng,
  suggestRigRegions,
} from '../engine/pngSlicer';

interface RigPrepWorkspaceProps {
  character: CharacterAsset;
  onApplyRig: (updated: CharacterAsset) => void;
  onCancel: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const BONE_LABELS = new Map(
  createStarterBones().map((b) => [b.id, b.label])
);

const BONE_COLORS: Record<BoneId, string> = {
  head: '#E5A035',
  body: '#4A90D9',
  leftUpperArm: '#6CC4A1',
  leftForearm: '#59B491',
  leftHand: '#45A07E',
  rightUpperArm: '#7ED2B2',
  rightForearm: '#68C2A1',
  rightHand: '#51AE8E',
  leftThigh: '#B892E0',
  leftShin: '#A67CD4',
  leftFoot: '#9368C2',
  rightThigh: '#CFAEEB',
  rightShin: '#BC95DE',
  rightFoot: '#AA7FD1',
};

type DragKind =
  | { type: 'move'; boneId: BoneId; startX: number; startY: number; origX: number; origY: number }
  | {
      type: 'resize';
      boneId: BoneId;
      corner: 'nw' | 'ne' | 'sw' | 'se';
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | { type: 'pin'; boneId: BoneId };

export const RigPrepWorkspace: React.FC<RigPrepWorkspaceProps> = ({
  character,
  onApplyRig,
  onCancel,
  onNotify,
}) => {
  const [slices, setSlices] = useState<DraftSliceMap | null>(null);
  const [selectedBone, setSelectedBone] = useState<BoneId>('head');
  const [isApplying, setIsApplying] = useState(false);
  const [imgSize, setImgSize] = useState({
    w: character.naturalWidth || 500,
    h: character.naturalHeight || 700,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const slicesRef = useRef<DraftSliceMap | null>(null);
  slicesRef.current = slices;
  const [displayScale, setDisplayScale] = useState(1);
  const dragRef = useRef<DragKind | null>(null);

  useEffect(() => {
    let active = true;
    if (!character.sourceImageDataUrl) return;
    loadHtmlImage(character.sourceImageDataUrl)
      .then((img) => {
        if (!active) return;
        setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
        const existing = extractDraftSlices(character);
        setSlices(existing ?? suggestRigRegions(img));
      })
      .catch((err) => {
        onNotify(err instanceof Error ? err.message : 'Gagal memuat file PNG.', true);
      });
    return () => {
      active = false;
    };
  }, [character.id]);

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pad = 48;
      const s = Math.min(
        (rect.width - pad) / Math.max(1, imgSize.w),
        (rect.height - pad) / Math.max(1, imgSize.h),
        2.2
      );
      setDisplayScale(Math.max(0.15, s));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [imgSize]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !slicesRef.current) return;

      if (drag.type === 'move') {
        const dx = (e.clientX - drag.startX) / displayScale;
        const dy = (e.clientY - drag.startY) / displayScale;
        setSlices((prev) => {
          if (!prev) return prev;
          const s = prev[drag.boneId];
          const nx = Math.max(0, Math.min(imgSize.w - s.width, Math.round(drag.origX + dx)));
          const ny = Math.max(0, Math.min(imgSize.h - s.height, Math.round(drag.origY + dy)));
          return {
            ...prev,
            [drag.boneId]: { ...s, x: nx, y: ny },
          };
        });
      } else if (drag.type === 'resize') {
        const dx = (e.clientX - drag.startX) / displayScale;
        const dy = (e.clientY - drag.startY) / displayScale;
        setSlices((prev) => {
          if (!prev) return prev;
          const s = prev[drag.boneId];
          let x = drag.origX;
          let y = drag.origY;
          let w = drag.origW;
          let h = drag.origH;
          if (drag.corner.includes('e')) {
            w = Math.max(16, Math.min(imgSize.w - x, Math.round(drag.origW + dx)));
          }
          if (drag.corner.includes('s')) {
            h = Math.max(16, Math.min(imgSize.h - y, Math.round(drag.origH + dy)));
          }
          if (drag.corner.includes('w')) {
            const nextX = Math.max(0, Math.min(drag.origX + drag.origW - 16, Math.round(drag.origX + dx)));
            w = drag.origW + (drag.origX - nextX);
            x = nextX;
          }
          if (drag.corner.includes('n')) {
            const nextY = Math.max(0, Math.min(drag.origY + drag.origH - 16, Math.round(drag.origY + dy)));
            h = drag.origH + (drag.origY - nextY);
            y = nextY;
          }
          return {
            ...prev,
            [drag.boneId]: { ...s, x, y, width: w, height: h },
          };
        });
      } else if (drag.type === 'pin') {
        const boxEl = frameRef.current;
        if (!boxEl) return;
        const rect = boxEl.getBoundingClientRect();
        const imgX = (e.clientX - rect.left) / displayScale;
        const imgY = (e.clientY - rect.top) / displayScale;
        setSlices((prev) => {
          if (!prev) return prev;
          const s = prev[drag.boneId];
          const px = Math.max(0, Math.min(1, (imgX - s.x) / Math.max(1, s.width)));
          const py = Math.max(0, Math.min(1, (imgY - s.y) / Math.max(1, s.height)));
          return {
            ...prev,
            [drag.boneId]: { ...s, px: Number(px.toFixed(3)), py: Number(py.toFixed(3)) },
          };
        });
      }
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [displayScale, imgSize]);

  const handleAutoSuggest = async () => {
    if (!character.sourceImageDataUrl) return;
    try {
      const img = await loadHtmlImage(character.sourceImageDataUrl);
      const suggested = suggestRigRegions(img);
      setSlices(suggested);
      onNotify(
        'Kotak awal ditempatkan dari siluet PNG. Sesuaikan kotak dan pin sendi sebelum menerapkan rig.'
      );
    } catch {
      onNotify('Tidak dapat menganalisis siluet PNG.', true);
    }
  };

  const handleApply = async () => {
    if (!slices) return;
    setIsApplying(true);
    try {
      const updated = await applyRigSlicesToCharacter(character, slices);
      onApplyRig(updated);
      onNotify(`"${character.name}" berhasil dipotong menjadi rig bagian tubuh.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menerapkan rig.', true);
    } finally {
      setIsApplying(false);
    }
  };

  const handleRevertFlat = () => {
    const flat = revertCharacterToFlatPng(character);
    onApplyRig(flat);
    onNotify('Karakter dikembalikan menjadi PNG datar tanpa rig.');
  };

  const activeSlice = slices?.[selectedBone];
  const blockedParents = new Set<BoneId>([selectedBone]);
  if (slices) {
    let added = true;
    while (added) {
      added = false;
      for (const id of BONE_IDS) {
        const pid = slices[id]?.parentId;
        if (pid && blockedParents.has(pid) && !blockedParents.has(id)) {
          blockedParents.add(id);
          added = true;
        }
      }
    }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#121418]">
      {/* Header ruang persiapan */}
      <div className="px-4 py-2.5 bg-[#181B21] border-b border-[#2A303B] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#E6E9EF] truncate">
            Siapkan Rig · {character.name}
          </div>
          <div className="text-[11px] text-[#8D96A5] truncate">
            Seret kotak irisan ke setiap bagian tubuh lalu posisikan pin kuning tepat di titik sendinya.
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAutoSuggest}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs font-medium text-[#E6E9EF] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E5A035]" />
            <span>Sarankan Area Otomatis</span>
          </button>
          {character.sourceType === 'cutout-rig' && (
            <button
              type="button"
              onClick={handleRevertFlat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs font-medium text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Datar</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs text-[#C8CFD9] cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isApplying || !slices}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E5A035] hover:bg-[#EFB04B] disabled:opacity-50 text-[#121418] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isApplying ? 'Memotong...' : 'Terapkan Rig'}</span>
          </button>
        </div>
      </div>

      {/* Kanvas Utama + Daftar Bagian */}
      <div className="flex-1 flex min-h-0">
        <div
          ref={containerRef}
          className="flex-1 studio-checkerboard flex items-center justify-center overflow-hidden relative p-6"
        >
          {character.sourceImageDataUrl && slices && (
            <div
              ref={frameRef}
              className="relative shadow-2xl border border-[#2A303B]"
              style={{
                width: `${imgSize.w * displayScale}px`,
                height: `${imgSize.h * displayScale}px`,
              }}
            >
              <img
                src={character.sourceImageDataUrl}
                alt={character.name}
                draggable={false}
                className="w-full h-full object-contain pointer-events-none select-none"
              />

              {BONE_IDS.map((boneId) => {
                const s = slices[boneId];
                if (!s.visible && boneId !== selectedBone) return null;
                const isSelected = boneId === selectedBone;
                const color = BONE_COLORS[boneId];

                return (
                  <div
                    key={boneId}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedBone(boneId);
                      dragRef.current = {
                        type: 'move',
                        boneId,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: s.x,
                        origY: s.y,
                      };
                    }}
                    style={{
                      left: `${s.x * displayScale}px`,
                      top: `${s.y * displayScale}px`,
                      width: `${s.width * displayScale}px`,
                      height: `${s.height * displayScale}px`,
                      borderColor: color,
                      zIndex: isSelected ? 40 : 10,
                    }}
                    className={`absolute border cursor-move transition-opacity ${
                      isSelected
                        ? 'border-2 bg-white/10 opacity-100'
                        : 'border-dashed opacity-55 hover:opacity-90'
                    }`}
                  >
                    {isSelected && (
                      <div
                        style={{ backgroundColor: color }}
                        className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-semibold text-[#121418] rounded-t whitespace-nowrap pointer-events-none"
                      >
                        {BONE_LABELS.get(boneId)}
                      </div>
                    )}

                    {isSelected &&
                      (['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                        const posClass =
                          corner === 'nw'
                            ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                            : corner === 'ne'
                            ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                            : corner === 'sw'
                            ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                            : '-bottom-1.5 -right-1.5 cursor-nwse-resize';
                        return (
                          <div
                            key={corner}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              dragRef.current = {
                                type: 'resize',
                                boneId,
                                corner,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: s.x,
                                origY: s.y,
                                origW: s.width,
                                origH: s.height,
                              };
                            }}
                            className={`absolute w-3 h-3 rounded-sm bg-white border border-[#121418] ${posClass}`}
                          />
                        );
                      })}

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedBone(boneId);
                        dragRef.current = { type: 'pin', boneId };
                      }}
                      style={{
                        left: `${s.px * 100}%`,
                        top: `${s.py * 100}%`,
                      }}
                      title="Seret pin titik sendi"
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#121418] cursor-crosshair ${
                        isSelected
                          ? 'w-4 h-4 bg-[#E5A035] ring-2 ring-white/80'
                          : 'w-2.5 h-2.5 bg-[#E5A035]/90'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel Daftar Bagian */}
        <div className="w-60 shrink-0 bg-[#181B21] border-l border-[#2A303B] flex flex-col min-h-0">
          <div className="px-3 py-2.5 border-b border-[#2A303B] text-[11px] font-medium text-[#8D96A5]">
            Irisan Bagian Tubuh
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 min-h-0">
            {slices &&
              BONE_IDS.map((id) => {
                const s = slices[id];
                const isSel = id === selectedBone;
                return (
                  <div
                    key={id}
                    onClick={() => setSelectedBone(id)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#1F242C] text-[#E6E9EF]'
                        : 'text-[#8D96A5] hover:bg-[#1C2027] hover:text-[#E6E9EF]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: BONE_COLORS[id] }}
                    />
                    <span className="truncate flex-1">{BONE_LABELS.get(id)}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSlices((prev) =>
                          prev
                            ? { ...prev, [id]: { ...prev[id], visible: !prev[id].visible } }
                            : prev
                        );
                      }}
                      className="p-0.5 text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
                      title={s.visible ? 'Sembunyikan bagian' : 'Tampilkan bagian'}
                    >
                      {s.visible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  </div>
                );
              })}
          </div>

          {activeSlice && (
            <div className="p-3 border-t border-[#2A303B] space-y-2.5 text-xs">
              <div className="font-medium text-[#E6E9EF] truncate">
                {BONE_LABELS.get(selectedBone)}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#8D96A5]">Urutan Lapisan</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono tabular-nums text-[11px] text-[#C8CFD9] mr-1">
                    {activeSlice.zIndex}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSlices((prev) =>
                        prev
                          ? {
                              ...prev,
                              [selectedBone]: {
                                ...prev[selectedBone],
                                zIndex: prev[selectedBone].zIndex - 1,
                              },
                            }
                          : prev
                      )
                    }
                    className="p-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] cursor-pointer"
                    title="Kirim ke belakang"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSlices((prev) =>
                        prev
                          ? {
                              ...prev,
                              [selectedBone]: {
                                ...prev[selectedBone],
                                zIndex: prev[selectedBone].zIndex + 1,
                              },
                            }
                          : prev
                      )
                    }
                    className="p-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] cursor-pointer"
                    title="Bawa ke depan"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {selectedBone !== 'body' && (
                <div className="space-y-1">
                  <label className="text-[11px] text-[#8D96A5] block">
                    Tulang Induk
                  </label>
                  <select
                    value={activeSlice.parentId ?? 'body'}
                    onChange={(e) =>
                      setSlices((prev) =>
                        prev
                          ? {
                              ...prev,
                              [selectedBone]: {
                                ...prev[selectedBone],
                                parentId: e.target.value as BoneId,
                              },
                            }
                          : prev
                      )
                    }
                    className="w-full bg-[#121418] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  >
                    {BONE_IDS.filter((id) => !blockedParents.has(id)).map((id) => (
                      <option key={id} value={id}>
                        {BONE_LABELS.get(id)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono tabular-nums text-[#8D96A5] pt-1">
                <div>X: {Math.round(activeSlice.x)}px</div>
                <div>Y: {Math.round(activeSlice.y)}px</div>
                <div>L: {Math.round(activeSlice.width)}px</div>
                <div>T: {Math.round(activeSlice.height)}px</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
