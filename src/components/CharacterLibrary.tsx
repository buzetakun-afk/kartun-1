import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  FlipHorizontal2,
  Grid,
  ImagePlus,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  Type,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BackgroundPresetId,
  CharacterAsset,
  SceneBackground,
  StageActor,
  StageOptions,
  StageProp,
  StudioMode,
} from '../types/puppet';
import { getRigStatusLabel } from '../engine/skeleton';
import {
  getBuiltinMeta,
  isBuiltinCharacterId,
} from '../engine/characterCatalog';
import { BACKGROUND_PRESETS } from '../engine/wayangIK';

interface CharacterLibraryProps {
  characters: CharacterAsset[];
  activeCharacterId: string;
  actors: StageActor[];
  activeActorId: string;
  studioMode: StudioMode;
  stageOptions: StageOptions;
  zoom: number;
  background: SceneBackground;
  propsList: StageProp[];
  activePropId: string | null;
  onSelectCharacter: (id: string) => void;
  onAddActorToStage: (characterId: string) => void;
  onSelectActor: (instanceId: string) => void;
  onRemoveActor: (instanceId: string) => void;
  onImportPng: (file: File) => void;
  onImportSidePng: (characterId: string, file: File) => void;
  onRemoveSidePng: (characterId: string) => void;
  onDuplicateCharacter: (id: string) => void;
  onRenameCharacter: (id: string, name: string) => void;
  onDeleteCharacter: (id: string) => void;
  onOpenPrepareRig: () => void;
  onBackToStage: () => void;
  onToggleStageOption: (key: keyof StageOptions) => void;
  onZoomChange: (zoom: number) => void;
  onResetCamera: () => void;
  onBackgroundPresetChange: (preset: BackgroundPresetId) => void;
  onUploadBackground: (file: File) => void;
  onAddImageProp: (file: File) => void;
  onAddTextProp: (text: string) => void;
  onSelectProp: (id: string | null) => void;
  onUpdateProp: (id: string, patch: Partial<StageProp>, commit?: boolean) => void;
  onDeleteProp: (id: string) => void;
}

const BuiltinAvatar: React.FC<{ charId: string }> = ({ charId }) => {
  const meta = getBuiltinMeta(charId);
  if (!meta) {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <circle cx="20" cy="13" r="7" fill="#F5C8A4" stroke="#171A21" strokeWidth="1.5" />
        <path d="M13 12c0-5 14-6 14 0-3-2-5-1-7-2-3 1-5 1-7 2z" fill="#3F2B22" />
        <rect x="13" y="20" width="14" height="13" rx="4" fill="#E06A3B" stroke="#171A21" strokeWidth="1.5" />
      </svg>
    );
  }

  if (meta.species === 'cow') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M11 10 L7 5 L14 8 Z" fill="#E8C99B" stroke="#171A21" strokeWidth="1.2" />
        <path d="M29 10 L33 5 L26 8 Z" fill="#E8C99B" stroke="#171A21" strokeWidth="1.2" />
        <ellipse cx="7" cy="14" rx="4.5" ry="2.6" fill="#FAF7F2" stroke="#171A21" strokeWidth="1.2" />
        <ellipse cx="33" cy="14" rx="4.5" ry="2.6" fill="#FAF7F2" stroke="#171A21" strokeWidth="1.2" />
        <rect x="10" y="9" width="20" height="19" rx="8" fill="#FAF7F2" stroke="#171A21" strokeWidth="1.4" />
        <ellipse cx="15" cy="15" rx="4.5" ry="5" fill="#2D2926" />
        <rect x="12" y="20" width="16" height="7" rx="3.5" fill="#F2A3AD" stroke="#171A21" strokeWidth="1.2" />
        <circle cx="16.5" cy="23.5" r="1" fill="#6E3A42" />
        <circle cx="23.5" cy="23.5" r="1" fill="#6E3A42" />
        <rect x="12" y="29" width="16" height="8" rx="3" fill="#FAF7F2" stroke="#171A21" strokeWidth="1.2" />
        <rect x="13" y="28" width="14" height="3" rx="1.5" fill="#D94B4B" />
        <circle cx="20" cy="31.5" r="2.2" fill="#E5A035" stroke="#171A21" strokeWidth="0.9" />
      </svg>
    );
  }

  if (meta.species === 'bird') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M16 9 Q18 2 22 7 Q25 4 24 10 Z" fill="#F5B942" stroke="#171A21" strokeWidth="1.2" />
        <ellipse cx="20" cy="28" rx="11" ry="9" fill="#3C97D3" stroke="#171A21" strokeWidth="1.3" />
        <ellipse cx="20" cy="29" rx="6.5" ry="6" fill="#FBE5A2" />
        <circle cx="20" cy="16" r="9.5" fill="#4CA6E0" stroke="#171A21" strokeWidth="1.4" />
        <circle cx="16.5" cy="15" r="1.4" fill="#171A21" />
        <circle cx="23.5" cy="15" r="1.4" fill="#171A21" />
        <path d="M16.5 18 L20 22.5 L23.5 18 L20 15.8 Z" fill="#F0932B" stroke="#171A21" strokeWidth="1.1" />
      </svg>
    );
  }

  if (meta.species === 'fish') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M15 9 Q20 2 25 9 Z" fill="#FFB84D" stroke="#171A21" strokeWidth="1.2" />
        <path d="M10 21 Q3 18 6 27 Q11 26 13 23 Z" fill="#FFB84D" stroke="#171A21" strokeWidth="1.1" />
        <path d="M30 21 Q37 18 34 27 Q29 26 27 23 Z" fill="#FFB84D" stroke="#171A21" strokeWidth="1.1" />
        <ellipse cx="20" cy="22" rx="11.5" ry="12" fill="#F47C32" stroke="#171A21" strokeWidth="1.4" />
        <ellipse cx="20" cy="28" rx="6.5" ry="5" fill="#FDF1D6" />
        <circle cx="15.5" cy="18" r="2.2" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
        <circle cx="15.5" cy="18" r="1.1" fill="#171A21" />
        <circle cx="24.5" cy="18" r="2.2" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
        <circle cx="24.5" cy="18" r="1.1" fill="#171A21" />
        <ellipse cx="20" cy="23.5" rx="3" ry="1.8" fill="#7A2323" stroke="#FFD2A6" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
      {meta.style === 'sari' && (
        <>
          <ellipse cx="29" cy="13" rx="4.5" ry="5.5" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1.1" />
          <circle cx="27.5" cy="8.5" r="2.2" fill="#F06A82" />
        </>
      )}
      {meta.style === 'dewi' && (
        <rect x="10.5" y="7" width="19" height="16" rx="7" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1.1" />
      )}
      <circle cx="20" cy="14" r="7.2" fill={meta.avatarSkin} stroke="#171A21" strokeWidth="1.4" />
      {meta.style === 'darma' ? (
        <>
          <rect x="13" y="4.5" width="14" height="6.5" rx="1.8" fill="#20232B" stroke="#171A21" strokeWidth="1.1" />
          <rect x="13.5" y="9.5" width="13" height="1.3" fill={meta.avatarAccent} />
          <path d="M16 17 Q20 15.5 24 17 Q20 19.2 16 17 Z" fill="#E4E8EF" />
        </>
      ) : meta.style === 'budi' ? (
        <>
          <path d="M12.5 11 L14 5.5 L18 7.5 L20 4.5 L23 7.5 L26.5 5.5 L27.5 11 Z" fill={meta.avatarHair} />
          <rect x="12.5" y="9.2" width="15" height="2.4" rx="1" fill="#E5A035" />
        </>
      ) : (
        <path
          d="M12.5 13 C12.5 6 27.5 5.5 27.5 13 C24.5 9.5 22 11 20 9.5 C17 11 14.5 10 12.5 13 Z"
          fill={meta.avatarHair}
        />
      )}
      {meta.style === 'raka' && (
        <>
          <circle cx="17.2" cy="14.5" r="2.2" fill="none" stroke="#171A21" strokeWidth="1" />
          <circle cx="22.8" cy="14.5" r="2.2" fill="none" stroke="#171A21" strokeWidth="1" />
        </>
      )}
      <rect x="12.5" y="21.5" width="15" height="13" rx="4" fill={meta.avatarPrimary} stroke="#171A21" strokeWidth="1.4" />
      {meta.style === 'dewi' ? (
        <path d="M14.5 22 L25 34" stroke={meta.avatarAccent} strokeWidth="2.8" />
      ) : (
        <rect x="17.5" y="21.8" width="5" height="12" fill={meta.avatarAccent} opacity="0.88" />
      )}
    </svg>
  );
};

export const CharacterLibrary: React.FC<CharacterLibraryProps> = ({
  characters,
  activeCharacterId,
  actors,
  activeActorId,
  studioMode,
  stageOptions,
  zoom,
  background,
  propsList,
  activePropId,
  onSelectCharacter,
  onAddActorToStage,
  onSelectActor,
  onRemoveActor,
  onImportPng,
  onImportSidePng,
  onRemoveSidePng,
  onDuplicateCharacter,
  onRenameCharacter,
  onDeleteCharacter,
  onOpenPrepareRig,
  onBackToStage,
  onToggleStageOption,
  onZoomChange,
  onResetCamera,
  onBackgroundPresetChange,
  onUploadBackground,
  onAddImageProp,
  onAddTextProp,
  onSelectProp,
  onUpdateProp,
  onDeleteProp,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'karakter' | 'latar' | 'properti'>(
    'karakter'
  );
  const [charFilter, setCharFilter] = useState<'all' | 'human' | 'animal'>('all');
  const fileRef = useRef<HTMLInputElement>(null);
  const sideFileRef = useRef<HTMLInputElement>(null);
  const bgFileRef = useRef<HTMLInputElement>(null);
  const propFileRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [newPropText, setNewPropText] = useState('');

  const activeChar = characters.find((c) => c.id === activeCharacterId);
  const canPrepareActive = Boolean(activeChar && activeChar.sourceImageDataUrl);
  const activeProp = propsList.find((p) => p.id === activePropId);

  const visibleCharacters = characters.filter((char) => {
    if (charFilter === 'all') return true;
    const meta = getBuiltinMeta(char.id);
    if (!meta) return charFilter === 'human';
    return charFilter === 'human' ? meta.species === 'human' : meta.species !== 'human';
  });

  const commitRename = () => {
    if (editingId && editValue.trim()) {
      onRenameCharacter(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  return (
    <aside className="w-[196px] shrink-0 bg-[#181B21] border-r border-[#2A303B] flex flex-col min-h-0">
      {/* Tab navigasi kiri: Karakter / Latar / Properti */}
      <div className="p-1.5 border-b border-[#2A303B]">
        <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded bg-[#121418]">
          {(
            [
              { id: 'karakter', label: 'Karakter' },
              { id: 'latar', label: 'Latar' },
              { id: 'properti', label: 'Properti' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSidebarTab(t.id)}
              className={`px-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sidebarTab === t.id
                  ? 'bg-[#1F242C] text-[#E6E9EF]'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: KARAKTER */}
      {sidebarTab === 'karakter' && (
        <>
          <div className="px-2 pt-2 pb-1.5 border-b border-[#2A303B] space-y-1.5">
            <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded bg-[#121418]">
              <button
                type="button"
                onClick={onBackToStage}
                className={`px-1.5 py-1 text-[10px] font-medium rounded transition-colors cursor-pointer ${
                  studioMode === 'stage'
                    ? 'bg-[#1F242C] text-[#E6E9EF]'
                    : 'text-[#8D96A5] hover:text-[#E6E9EF]'
                }`}
              >
                Panggung
              </button>
              <button
                type="button"
                onClick={onOpenPrepareRig}
                disabled={!canPrepareActive}
                title="Potong bagian tubuh PNG dan atur pin sendi"
                className={`px-2 py-1.5 text-xs font-medium rounded transition-colors inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  studioMode === 'prepare'
                    ? 'bg-[#E5A035] text-[#121418] font-semibold'
                    : 'text-[#8D96A5] hover:text-[#E6E9EF]'
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>Siapkan Rig</span>
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportPng(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs font-medium text-[#E6E9EF] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#E5A035]" />
              <span>Unggah PNG Wayang</span>
            </button>

            <div className="grid grid-cols-3 gap-1 pt-0.5">
              {(
                [
                  { id: 'all', label: `Semua (${characters.length})` },
                  { id: 'human', label: 'Manusia' },
                  { id: 'animal', label: 'Hewan' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCharFilter(f.id)}
                  className={`px-1.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    charFilter === f.id
                      ? 'bg-[#4A90D9]/20 text-[#E6E9EF] border border-[#4A90D9]/60'
                      : 'text-[#8D96A5] hover:text-[#E6E9EF] border border-transparent'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daftar karakter yang sedang tampil di panggung */}
          <div className="px-2.5 pt-2 pb-1.5 border-b border-[#2A303B] space-y-1">
            <div className="flex items-center justify-between text-[11px] px-0.5">
              <span className="font-semibold text-[#C8CFD9]">
                Di Panggung ({actors.length})
              </span>
              <span className="text-[10px] text-[#8D96A5]">Klik untuk atur</span>
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
              {actors.map((actor) => {
                const isSel = actor.instanceId === activeActorId;
                return (
                  <div
                    key={actor.instanceId}
                    onClick={() => onSelectActor(actor.instanceId)}
                    className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#E5A035]/20 border border-[#E5A035]/70 text-[#E6E9EF] font-medium'
                        : 'bg-[#121418] hover:bg-[#1F242C] border border-[#2A303B] text-[#C8CFD9]'
                    }`}
                  >
                    <span className="truncate">{actor.label}</span>
                    {actors.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveActor(actor.instanceId);
                        }}
                        className="p-0.5 text-[#8D96A5] hover:text-[#D94B4B] rounded cursor-pointer shrink-0"
                        title={`Keluarkan ${actor.label} dari panggung`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1 min-h-0">
            <input
              ref={sideFileRef}
              type="file"
              accept="image/png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f && activeChar) onImportSidePng(activeChar.id, f);
                e.target.value = '';
              }}
            />
            {visibleCharacters.map((char) => {
              const isActive = char.id === activeCharacterId;
              const isBuiltin = isBuiltinCharacterId(char.id);
              const meta = getBuiltinMeta(char.id, char.rig.id);
              const isEditing = editingId === char.id;
              const isConfirmDelete = confirmDeleteId === char.id;

              return (
                <div
                  key={char.id}
                  onClick={() => {
                    if (!isEditing && !isConfirmDelete) onSelectCharacter(char.id);
                  }}
                  className={`group rounded-md px-2.5 py-2 transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-[#1F242C] border-[#4A90D9]/60'
                      : 'bg-transparent border-transparent hover:bg-[#1C2027]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 shrink-0 rounded studio-checkerboard border border-[#2A303B] flex items-center justify-center overflow-hidden">
                      {char.sourceImageDataUrl ? (
                        <img
                          src={char.sourceImageDataUrl}
                          alt={char.name}
                          className="w-full h-full object-contain p-0.5"
                        />
                      ) : (
                        <BuiltinAvatar charId={meta?.id ?? char.id} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full bg-[#121418] text-xs text-[#E6E9EF] px-1.5 py-0.5 rounded border border-[#4A90D9] focus:outline-none"
                          />
                          <button type="button" onClick={commitRename} className="p-0.5 text-[#E5A035] cursor-pointer">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setEditingId(null)} className="p-0.5 text-[#8D96A5] cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="text-xs font-medium text-[#E6E9EF] truncate">{char.name}</div>
                          <div className={`text-[11px] truncate mt-0.5 ${char.sourceType === 'flat-png' ? 'text-[#E5A035]' : 'text-[#8D96A5]'}`}>
                            {meta ? meta.roleLabel : getRigStatusLabel(char)}
                          </div>
                        </>
                      )}
                    </div>
                    {!isEditing && !isConfirmDelete && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddActorToStage(char.id);
                        }}
                        className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-1 rounded bg-[#E5A035]/15 hover:bg-[#E5A035] text-[#E5A035] hover:text-[#121418] border border-[#E5A035]/40 text-[10px] font-semibold transition-colors cursor-pointer"
                        title={`Tambah ${char.name} ke panggung`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah</span>
                      </button>
                    )}
                  </div>

                  {/* Opsional: slot gambar tampak samping khusus */}
                  {isActive && !isEditing && !isConfirmDelete && (
                    <div
                      className="mt-2 pt-1.5 border-t border-[#2A303B]/70 space-y-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#8D96A5]">Gambar Samping</span>
                        {char.sideImageDataUrl ? (
                          <button
                            type="button"
                            onClick={() => onRemoveSidePng(char.id)}
                            className="text-[#D94B4B] hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sideFileRef.current?.click()}
                            className="inline-flex items-center gap-1 text-[#4A90D9] hover:text-[#7BB6F0] cursor-pointer"
                          >
                            <Upload className="w-3 h-3" />
                            <span>Opsional</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1 pt-0.5">
                        {char.sourceImageDataUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCharacter(char.id);
                              onOpenPrepareRig();
                            }}
                            className="text-[11px] text-[#E5A035] hover:text-[#F2BD62] font-medium mr-auto cursor-pointer"
                          >
                            {char.sourceType === 'flat-png' ? 'Rig PNG' : 'Edit Rig'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#8D96A5] mr-auto">Bawaan</span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(char.id);
                            setEditValue(char.name);
                          }}
                          className="p-1 text-[#8D96A5] hover:text-[#E6E9EF] rounded cursor-pointer"
                          title="Ubah nama"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateCharacter(char.id)}
                          className="p-1 text-[#8D96A5] hover:text-[#E6E9EF] rounded cursor-pointer"
                          title="Duplikat"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {!isBuiltin && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(char.id)}
                            className="p-1 text-[#8D96A5] hover:text-[#D94B4B] rounded cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {isConfirmDelete && (
                    <div
                      className="mt-1.5 pt-1.5 border-t border-[#2A303B]/70 flex items-center justify-between text-[11px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[#D94B4B]">Hapus boneka?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCharacter(char.id);
                            setConfirmDeleteId(null);
                          }}
                          className="text-[#D94B4B] hover:underline font-medium cursor-pointer"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* TAB 2: LATAR BELAKANG */}
      {sidebarTab === 'latar' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
          <div className="text-[11px] font-medium text-[#8D96A5]">
            Pilih Latar Panggung
          </div>
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_PRESETS.map((preset) => {
              const isActive = background.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onBackgroundPresetChange(preset.id)}
                  className={`rounded-md border p-1.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#E5A035] bg-[#1F242C]'
                      : 'border-[#2A303B] hover:border-[#4A5364] bg-[#121418]'
                  }`}
                >
                  <div
                    className="h-12 w-full rounded-sm mb-1.5"
                    style={{ background: preset.preview }}
                  />
                  <div className="text-[11px] font-medium text-[#E6E9EF] truncate">
                    {preset.label}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#2A303B] pt-3 space-y-2">
            <input
              ref={bgFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadBackground(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => bgFileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs font-medium text-[#E6E9EF] cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#E5A035]" />
              <span>Unggah Gambar Latar</span>
            </button>
            {background.preset === 'custom' && background.customImageDataUrl && (
              <div className="rounded border border-[#4A90D9]/60 p-1.5 bg-[#121418]">
                <img
                  src={background.customImageDataUrl}
                  alt="Latar kustom"
                  className="w-full h-20 object-cover rounded-sm"
                />
                <div className="text-[11px] text-[#C8CFD9] mt-1">
                  Latar Kustom Aktif
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PROPERTI & GAMBAR TAMBAHAN */}
      {sidebarTab === 'properti' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
          <input
            ref={propFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAddImageProp(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => propFileRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-xs font-semibold cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Tambah Gambar Properti</span>
          </button>

          <div className="space-y-1.5 border-b border-[#2A303B] pb-3">
            <label className="text-[11px] text-[#8D96A5] block">
              Tambah Papan Teks
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Mis: Hutan, Babak 1..."
                value={newPropText}
                onChange={(e) => setNewPropText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newPropText.trim()) {
                    onAddTextProp(newPropText.trim());
                    setNewPropText('');
                  }
                }}
                className="flex-1 min-w-0 bg-[#121418] border border-[#2A303B] rounded px-2 py-1.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
              />
              <button
                type="button"
                onClick={() => {
                  if (newPropText.trim()) {
                    onAddTextProp(newPropText.trim());
                    setNewPropText('');
                  }
                }}
                className="px-2.5 py-1.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-xs text-[#E6E9EF] cursor-pointer"
                title="Tambah teks"
              >
                <Type className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {propsList.length === 0 ? (
              <div className="text-[11px] text-[#8D96A5] py-3 leading-relaxed text-center">
                Belum ada properti. Tambahkan gambar pohon, meja, pedang, atau papan teks untuk diseret di panggung.
              </div>
            ) : (
              propsList.map((prop) => {
                const isSel = prop.id === activePropId;
                return (
                  <div
                    key={prop.id}
                    onClick={() => onSelectProp(prop.id)}
                    className={`rounded-md p-2 border cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#1F242C] border-[#4A90D9]/70'
                        : 'bg-[#121418] border-[#2A303B] hover:border-[#4A5364]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#E6E9EF] truncate">
                        {prop.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteProp(prop.id);
                        }}
                        className="p-0.5 text-[#8D96A5] hover:text-[#D94B4B] cursor-pointer"
                        title="Hapus properti"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateProp(
                            prop.id,
                            { layer: prop.layer === 'back' ? 'front' : 'back' },
                            true
                          );
                        }}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#181B21] border border-[#2A303B] text-[#C8CFD9] hover:text-white cursor-pointer"
                      >
                        <Layers className="w-3 h-3" />
                        <span>{prop.layer === 'back' ? 'Di Belakang' : 'Di Depan'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateProp(prop.id, { flipX: !prop.flipX }, true);
                        }}
                        className="p-1 rounded bg-[#181B21] border border-[#2A303B] text-[#C8CFD9] hover:text-white cursor-pointer"
                        title="Balik kiri/kanan"
                      >
                        <FlipHorizontal2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeProp && (
            <div className="border-t border-[#2A303B] pt-3 space-y-2">
              <div className="text-[11px] font-medium text-[#E6E9EF] truncate">
                Atur: {activeProp.name}
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#8D96A5]">Ukuran</span>
                  <span className="font-mono tabular-nums text-[#C8CFD9]">
                    {activeProp.scale.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.05}
                  value={activeProp.scale}
                  onChange={(e) =>
                    onUpdateProp(activeProp.id, { scale: Number(e.target.value) }, false)
                  }
                  className="w-full studio-slider"
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#8D96A5]">Putar</span>
                  <span className="font-mono tabular-nums text-[#C8CFD9]">
                    {activeProp.rotation}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={activeProp.rotation}
                  onChange={(e) =>
                    onUpdateProp(activeProp.id, { rotation: Number(e.target.value) }, false)
                  }
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pengaturan tampilan panggung di bagian bawah */}
      <div className="p-3 border-t border-[#2A303B] space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleStageOption('showWayangRods')}
            className={`px-2 py-1.5 rounded text-xs border transition-colors cursor-pointer ${
              stageOptions.showWayangRods
                ? 'bg-[#1F242C] border-[#E5A035]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            Tuding Wayang
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('showGrid')}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-xs border transition-colors cursor-pointer ${
              stageOptions.showGrid
                ? 'bg-[#1F242C] border-[#4A90D9]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Kisi</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.2, zoom - 0.15))}
            className="p-1.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] cursor-pointer"
            title="Perkecil"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono tabular-nums text-[#C8CFD9]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(4.5, zoom + 0.15))}
            className="p-1.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] cursor-pointer"
            title="Perbesar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="p-1.5 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
            title="Reset kamera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
