import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles, X } from 'lucide-react';
import type { BackgroundPresetId, CharacterAsset } from '../types/puppet';
import { BACKGROUND_PRESETS } from '../engine/backgrounds';
import { getShortCharacterName } from '../engine/storyScript';
import {
  buildMasterScriptPrompt,
  PROMPT_TONES,
  type PromptToneId,
} from '../engine/scriptPromptMaster';

interface PromptMasterModalProps {
  open: boolean;
  characters: CharacterAsset[];
  activeStageCharacterIds?: string[];
  onClose: () => void;
}

const LINE_OPTIONS = [15, 25, 40, 60] as const;

export const PromptMasterModal: React.FC<PromptMasterModalProps> = ({
  open,
  characters,
  activeStageCharacterIds = [],
  onClose,
}) => {
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<PromptToneId>('lucu');
  const [targetLines, setTargetLines] = useState<number>(25);
  const [openingBackground, setOpeningBackground] = useState<
    Exclude<BackgroundPresetId, 'custom'> | 'auto'
  >('auto');
  const [maxScenes, setMaxScenes] = useState<1 | 2 | 3>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const promptText = useMemo(
    () =>
      buildMasterScriptPrompt({
        characters,
        selectedCharacterIds: selectedIds.length > 0 ? selectedIds : undefined,
        topic,
        tone,
        targetLines,
        openingBackground,
        maxScenes,
      }),
    [characters, selectedIds, topic, tone, targetLines, openingBackground, maxScenes]
  );

  if (!open) return null;

  const toggleCharacter = (id: string) => {
    setSelectedIds((curr) =>
      curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleDownload = () => {
    const blob = new Blob([promptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prompt-master-naskah-studio.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#181B21] border border-[#2A303B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#2A303B] bg-[#14171D]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#E5A035] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-[#E6E9EF] truncate">
                Prompt Naskah Natural & Arahan Akting (Untuk AI Lain)
              </h2>
              <p className="text-[11px] text-[#8D96A5] truncate">
                Dialog percakapan natural, arahan ekspresi, gerakan, dan tempo bicara santai.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8D96A5] hover:text-[#E6E9EF] hover:bg-[#1F242C] cursor-pointer"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label className="block text-[10.5px] font-medium text-[#C8CFD9]">
                Ide / Topik Cerita (opsional)
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Kosongkan jika mau dipakai ulang sebagai template master..."
                className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2.5 py-1.5 text-xs text-[#E6E9EF] placeholder:text-[#5F6878] focus:outline-none focus:border-[#E5A035]"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[10.5px] font-medium text-[#C8CFD9]">
                  Latar Awal (Baris 1)
                </label>
                <select
                  value={openingBackground}
                  onChange={(e) =>
                    setOpeningBackground(
                      e.target.value as Exclude<BackgroundPresetId, 'custom'> | 'auto'
                    )
                  }
                  className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2 py-1.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]"
                >
                  <option value="auto">Otomatis sesuai cerita</option>
                  {BACKGROUND_PRESETS.map((bg) => (
                    <option key={bg.id} value={bg.id}>
                      {bg.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10.5px] font-medium text-[#C8CFD9]">
                  Batas Latar
                </label>
                <select
                  value={maxScenes}
                  onChange={(e) => setMaxScenes(Number(e.target.value) as 1 | 2 | 3)}
                  className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2 py-1.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]"
                >
                  <option value={1}>1 latar (Fokus)</option>
                  <option value={2}>Maks. 2 latar</option>
                  <option value={3}>Maks. 3 latar</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10.5px] font-medium text-[#C8CFD9]">
                  Gaya
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as PromptToneId)}
                  className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2 py-1.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]"
                >
                  {PROMPT_TONES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10.5px] font-medium text-[#C8CFD9]">
                  Panjang
                </label>
                <select
                  value={targetLines}
                  onChange={(e) => setTargetLines(Number(e.target.value))}
                  className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2 py-1.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]"
                >
                  {LINE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      ~{n} baris
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Filter karakter yang boleh dipakai */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10.5px] font-medium text-[#C8CFD9]">
                Batasi Karakter ({selectedIds.length === 0 ? `Semua ${characters.length}` : `${selectedIds.length} dipilih`})
              </span>
              <div className="flex items-center gap-1.5">
                {activeStageCharacterIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds(Array.from(new Set(activeStageCharacterIds)))}
                    className="px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] text-[#7BB6F0] cursor-pointer"
                  >
                    Yang di panggung
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] text-[#C8CFD9] cursor-pointer"
                >
                  Semua karakter
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 rounded-md bg-[#121418] border border-[#2A303B]">
              {characters.map((char) => {
                const picked = selectedIds.includes(char.id);
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => toggleCharacter(char.id)}
                    className={`px-2 py-0.5 rounded text-[10.5px] border transition-colors cursor-pointer ${
                      picked
                        ? 'bg-[#E5A035]/20 border-[#E5A035] text-[#E6E9EF] font-medium'
                        : 'bg-[#181B21] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
                    }`}
                  >
                    {getShortCharacterName(char.name)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Prompt Preview */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-medium text-[#C8CFD9]">
                Pratinjau Prompt Master (siap tempel ke ChatGPT / Gemini / Claude)
              </span>
              <span className="text-[10px] text-[#8D96A5] tabular-nums">
                {promptText.length} karakter
              </span>
            </div>
            <textarea
              readOnly
              value={promptText}
              rows={13}
              className="w-full bg-[#121418] border border-[#2A303B] rounded-md p-2.5 text-[11px] font-mono leading-relaxed text-[#D8DEE9] focus:outline-none focus:border-[#4A90D9] resize-y"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[#2A303B] bg-[#14171D]">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-xs font-medium text-[#E6E9EF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh .txt</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-xs font-medium text-[#C8CFD9] cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#E5A035] hover:bg-[#f0b048] text-[#121418] text-xs font-semibold cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Prompt Master</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
