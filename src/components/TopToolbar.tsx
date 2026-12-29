import React, { useRef, useState } from 'react';
import {
  Boxes,
  ChevronDown,
  Download,
  FileText,
  FileUp,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Redo2,
  Save,
  SlidersHorizontal,
  Undo2,
  Users,
} from 'lucide-react';

export type RightDockTab = 'naskah' | 'karakter' | 'latar' | 'properti' | 'dalang';

interface TopToolbarProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onImportPng: (file: File) => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  lastSavedText: string | null;
  activeDockTab: RightDockTab | null;
  onToggleDockTab: (tab: RightDockTab) => void;
  timelineOpen: boolean;
  onToggleTimeline: () => void;
}

const DOCK_ITEMS: Array<{
  id: RightDockTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  title: string;
}> = [
  { id: 'naskah', label: 'Naskah', icon: FileText, title: 'Buka/tutup panel Naskah Cerita & Suara' },
  { id: 'karakter', label: 'Karakter', icon: Users, title: 'Buka/tutup daftar Karakter' },
  { id: 'latar', label: 'Latar', icon: ImageIcon, title: 'Buka/tutup Latar & Cuaca' },
  { id: 'properti', label: 'Properti', icon: Boxes, title: 'Buka/tutup Properti Panggung' },
  { id: 'dalang', label: 'Dalang & Sendi', icon: SlidersHorizontal, title: 'Buka/tutup kontrol Ekspresi, Pose & 14 Sendi' },
];

export const TopToolbar: React.FC<TopToolbarProps> = ({
  projectName,
  onProjectNameChange,
  onImportPng,
  onSave,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onExportJson,
  onImportJson,
  lastSavedText,
  activeDockTab,
  onToggleDockTab,
  timelineOpen,
  onToggleTimeline,
}) => {
  const pngInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="h-9 shrink-0 bg-[#14171D] border-b border-[#2A303B] px-2.5 flex items-center justify-between gap-2 z-30">
      {/* Kiri: Brand + Nama Proyek + File & Edit Ringkas (ala CorelDraw/Photoshop Menu Bar) */}
      <div className="flex items-center gap-1.5 min-w-0 shrink-0">
        <span className="font-display font-semibold text-xs tracking-wide text-[#E5A035] whitespace-nowrap shrink-0">
          Puppet Studio
        </span>
        <span className="text-[#2A303B] select-none text-xs" aria-hidden="true">
          |
        </span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          aria-label="Nama proyek"
          className="bg-transparent hover:bg-[#1F242C] focus:bg-[#1F242C] text-[11px] text-[#E6E9EF] px-1.5 py-0.5 rounded border border-transparent focus:border-[#4A90D9] focus:outline-none w-28 sm:w-32 truncate"
        />

        <div className="h-4 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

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
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Impor karakter PNG transparan"
        >
          <ImagePlus className="w-3 h-3" />
          <span>Impor</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Simpan proyek secara lokal (Ctrl/Cmd+S)"
        >
          <Save className="w-3 h-3 text-[#8D96A5]" />
          <span className="hidden md:inline">Simpan</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#1F242C] hover:bg-[#272D37] disabled:opacity-35 disabled:hover:bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="Urungkan (Ctrl/Cmd+Z)"
        >
          <Undo2 className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#1F242C] hover:bg-[#272D37] disabled:opacity-35 disabled:hover:bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
          title="Ulangi (Ctrl/Cmd+Shift+Z)"
        >
          <Redo2 className="w-3 h-3" />
        </button>

        <div className="relative shrink-0">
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
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#C8CFD9] text-[10.5px] font-medium transition-colors whitespace-nowrap cursor-pointer"
            title="Ekspor atau Impor file cadangan JSON"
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
              <div className="absolute left-0 top-8 z-50 w-52 rounded-lg bg-[#1F242C] border border-[#2A303B] shadow-xl py-1">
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

        {lastSavedText && (
          <span className="hidden xl:inline text-[10px] font-mono tabular-nums text-[#6F7887] whitespace-nowrap ml-1">
            {lastSavedText}
          </span>
        )}
      </div>

      {/* Kanan: Bar Panel Workspace Berjejer (Dok Kanan & Timeline) */}
      <nav
        aria-label="Panel Kerja"
        className="flex items-center gap-1 overflow-x-auto no-scrollbar shrink min-w-0"
      >
        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#0F1115] border border-[#2A303B]">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeDockTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleDockTab(item.id)}
                title={item.title}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#E5A035] text-[#121418] font-semibold shadow-sm'
                    : 'text-[#C8CFD9] hover:text-white hover:bg-[#1F242C]'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={timelineOpen}
          onClick={onToggleTimeline}
          title="Buka/tutup Timeline Keyframe & Audio Full"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            timelineOpen
              ? 'bg-[#4A90D9]/20 border-[#4A90D9] text-[#9BC6F5]'
              : 'bg-[#1F242C] hover:bg-[#272D37] border-[#2A303B] text-[#C8CFD9]'
          }`}
        >
          <Film className="w-3 h-3 shrink-0" />
          <span>Timeline & Audio</span>
        </button>
      </nav>
    </header>
  );
};
