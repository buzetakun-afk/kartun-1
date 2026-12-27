import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileUp,
  ImagePlus,
  Pause,
  Play,
  Redo2,
  Save,
  Square,
  Undo2,
} from 'lucide-react';

interface TopToolbarProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onImportPng: (file: File) => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  lastSavedText: string | null;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  projectName,
  onProjectNameChange,
  onImportPng,
  onSave,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  isPlaying,
  onPlay,
  onPause,
  onStop,
  onExportJson,
  onImportJson,
  lastSavedText,
}) => {
  const pngInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="h-9 shrink-0 bg-[#181B21] border-b border-[#2A303B] px-2.5 flex items-center justify-between gap-2 z-30">
      {/* Kiri: Judul + nama proyek yang bisa diedit */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="font-display font-semibold text-xs tracking-wide text-[#E6E9EF] whitespace-nowrap shrink-0">
          2D Puppet Studio
        </span>
        <span className="text-[#2A303B] select-none text-xs" aria-hidden="true">
          |
        </span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          aria-label="Nama proyek"
          className="bg-transparent hover:bg-[#1F242C] focus:bg-[#1F242C] text-[11px] text-[#C8CFD9] px-1.5 py-0.5 rounded border border-transparent focus:border-[#4A90D9] focus:outline-none w-36 truncate"
        />
      </div>

      {/* Tengah: Tombol utama & kontrol pemutaran */}
      <div className="flex items-center gap-1 shrink-0">
        <input
          ref={pngInputRef}
          type="file"
          accept="image/png"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportPng(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => pngInputRef.current?.click()}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Impor karakter PNG transparan"
        >
          <ImagePlus className="w-3 h-3" />
          <span>Impor</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Simpan proyek secara lokal (Ctrl/Cmd+S)"
        >
          <Save className="w-3 h-3 text-[#8D96A5]" />
          <span>Simpan</span>
        </button>

        <div className="h-4 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] disabled:opacity-35 disabled:hover:bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="Urungkan (Ctrl/Cmd+Z)"
        >
          <Undo2 className="w-3 h-3" />
          <span>Urungkan</span>
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] disabled:opacity-35 disabled:hover:bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="Ulangi (Ctrl/Cmd+Shift+Z)"
        >
          <Redo2 className="w-3 h-3" />
          <span>Ulangi</span>
        </button>

        <div className="h-4 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={onPlay}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isPlaying
              ? 'bg-[#4A90D9]/20 border-[#4A90D9] text-[#E6E9EF]'
              : 'bg-[#1F242C] hover:bg-[#272D37] border-[#2A303B] text-[#E6E9EF]'
          }`}
          title="Putar (Spasi)"
        >
          <Play className="w-3 h-3" />
          <span>Putar</span>
        </button>

        <button
          type="button"
          onClick={onPause}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Jeda (Spasi)"
        >
          <Pause className="w-3 h-3" />
          <span>Jeda</span>
        </button>

        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Berhenti dan kembali ke awal"
        >
          <Square className="w-3 h-3" />
          <span>Berhenti</span>
        </button>
      </div>

      {/* Kanan: Status simpan + menu cadangan JSON */}
      <div className="flex items-center gap-2 shrink-0 relative">
        {lastSavedText && (
          <span className="text-[10px] font-mono tabular-nums text-[#8D96A5] whitespace-nowrap">
            {lastSavedText}
          </span>
        )}
        <input
          ref={jsonInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportJson(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Cadangan</span>
          <ChevronDown className="w-3 h-3 text-[#8D96A5]" />
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute right-0 top-10 z-50 w-52 rounded-lg bg-[#1F242C] border border-[#2A303B] shadow-xl py-1">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExportJson();
                }}
                className="w-full px-3 py-2 text-left text-xs text-[#E6E9EF] hover:bg-[#2A313D] flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#8D96A5]" />
                <span>Ekspor Cadangan JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  jsonInputRef.current?.click();
                }}
                className="w-full px-3 py-2 text-left text-xs text-[#E6E9EF] hover:bg-[#2A313D] flex items-center gap-2 cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5 text-[#8D96A5]" />
                <span>Impor Cadangan JSON</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};
