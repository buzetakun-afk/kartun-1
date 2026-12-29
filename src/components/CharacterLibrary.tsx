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
  Search,
  Trash2,
  Type,
  Upload,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BackgroundPresetId,
  BuiltinPropId,
  CharacterAsset,
  SceneBackground,
  StageActor,
  StageOptions,
  StageProp,
  StudioMode,
  TtsVoiceId,
  WeatherId,
} from '../types/puppet';
import { getRigStatusLabel } from '../engine/skeleton';
import {
  getBuiltinMeta,
  isBuiltinCharacterId,
} from '../engine/characterCatalog';
import {
  BACKGROUND_CATEGORIES,
  BACKGROUND_PRESETS,
  type BackgroundCategory,
} from '../engine/backgrounds';
import {
  BUILTIN_PROPS,
  PROP_CATEGORIES,
  getBuiltinPropMeta,
  type PropCategory,
} from '../engine/propsCatalog';
import { VOICE_EFFECTS, type VoiceEffectId } from '../engine/voiceAudio';
import { WEATHER_LIST } from '../engine/weatherLayer';
import { getDefaultTtsVoice, getAvailableTtsVoices } from './VoiceRow';

type BooleanStageOptionKey =
  | 'showBones'
  | 'showGrid'
  | 'showCheckerboard'
  | 'showSelectionBox'
  | 'showWayangRods'
  | 'ambientAnimation'
  | 'cartoonFx'
  | 'sfxEnabled'
  | 'autoTitleCard';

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
  onToggleStageOption: (key: BooleanStageOptionKey) => void;
  onWeatherChange?: (weather: WeatherId) => void;
  onZoomChange: (zoom: number) => void;
  onResetCamera: () => void;
  onBackgroundPresetChange: (preset: BackgroundPresetId) => void;
  onUploadBackground: (file: File) => void;
  onAddImageProp: (file: File) => void;
  onAddTextProp: (text: string) => void;
  onAddBuiltinProp?: (builtinId: BuiltinPropId) => void;
  activeActorLabel?: string;
  onSelectProp: (id: string | null) => void;
  onUpdateProp: (id: string, patch: Partial<StageProp>, commit?: boolean) => void;
  onDeleteProp: (id: string) => void;
  ttsVoices?: Record<string, TtsVoiceId>;
  voiceEffects?: Record<string, VoiceEffectId>;
  onTtsVoiceChange?: (characterId: string, voice: TtsVoiceId) => void;
  onVoiceEffectChange?: (characterId: string, effect: VoiceEffectId) => void;
  onPreviewCharacterVoice?: (characterId: string, characterName: string) => void;
  controlledTab?: 'karakter' | 'latar' | 'properti';
  hideTopTabs?: boolean;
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

  if (meta.species === 'cat') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M11 16 L12 6 L19 12 Z" fill="#F29938" stroke="#171A21" strokeWidth="1.2" />
        <path d="M29 16 L28 6 L21 12 Z" fill="#F29938" stroke="#171A21" strokeWidth="1.2" />
        <path d="M13.5 14 L14 9 L17.5 12 Z" fill="#F2A3AD" />
        <path d="M26.5 14 L26 9 L22.5 12 Z" fill="#F2A3AD" />
        <rect x="10" y="10" width="20" height="17" rx="8" fill="#F29938" stroke="#171A21" strokeWidth="1.4" />
        <ellipse cx="20" cy="22" rx="6.5" ry="4" fill="#FFF3DE" />
        <circle cx="15.5" cy="17.5" r="1.4" fill="#171A21" />
        <circle cx="24.5" cy="17.5" r="1.4" fill="#171A21" />
        <path d="M18.5 20.5 L21.5 20.5 L20 22.2 Z" fill="#F2A3AD" />
        <rect x="12" y="28" width="16" height="8" rx="3.5" fill="#F29938" stroke="#171A21" strokeWidth="1.2" />
        <rect x="13" y="27.5" width="14" height="2.6" rx="1.2" fill="#D94B4B" />
        <circle cx="20" cy="30.5" r="2" fill="#E5A035" stroke="#171A21" strokeWidth="0.8" />
      </svg>
    );
  }

  if (meta.style === 'pocong') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M16 9 L12 2 L20 6 L28 2 L24 9 Z" fill="#F4F6F9" stroke="#171A21" strokeWidth="1.2" />
        <rect x="14.5" y="7.5" width="11" height="3" rx="1.4" fill="#B8C4D6" stroke="#171A21" strokeWidth="0.9" />
        <rect x="11" y="9" width="18" height="27" rx="9" fill="#F4F6F9" stroke="#171A21" strokeWidth="1.4" />
        <ellipse cx="20" cy="18" rx="6.8" ry="6.2" fill="#DBE6DC" stroke="#B8C4D6" strokeWidth="1.2" />
        <circle cx="17.3" cy="17" r="1.4" fill="#171A21" />
        <circle cx="22.7" cy="17" r="1.4" fill="#171A21" />
        <path d="M17.5 21 Q20 19.8 22.5 21" stroke="#171A21" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <rect x="12" y="25.5" width="16" height="2.6" rx="1.2" fill="#B8C4D6" stroke="#171A21" strokeWidth="0.8" />
        <rect x="13" y="31.5" width="14" height="2.4" rx="1.2" fill="#B8C4D6" stroke="#171A21" strokeWidth="0.8" />
      </svg>
    );
  }

  if (meta.style === 'kuntilanak') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <path d="M9 14 Q7 30 11 36 L29 36 Q33 30 31 14 Q29 4 20 4 Q11 4 9 14 Z" fill="#181B24" stroke="#171A21" strokeWidth="1.2" />
        <path d="M12 22 L10 37 L30 37 L28 22 Z" fill="#F6F9FC" stroke="#171A21" strokeWidth="1.3" />
        <circle cx="20" cy="15" r="7" fill="#E7EDF5" stroke="#171A21" strokeWidth="1.3" />
        <path d="M12.5 14 Q14 7 20 7 Q26 7 27.5 14 Q24 9.5 20 10.5 Q16 9.5 12.5 14 Z" fill="#181B24" />
        <circle cx="26.5" cy="9.5" r="2.6" fill="#D94B5A" stroke="#171A21" strokeWidth="0.9" />
        <circle cx="17.5" cy="14.8" r="1.2" fill="#171A21" />
        <circle cx="22.5" cy="14.8" r="1.2" fill="#171A21" />
        <path d="M17.8 18.4 Q20 19.8 22.2 18.4" stroke="#171A21" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (meta.style === 'tuyul') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <ellipse cx="10" cy="16" rx="2.8" ry="3.2" fill="#95B88E" stroke="#171A21" strokeWidth="1" />
        <ellipse cx="30" cy="16" rx="2.8" ry="3.2" fill="#95B88E" stroke="#171A21" strokeWidth="1" />
        <circle cx="20" cy="14.5" r="8.2" fill="#B9D8B2" stroke="#171A21" strokeWidth="1.4" />
        <ellipse cx="16.5" cy="10" rx="3.2" ry="1.5" fill="#FFFFFF" opacity="0.7" />
        <circle cx="17" cy="15" r="1.3" fill="#171A21" />
        <circle cx="23" cy="15" r="1.3" fill="#171A21" />
        <path d="M17 18.8 Q20 20.8 23 18.8" stroke="#171A21" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <rect x="13" y="22.5" width="14" height="10" rx="4" fill="#B9D8B2" stroke="#171A21" strokeWidth="1.3" />
        <circle cx="20" cy="25.5" r="2.3" fill="#F2C14E" stroke="#171A21" strokeWidth="0.9" />
        <rect x="12.5" y="29.5" width="15" height="6" rx="2.5" fill="#D64545" stroke="#171A21" strokeWidth="1.2" />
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
      {meta.style === 'nenek' && (
        <circle cx="28.5" cy="10" r="4" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1.1" />
      )}
      {meta.style === 'mbak_jamu' && (
        <>
          <circle cx="28.5" cy="10" r="4" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1.1" />
          <circle cx="29.5" cy="7.5" r="1.4" fill="#FFFFFF" />
        </>
      )}
      {meta.style === 'emak_daster' && (
        <>
          <circle cx="20" cy="6.2" r="4.5" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1.1" />
          <rect x="16.5" y="7.5" width="7" height="2.4" rx="1.2" fill="#F06A82" />
        </>
      )}
      {(meta.style === 'dewi' || meta.style === 'guru' || meta.style === 'biduan') && (
        <rect
          x="10.5"
          y="7"
          width="19"
          height={meta.style === 'guru' ? 12 : meta.style === 'biduan' ? 20 : 16}
          rx="7"
          fill={meta.avatarHair}
          stroke="#171A21"
          strokeWidth="1.1"
        />
      )}
      {meta.style === 'ibu_kerudung' && (
        <path
          d="M10.5 14 Q10.5 4.5 20 4.5 Q29.5 4.5 29.5 14 L31.5 26 Q20 30 8.5 26 Z"
          fill={meta.avatarHair}
          stroke="#171A21"
          strokeWidth="1.2"
        />
      )}
      {meta.style === 'ibu_komplek' && (
        <>
          <circle cx="11.5" cy="12" r="3" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1" />
          <circle cx="28.5" cy="12" r="3" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1" />
        </>
      )}
      <circle cx="20" cy="14" r={meta.posture === 'gemuk' ? 7.7 : meta.posture === 'kurus' || meta.posture === 'jangkung' ? 6.6 : 7.2} fill={meta.avatarSkin} stroke="#171A21" strokeWidth="1.4" />
      {meta.style === 'darma' || meta.style === 'bapak_sarung' || meta.style === 'kakek_kopi' || meta.style === 'pak_rt' ? (
        <>
          <rect x="13" y="4.5" width="14" height="6.5" rx="1.8" fill={meta.style === 'kakek_kopi' ? '#523B2C' : '#20232B'} stroke="#171A21" strokeWidth="1.1" />
          <rect x="13.5" y="9.5" width="13" height="1.3" fill={meta.avatarAccent} />
          <path d="M16 17 Q20 15.5 24 17 Q20 19.2 16 17 Z" fill={meta.style === 'bapak_sarung' || meta.style === 'pak_rt' ? '#241D19' : '#E4E8EF'} />
        </>
      ) : meta.style === 'kiyai' ? (
        <>
          <rect x="13" y="4.5" width="14" height="6.5" rx="2" fill="#F7F9FC" stroke="#171A21" strokeWidth="1.1" />
          <rect x="12.5" y="8.8" width="15" height="2.4" rx="1" fill={meta.avatarAccent} />
          <path d="M16 17 Q20 15.5 24 17 Q20 21 16 17 Z" fill="#EEF2F7" />
        </>
      ) : meta.style === 'tukang_parkir' || meta.style === 'tukang_bakso' ? (
        <>
          <rect x="12" y="5" width="16" height="6" rx="2.5" fill={meta.style === 'tukang_parkir' ? '#1E293B' : '#3A7CA5'} stroke="#171A21" strokeWidth="1.1" />
          <rect x="10.5" y="9.5" width="19" height="2" rx="1" fill={meta.style === 'tukang_parkir' ? meta.avatarAccent : '#265778'} />
        </>
      ) : meta.style === 'debt_collector' ? (
        <rect x="12.5" y="6" width="15" height="5" rx="2" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1" />
      ) : meta.style === 'ibu_kerudung' ? (
        <path d="M13 10 Q20 5.5 27 10" stroke="#8661A3" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : meta.style === 'ibu_komplek' ? (
        <>
          <path d="M12.5 12 C12.5 6 27.5 6 27.5 12 C24.5 9.5 22 10.5 20 9.5 C17 10.5 14.5 9.5 12.5 12 Z" fill={meta.avatarHair} />
          <rect x="13" y="4.2" width="4" height="3.2" rx="1.4" fill="#FF7AA2" stroke="#171A21" strokeWidth="0.8" />
          <rect x="18" y="3.5" width="4" height="3.2" rx="1.4" fill="#4BE3D6" stroke="#171A21" strokeWidth="0.8" />
          <rect x="23" y="4.2" width="4" height="3.2" rx="1.4" fill="#FDE27D" stroke="#171A21" strokeWidth="0.8" />
        </>
      ) : meta.style === 'biduan' ? (
        <>
          <path d="M12 13 C12 5.5 28 5.5 28 13 C25 9.2 22 10.2 19 9.2 C16 10.2 14 9.5 12 13 Z" fill={meta.avatarHair} />
          <circle cx="26" cy="9.2" r="1.9" fill="#FFD15C" stroke="#171A21" strokeWidth="0.7" />
        </>
      ) : meta.style === 'bang_kekar' ? (
        <>
          <rect x="13" y="6" width="14" height="4.8" rx="2.4" fill={meta.avatarHair} stroke="#171A21" strokeWidth="1" />
          <rect x="12.5" y="9.2" width="15" height="2.4" rx="1" fill="#D93B3B" stroke="#171A21" strokeWidth="0.8" />
        </>
      ) : meta.style === 'anak_gaul' ? (
        <>
          <path d="M12.5 11.5 Q16 3 27 6.5 L27.5 11.5 Q22 8.5 12.5 11.5 Z" fill={meta.avatarHair} />
          <path d="M18 6.8 Q22 6 25.5 8.5" stroke={meta.avatarAccent} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </>
      ) : meta.style === 'pengamen' ? (
        <>
          <path d="M12 11 Q12 4 20 4 Q28 4 28 11 Z" fill="#9B2C2C" stroke="#171A21" strokeWidth="1.1" />
          <rect x="11.5" y="9.5" width="17" height="2.4" rx="1" fill="#742020" />
        </>
      ) : meta.style === 'juragan' ? (
        <>
          <rect x="13" y="4.5" width="14" height="6.2" rx="1.8" fill="#1F1916" stroke="#171A21" strokeWidth="1.1" />
          <rect x="13.5" y="9.5" width="13" height="1.3" fill={meta.avatarAccent} />
          <path d="M16 17 Q20 15.5 24 17 Q20 19.2 16 17 Z" fill="#241D19" />
        </>
      ) : meta.style === 'polisi' || meta.style === 'satpam' || meta.style === 'hansip' ? (
        <>
          <rect
            x="11.5"
            y="4.5"
            width="17"
            height="6"
            rx="2"
            fill={meta.style === 'polisi' ? '#3D3024' : meta.style === 'hansip' ? '#37522F' : '#1A2C4F'}
            stroke="#171A21"
            strokeWidth="1.1"
          />
          <rect x="10.5" y="9.5" width="19" height="2" rx="1" fill="#16191F" />
          <circle cx="20" cy="7.5" r="1.6" fill={meta.avatarAccent} />
          {meta.style === 'hansip' && <path d="M16 17 Q20 15.5 24 17 Q20 19.2 16 17 Z" fill="#241D19" />}
        </>
      ) : meta.style === 'tentara' ? (
        <path d="M11.5 10 Q14 3.5 27 5 Q30 8 28 11 Z" fill="#264222" stroke="#171A21" strokeWidth="1.1" />
      ) : meta.style === 'petani' ? (
        <path d="M7 11 L20 2.5 L33 11 Z" fill="#E3C37F" stroke="#171A21" strokeWidth="1.2" />
      ) : meta.style === 'koki' ? (
        <>
          <circle cx="15.5" cy="5.5" r="3.4" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
          <circle cx="20" cy="4.5" r="3.8" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
          <circle cx="24.5" cy="5.5" r="3.4" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
          <rect x="13" y="6.5" width="14" height="4.8" rx="1.2" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
        </>
      ) : meta.style === 'perawat' ? (
        <>
          <path d="M13 11 C13 6.5 27 6.5 27 11 Z" fill={meta.avatarHair} />
          <path d="M14 9 L15.5 4.2 L24.5 4.2 L26 9 Z" fill="#FFFFFF" stroke="#171A21" strokeWidth="1" />
          <rect x="19.3" y="5.1" width="1.4" height="3.2" fill="#D94B4B" />
          <rect x="18.4" y="6" width="3.2" height="1.4" fill="#D94B4B" />
        </>
      ) : meta.style === 'pemadam' || meta.style === 'proyek' || meta.style === 'ojol' ? (
        <>
          <path d="M11.5 11.5 Q12 4 20 4 Q28 4 28.5 11.5 Z" fill={meta.style === 'pemadam' ? '#C93B32' : meta.style === 'proyek' ? '#F5C93B' : '#25A55F'} stroke="#171A21" strokeWidth="1.2" />
          <rect x="10.5" y="10" width="19" height="2" rx="1" fill={meta.style === 'ojol' ? '#CBEEFF' : meta.avatarAccent} />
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
      {(meta.style === 'raka' || meta.style === 'guru' || meta.style === 'nenek' || meta.style === 'juragan' || meta.style === 'kakek_kopi' || meta.style === 'kiyai') && (
        <>
          <circle cx="17.2" cy="14.5" r="2.2" fill="none" stroke="#171A21" strokeWidth="1" />
          <circle cx="22.8" cy="14.5" r="2.2" fill="none" stroke="#171A21" strokeWidth="1" />
        </>
      )}
      {(meta.style === 'anak_gaul' || meta.style === 'debt_collector') && (
        <>
          <rect x="14.6" y="12.8" width="4.8" height="3.2" rx="1" fill="#12151C" stroke={meta.style === 'debt_collector' ? '#5F6878' : meta.avatarAccent} strokeWidth="0.7" />
          <rect x="20.6" y="12.8" width="4.8" height="3.2" rx="1" fill="#12151C" stroke={meta.style === 'debt_collector' ? '#5F6878' : meta.avatarAccent} strokeWidth="0.7" />
        </>
      )}
      <rect
        x={meta.posture === 'gemuk' || meta.posture === 'kekar' ? 10.5 : meta.posture === 'kurus' || meta.posture === 'jangkung' ? 13.8 : 12.5}
        y="21.5"
        width={meta.posture === 'gemuk' || meta.posture === 'kekar' ? 19 : meta.posture === 'kurus' || meta.posture === 'jangkung' ? 12.4 : 15}
        height={meta.posture === 'jangkung' ? 14.5 : 13}
        rx="4"
        fill={meta.avatarPrimary}
        stroke="#171A21"
        strokeWidth="1.4"
      />
      {meta.style === 'dewi' || meta.style === 'mbak_jamu' ? (
        <path d="M14.5 22 L25 34" stroke={meta.avatarAccent} strokeWidth="2.8" />
      ) : meta.style === 'ibu_kerudung' ? (
        <circle cx="20" cy="24.5" r="1.8" fill={meta.avatarAccent} stroke="#171A21" strokeWidth="0.7" />
      ) : meta.style === 'biduan' ? (
        <rect x="12" y="21.5" width="16" height="2.4" fill={meta.avatarAccent} />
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
  onWeatherChange,
  onZoomChange,
  onResetCamera,
  onBackgroundPresetChange,
  onUploadBackground,
  onAddImageProp,
  onAddTextProp,
  onAddBuiltinProp,
  activeActorLabel,
  onSelectProp,
  onUpdateProp,
  onDeleteProp,
  ttsVoices,
  voiceEffects,
  onTtsVoiceChange,
  onVoiceEffectChange,
  onPreviewCharacterVoice,
  controlledTab,
  hideTopTabs = false,
}) => {
  const [internalTab, setInternalTab] = useState<'karakter' | 'latar' | 'properti'>(
    'karakter'
  );
  const sidebarTab = controlledTab ?? internalTab;
  const [charFilter, setCharFilter] = useState<'all' | 'profesi' | 'warga' | 'hewan' | 'hantu'>('all');
  const [charQuery, setCharQuery] = useState('');
  const [bgCategory, setBgCategory] = useState<BackgroundCategory>('all');
  const [bgQuery, setBgQuery] = useState('');
  const [propCategory, setPropCategory] = useState<PropCategory>('all');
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

  const normalizedCharQuery = charQuery.trim().toLowerCase();
  const visibleCharacters = characters.filter((char) => {
    const meta = getBuiltinMeta(char.id, char.rig.id);
    if (charFilter !== 'all') {
      const cat =
        meta?.category ??
        (meta && meta.species !== 'human' ? 'hewan' : 'warga');
      if (cat !== charFilter) return false;
    }
    if (normalizedCharQuery) {
      const hay = `${char.name} ${meta?.roleLabel ?? ''}`.toLowerCase();
      if (!hay.includes(normalizedCharQuery)) return false;
    }
    return true;
  });

  const normalizedBgQuery = bgQuery.trim().toLowerCase();
  const visibleBackgrounds = BACKGROUND_PRESETS.filter((preset) => {
    if (bgCategory !== 'all' && preset.category !== bgCategory) return false;
    if (normalizedBgQuery && !preset.label.toLowerCase().includes(normalizedBgQuery)) {
      return false;
    }
    return true;
  });

  const commitRename = () => {
    if (editingId && editValue.trim()) {
      onRenameCharacter(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  return (
    <aside
      className={
        hideTopTabs
          ? 'w-full flex-1 bg-[#181B21] flex flex-col min-h-0'
          : 'w-[196px] shrink-0 bg-[#181B21] border-r border-[#2A303B] flex flex-col min-h-0'
      }
    >
      {/* Tab navigasi: Karakter / Latar / Properti (disembunyikan jika sudah di bar atas) */}
      {!hideTopTabs && (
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
                onClick={() => setInternalTab(t.id)}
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
      )}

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

            <div className="relative pt-0.5">
              <Search className="w-3 h-3 text-[#8D96A5] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={charQuery}
                onChange={(e) => setCharQuery(e.target.value)}
                placeholder="Cari karakter (Polisi, Pocong...)"
                className="w-full bg-[#121418] border border-[#2A303B] rounded pl-6 pr-2 py-1 text-[10.5px] text-[#E6E9EF] placeholder:text-[#5F6878] focus:outline-none focus:border-[#4A90D9]"
              />
            </div>

            <div className="grid grid-cols-5 gap-0.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'profesi', label: 'Profesi' },
                  { id: 'warga', label: 'Warga' },
                  { id: 'hewan', label: 'Hewan' },
                  { id: 'hantu', label: 'Hantu' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCharFilter(f.id)}
                  className={`px-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
                      <div className="space-y-1 pb-1.5 border-b border-[#2A303B]/60">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-[#8D96A5] font-medium">Suara Tetap</span>
                          {onPreviewCharacterVoice && (
                            <button
                              type="button"
                              onClick={() => onPreviewCharacterVoice(char.id, char.name)}
                              className="inline-flex items-center gap-0.5 text-[#4A90D9] hover:text-[#7BB6F0] cursor-pointer"
                              title={`Tes suara ${char.name}`}
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>Tes</span>
                            </button>
                          )}
                        </div>
                        <select
                          value={ttsVoices?.[char.id] ?? getDefaultTtsVoice(char.id, char.name)}
                          onChange={(e) =>
                            onTtsVoiceChange?.(char.id, e.target.value as TtsVoiceId)
                          }
                          className="w-full bg-[#121418] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-1 px-1.5"
                          title="Suara AI konsisten untuk semua dialog karakter ini"
                        >
                          {getAvailableTtsVoices(char.id, char.name).map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={voiceEffects?.[char.id] ?? 'normal'}
                          onChange={(e) =>
                            onVoiceEffectChange?.(char.id, e.target.value as VoiceEffectId)
                          }
                          className="w-full bg-[#121418] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-1 px-1.5"
                          title="Efek suara konsisten untuk semua dialog karakter ini"
                        >
                          {VOICE_EFFECTS.map((ef) => (
                            <option key={ef.id} value={ef.id}>
                              Efek: {ef.label}
                            </option>
                          ))}
                        </select>
                      </div>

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
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#8D96A5]">Latar Panggung</span>
            <span className="text-[10px] text-[#6A7383] tabular-nums">
              {visibleBackgrounds.length}/{BACKGROUND_PRESETS.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-3 h-3 text-[#6A7383] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={bgQuery}
              onChange={(e) => setBgQuery(e.target.value)}
              placeholder="Cari latar..."
              className="w-full bg-[#121418] border border-[#2A303B] rounded pl-6 pr-2 py-1 text-[11px] text-[#E6E9EF] placeholder:text-[#5F6878] focus:outline-none focus:border-[#E5A035]"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {BACKGROUND_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setBgCategory(cat.id)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer border transition-colors ${
                  bgCategory === cat.id
                    ? 'bg-[#E5A035]/20 border-[#E5A035]/60 text-[#E6E9EF]'
                    : 'bg-[#121418] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {visibleBackgrounds.length === 0 ? (
            <div className="text-[11px] text-[#8D96A5] py-4 text-center">
              Latar tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {visibleBackgrounds.map((preset) => {
                const isActive = background.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onBackgroundPresetChange(preset.id)}
                    className={`rounded-md border p-1 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#E5A035] bg-[#1F242C]'
                        : 'border-[#2A303B] hover:border-[#4A5364] bg-[#121418]'
                    }`}
                    title={preset.label}
                  >
                    <div
                      className="h-10 w-full rounded-sm mb-1"
                      style={{ background: preset.preview }}
                    />
                    <div className="text-[10px] font-medium text-[#E6E9EF] truncate leading-tight">
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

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
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#8D96A5]">Properti Kartun</span>
              <span className="text-[10px] text-[#6A7383] tabular-nums">
                {BUILTIN_PROPS.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {PROP_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPropCategory(cat.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer border transition-colors ${
                    propCategory === cat.id
                      ? 'bg-[#E5A035]/20 border-[#E5A035]/60 text-[#E6E9EF]'
                      : 'bg-[#121418] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {BUILTIN_PROPS.filter(
                (p) => propCategory === 'all' || p.category === propCategory
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onAddBuiltinProp?.(p.id)}
                  className="flex items-center gap-1.5 px-1.5 py-1.5 rounded bg-[#121418] hover:bg-[#1F242C] border border-[#2A303B] hover:border-[#E5A035]/70 text-left cursor-pointer transition-colors"
                  title={`Tambahkan ${p.label}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ background: p.preview }}
                  />
                  <span className="text-[10px] text-[#E6E9EF] truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#2A303B] pt-2.5 space-y-2">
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
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-[11px] font-semibold cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Unggah Gambar</span>
          </button>

          <div className="space-y-1.5 border-b border-[#2A303B] pb-2.5">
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
              {activeProp.kind === 'builtin' && (() => {
                const meta = getBuiltinPropMeta(activeProp.builtinId);
                if (!meta || meta.defaultMode === 'place') return null;
                const isAttached = activeProp.attachedToActorId === activeActorId;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (isAttached) {
                        onUpdateProp(
                          activeProp.id,
                          { attachedToActorId: undefined, attachMode: undefined },
                          true
                        );
                      } else {
                        onUpdateProp(
                          activeProp.id,
                          {
                            attachedToActorId: activeActorId,
                            attachMode: meta.defaultMode as 'ride' | 'sit' | 'hold',
                          },
                          true
                        );
                      }
                    }}
                    className={`w-full py-1 px-2 rounded text-[10px] font-medium border cursor-pointer ${
                      isAttached
                        ? 'bg-[#D94B4B]/15 border-[#D94B4B]/60 text-[#F5C6C6]'
                        : 'bg-[#4A90D9]/15 border-[#4A90D9]/60 text-[#E6E9EF]'
                    }`}
                  >
                    {isAttached
                      ? `Lepas dari ${activeActorLabel ?? 'karakter'}`
                      : `Pasang ke ${activeActorLabel ?? 'karakter'}`}
                  </button>
                );
              })()}
              {(activeProp.kind === 'text' ||
                (activeProp.kind === 'builtin' &&
                  getBuiltinPropMeta(activeProp.builtinId)?.supportsText)) && (
                <div className="space-y-0.5">
                  <label className="text-[10px] text-[#8D96A5]">Teks Banner</label>
                  <input
                    type="text"
                    value={activeProp.text ?? ''}
                    onChange={(e) =>
                      onUpdateProp(activeProp.id, { text: e.target.value }, false)
                    }
                    className="w-full bg-[#121418] border border-[#2A303B] rounded px-2 py-1 text-[11px] text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  />
                </div>
              )}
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
        </div>
      )}

      {/* Pengaturan tampilan panggung di bagian bawah */}
      <div className="p-3 border-t border-[#2A303B] space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleStageOption('cartoonFx')}
            title="Nyalakan / matikan efek komedi kartun otomatis (!, ?, Zzz, debu, bintang, teks komik, iris wipe) & guncangan kamera"
            className={`px-2 py-1.5 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.cartoonFx !== false
                ? 'bg-[#1F242C] border-[#E5A035]/65 text-[#F2BD62]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            Efek Kartun
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('sfxEnabled')}
            title="Nyalakan / matikan efek suara kartun otomatis (pop, boing, whoosh, bonk, petir)"
            className={`px-2 py-1.5 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.sfxEnabled !== false
                ? 'bg-[#1F242C] border-[#6CC4A1]/65 text-[#9FE4C8]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            SFX Kartun
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('ambientAnimation')}
            title="Nyalakan / matikan animasi bawaan latar (burung, kelelawar, cicak, uap, daun)"
            className={`px-2 py-1.5 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.ambientAnimation !== false
                ? 'bg-[#1F242C] border-[#4A90D9]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            Hidupkan Latar
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('autoTitleCard')}
            title="Tampilkan kartu judul pembuka & penutup TAMAT saat putar/ekspor cerita"
            className={`px-2 py-1.5 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.autoTitleCard !== false
                ? 'bg-[#1F242C] border-[#E5A035]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            Kartu Judul
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('showBones')}
            title="Tampilkan / sembunyikan bulatan titik gerak manual"
            className={`px-2 py-1.5 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.showBones
                ? 'bg-[#1F242C] border-[#E5A035]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            Titik Gerak
          </button>
          <button
            type="button"
            onClick={() => onToggleStageOption('showWayangRods')}
            className={`px-2 py-1.5 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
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
            className={`col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
              stageOptions.showGrid
                ? 'bg-[#1F242C] border-[#4A90D9]/60 text-[#E6E9EF]'
                : 'bg-transparent border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Kisi</span>
          </button>
        </div>

        {onWeatherChange && (
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="stage-weather-select"
              className="text-[10.5px] text-[#8D96A5] shrink-0"
            >
              Cuaca
            </label>
            <select
              id="stage-weather-select"
              value={stageOptions.weather ?? 'cerah'}
              onChange={(e) => onWeatherChange(e.target.value as WeatherId)}
              title="Pilih efek cuaca atau lampu sorot panggung"
              className="flex-1 min-w-0 px-2 py-1 rounded bg-[#1F242C] border border-[#2A303B] text-[11px] text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]/70 cursor-pointer"
            >
              {WEATHER_LIST.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
        )}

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
