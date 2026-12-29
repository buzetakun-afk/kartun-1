import React, { useContext, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Edit3,
  FileText,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PromptMasterModal } from './PromptMasterModal';
import {
  BackgroundPresetId,
  BuiltinPropId,
  CharacterAsset,
  ExpressionId,
  MoodMusicId,
  MovementId,
  StoryActionType,
  StoryStep,
  TtsVoiceId,
} from '../types/puppet';
import { BACKGROUND_PRESETS } from '../engine/backgrounds';
import { MOOD_MUSIC_LIST } from '../engine/moodMusic';
import { BUILTIN_PROPS, getBuiltinPropMeta } from '../engine/propsCatalog';
import { VoiceContext, VoiceRow, getDefaultTtsVoice, getAvailableTtsVoices } from './VoiceRow';
import {
  DEFAULT_VOICE_TUNING,
  VOICE_EFFECTS,
  VOICE_TUNING_PRESETS,
  getCombinedPlaybackRate,
  isDefaultVoiceTuning,
  loadClip,
  normalizeVoiceTuning,
  type VoiceEffectId,
} from '../engine/voiceAudio';
import { EXPRESSION_META, MOVEMENT_META } from '../engine/animations';
import { generateExportSpeech } from '../engine/voiceEngine';
import {
  DEFAULT_SAMPLE_STORY,
  estimateStepDuration,
  formatStoryStepActorsLabel,
  formatStoryStepSummary,
  getShortCharacterName,
  makeStoryStepId,
  parseStoryScript,
  STORY_ACTION_OPTIONS,
  STORY_SPEED_PRESETS,
} from '../engine/storyScript';
import {
  getEasingForAction,
  getTransitionDurationForStep,
} from '../engine/timeline';

interface StoryPanelProps {
  characters: CharacterAsset[];
  activeCharacterId: string;
  activeStageCharacterIds?: string[];
  rawText: string;
  steps: StoryStep[];
  currentStepIndex: number;
  isStoryPlaying: boolean;
  storySpeed: number;
  onStorySpeedChange: (speed: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  bgmEnabled: boolean;
  bgmVolume: number;
  onToggleBgm: () => void;
  onBgmVolumeChange: (volume: number) => void;
  onPreviewBgm: (mood: MoodMusicId) => void;
  onRawTextChange: (text: string) => void;
  onStepsChange: (steps: StoryStep[]) => void;
  onPlayToggle: () => void;
  onNextStep: () => void;
  onStopReset: () => void;
  onNewVideo: () => void;
  onJumpToStep: (index: number) => void;
  onSyncTimeline?: (steps: StoryStep[]) => void;
  batchTts?: {
    busy: boolean;
    done: number;
    total: number;
    failed: number;
    skipped: number;
    current: string;
    message: string;
    onRun: (mode: 'missing' | 'regenerate-tts') => void;
    onCancel: () => void;
  };
}

export const StoryPanel: React.FC<StoryPanelProps> = ({
  characters,
  activeCharacterId,
  activeStageCharacterIds,
  rawText,
  steps,
  currentStepIndex,
  isStoryPlaying,
  storySpeed,
  onStorySpeedChange,
  voiceEnabled,
  onToggleVoice,
  bgmEnabled,
  bgmVolume,
  onToggleBgm,
  onBgmVolumeChange,
  onPreviewBgm,
  onRawTextChange,
  onStepsChange,
  onPlayToggle,
  onNextStep,
  onStopReset,
  onNewVideo,
  onJumpToStep,
  onSyncTimeline,
  batchTts,
}) => {
  const voice = useContext(VoiceContext);
  const [formOpen, setFormOpen] = useState(false);
  const [promptMasterOpen, setPromptMasterOpen] = useState(false);
  const [openTuningCharId, setOpenTuningCharId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [localBatchBusy, setLocalBatchBusy] = useState(false);
  const [localBatchProgress, setLocalBatchProgress] = useState({ done: 0, total: 0, failed: 0, skipped: 0, current: '' });
  const [localBatchMessage, setLocalBatchMessage] = useState('');
  const batchTtsCancelRef = useRef(false);
  const batchTtsBusy = batchTts ? batchTts.busy : localBatchBusy;
  const batchTtsProgress = batchTts
    ? {
        done: batchTts.done,
        total: batchTts.total,
        failed: batchTts.failed,
        skipped: batchTts.skipped,
        current: batchTts.current,
      }
    : localBatchProgress;
  const batchTtsMessage = batchTts ? batchTts.message : localBatchMessage;
  const [actorId, setActorId] = useState<string>(
    activeCharacterId || characters[0]?.id || ''
  );
  const [action, setAction] = useState<StoryActionType>('talk');
  const [targetId, setTargetId] = useState<string>(
    characters.find((c) => c.id !== activeCharacterId)?.id ??
      characters[0]?.id ??
      ''
  );
  const [movement, setMovement] = useState<MovementId>('idle');
  const [expression, setExpression] = useState<ExpressionId>('happy');
  const [backgroundPreset, setBackgroundPreset] = useState<BackgroundPresetId | ''>('');
  const [musicMood, setMusicMood] = useState<MoodMusicId>('degdegan');
  const [propId, setPropId] = useState<BuiltinPropId>('sepeda_motor');
  const [propText, setPropText] = useState('');
  const [enterFrom, setEnterFrom] = useState<'left' | 'right' | ''>('');
  const [dialogue, setDialogue] = useState('');
  const [subtitleText, setSubtitleText] = useState('');
  const [autoDuration, setAutoDuration] = useState(true);
  const [manualDuration, setManualDuration] = useState(2.2);

  const handleParseText = () => {
    const parsed = parseStoryScript(rawText, characters, activeCharacterId);
    const unused = [...steps];
    const merged = parsed.map((p) => {
      const i = unused.findIndex((s) =>
        p.action === 'talk'
          ? s.action === 'talk' &&
            s.actorCharacterId === p.actorCharacterId &&
            s.dialogue === p.dialogue
          : s.action === 'background'
          ? s.action === 'background' &&
            s.backgroundPreset === p.backgroundPreset
          : s.action === 'music'
          ? p.action === 'music' && s.musicMood === p.musicMood
          : s.action === p.action &&
            s.actorCharacterId === p.actorCharacterId &&
            (s.rawText ?? '') === (p.rawText ?? '')
      );
      if (i < 0) return p;
      const [old] = unused.splice(i, 1);
      return {
        ...p,
        audioDataUrl: p.action === 'talk' ? old.audioDataUrl : undefined,
        audioDurationSec: p.action === 'talk' ? old.audioDurationSec : undefined,
        audioSource: p.action === 'talk' ? old.audioSource : undefined,
        durationSec:
          p.action === 'talk' && old.audioDurationSec ? old.durationSec : p.durationSec,
        sceneBreakBefore: old.sceneBreakBefore,
        subtitleText: p.action === 'talk' ? old.subtitleText : undefined,
      };
    });
    onStepsChange(merged);
    onSyncTimeline?.(merged);
  };

  const handleLoadSample = () => {
    onRawTextChange(DEFAULT_SAMPLE_STORY);
    const parsed = parseStoryScript(
      DEFAULT_SAMPLE_STORY,
      characters,
      activeCharacterId
    );
    onStepsChange(parsed);
    onSyncTimeline?.(parsed);
  };

  const openNewForm = () => {
    setEditingId(null);
    const defaultActor = activeCharacterId || characters[0]?.id || '';
    const defaultTarget =
      characters.find((c) => c.id !== defaultActor)?.id ?? defaultActor;
    setActorId(defaultActor);
    setTargetId(defaultTarget);
    setAction('talk');
    setMovement('idle');
    setExpression('talking');
    setBackgroundPreset('');
    setMusicMood('degdegan');
    setPropId('sepeda_motor');
    setPropText('');
    setEnterFrom('');
    setDialogue('');
    setSubtitleText('');
    setAutoDuration(true);
    setManualDuration(2.2);
    setFormOpen(true);
  };

  const openEditForm = (step: StoryStep) => {
    setEditingId(step.id);
    setActorId(step.actorCharacterId);
    setAction(step.action);
    setTargetId(
      step.targetCharacterId ??
        characters.find((c) => c.id !== step.actorCharacterId)?.id ??
        step.actorCharacterId
    );
    setMovement(step.movement ?? 'idle');
    setExpression(step.expression ?? 'happy');
    setBackgroundPreset(step.backgroundPreset ?? '');
    setMusicMood(step.musicMood ?? 'degdegan');
    setPropId(step.propId ?? 'sepeda_motor');
    setPropText(step.propText ?? '');
    setEnterFrom(step.enterFrom ?? '');
    setDialogue(step.dialogue ?? '');
    setSubtitleText(step.subtitleText ?? '');
    setAutoDuration(step.autoDuration);
    setManualDuration(step.durationSec);
    setFormOpen(true);
  };

  const handleSaveStep = () => {
    const actorChar = characters.find((c) => c.id === actorId) ?? characters[0];
    if (!actorChar) return;
    const targetChar =
      action === 'approach' ||
      action === 'away' ||
      action === 'face' ||
      action === 'transform'
        ? characters.find((c) => c.id === targetId)
        : undefined;

    const cleanDialogue = dialogue.trim();
    const baseStep: Omit<StoryStep, 'id'> = {
      actorCharacterId: actorChar.id,
      actorLabel: getShortCharacterName(actorChar.name),
      action,
      targetCharacterId: targetChar?.id,
      targetLabel: targetChar ? getShortCharacterName(targetChar.name) : undefined,
      movement: action === 'action' || action === 'talk' ? movement : undefined,
      expression:
        action === 'expression'
          ? expression
          : action === 'talk'
          ? expression
          : undefined,
      backgroundPreset:
        action === 'background'
          ? backgroundPreset || 'night'
          : action === 'music'
          ? undefined
          : backgroundPreset || undefined,
      musicMood: action === 'music' ? musicMood : undefined,
      propId:
        action === 'prop-use' || action === 'prop-leave' ? propId : undefined,
      propAction:
        action === 'prop-use'
          ? getBuiltinPropMeta(propId)?.defaultMode ?? 'place'
          : action === 'prop-leave'
          ? 'drop'
          : undefined,
      propText:
        action === 'prop-use' && getBuiltinPropMeta(propId)?.supportsText
          ? propText.trim() || getBuiltinPropMeta(propId)?.defaultText
          : undefined,
      enterFrom:
        action === 'prop-use' && getBuiltinPropMeta(propId)?.defaultMode === 'ride'
          ? enterFrom || undefined
          : undefined,
      dialogue: action === 'talk' ? cleanDialogue || 'Halo!' : undefined,
      subtitleText: action === 'talk' ? subtitleText.trim() || undefined : undefined,
      autoDuration,
      durationSec: autoDuration
        ? estimateStepDuration({
            action,
            dialogue: action === 'talk' ? cleanDialogue || 'Halo!' : undefined,
            movement: action === 'action' || action === 'talk' ? movement : undefined,
          })
        : Math.max(0.5, Math.min(15, Number(manualDuration) || 2)),
      transitionDurationSec: getTransitionDurationForStep({
        action,
        movement: action === 'action' || action === 'talk' ? movement : undefined,
        propAction:
          action === 'prop-use'
            ? getBuiltinPropMeta(propId)?.defaultMode ?? 'place'
            : action === 'prop-leave'
            ? 'drop'
            : undefined,
        durationSec: autoDuration
          ? estimateStepDuration({
              action,
              dialogue: action === 'talk' ? cleanDialogue || 'Halo!' : undefined,
              movement: action === 'action' || action === 'talk' ? movement : undefined,
            })
          : Math.max(0.5, Math.min(15, Number(manualDuration) || 2)),
      }),
      transitionEasing: getEasingForAction(
        action,
        action === 'action' || action === 'talk' ? movement : undefined,
        action === 'expression' || action === 'talk' ? expression : undefined
      ),
      recognized: true,
    };

    const previous = steps.find((s) => s.id === editingId);
    if (previous?.sceneBreakBefore) baseStep.sceneBreakBefore = true;
    if (
      action === 'talk' &&
      previous?.audioDataUrl &&
      previous.actorCharacterId === actorChar.id
    ) {
      baseStep.audioDataUrl = previous.audioDataUrl;
      baseStep.audioDurationSec = previous.audioDurationSec;
      baseStep.audioSource = previous.audioSource;
      if (autoDuration && previous.audioDurationSec && previous.audioDurationSec > 0) {
        const activeEffect = voice?.effects[actorChar.id] ?? 'normal';
        const activeTuning = voice?.tuning?.[actorChar.id];
        baseStep.durationSec = Number(
          (previous.audioDurationSec / getCombinedPlaybackRate(activeEffect, activeTuning) + 0.15).toFixed(1)
        );
      }
    }

    if (editingId) {
      onStepsChange(
        steps.map((s) => (s.id === editingId ? { ...baseStep, id: editingId } : s))
      );
    } else {
      onStepsChange([...steps, { ...baseStep, id: makeStoryStepId() }]);
    }
    setFormOpen(false);
    setEditingId(null);
    setDialogue('');
    setSubtitleText('');
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    if (next[0]?.sceneBreakBefore) {
      next[0] = { ...next[0], sceneBreakBefore: false };
    }
    onStepsChange(next);
  };

  const deleteStep = (id: string) => {
    onStepsChange(steps.filter((s) => s.id !== id));
  };

  const toggleSceneBreak = (stepId: string) => {
    onStepsChange(steps.map((step) =>
      step.id === stepId
        ? { ...step, sceneBreakBefore: !step.sceneBreakBefore }
        : step
    ));
  };

  const sceneNumberAt = (index: number) =>
    1 + steps.slice(0, index + 1).filter((step, i) => i === 0 || step.sceneBreakBefore).length - 1;

  const safeSpeed = Number.isFinite(storySpeed) && storySpeed > 0 ? storySpeed : 1;
  const totalSec = steps.reduce((acc, s) => acc + s.durationSec / safeSpeed, 0);
  const sceneCount = steps.length
    ? 1 + steps.slice(1).filter((step) => step.sceneBreakBefore).length
    : 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 min-h-0">
        {/* Bagian 1: Tulis Naskah Teks Berbaris */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-semibold text-[#E6E9EF] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#E5A035]" />
              <span>Tulis Teks Cerita</span>
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onNewVideo}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#D94B4B]/20 border border-[#2A303B] hover:border-[#D94B4B]/60 text-[10px] font-medium text-[#C8CFD9] hover:text-[#F29C9C] cursor-pointer whitespace-nowrap transition-colors"
                title="Bersihkan semua karakter, properti, dan naskah untuk video baru (latar tetap)"
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>Video Baru</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] font-medium text-[#E5A035] cursor-pointer whitespace-nowrap"
                title="Muat contoh cerita Budi & Sapi Moli"
              >
                <Sparkles className="w-3 h-3" />
                <span>Contoh</span>
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => onRawTextChange(e.target.value)}
            placeholder={`Budi mendekati Sapi Moli\nBudi: "Halo Sapi!"\nSapi Moli: "Moo! Apa kabar?"\nBudi senang melambai`}
            className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2.5 py-2 text-[11px] leading-relaxed text-[#E6E9EF] placeholder:text-[#5F6878] focus:outline-none focus:border-[#E5A035] resize-y"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleParseText}
              disabled={!rawText.trim()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#E5A035] hover:bg-[#f0b048] disabled:opacity-40 text-[#121418] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              <span>Susun Adegan</span>
            </button>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#E6E9EF] text-xs font-medium cursor-pointer whitespace-nowrap"
              title="Tambah satu adegan dengan form pilihan"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Form</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPromptMasterOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#4A90D9]/50 text-[#7BB6F0] hover:text-[#E6E9EF] text-[11px] font-medium cursor-pointer transition-colors"
            title="Buat Prompt Master yang berisi daftar karakter, latar, dan properti asli untuk AI lain"
          >
            <Sparkles className="w-3 h-3" />
            <span>Prompt Master (AI Lain)</span>
          </button>

          <p className="text-[10px] leading-snug text-[#8D96A5]">
            1 baris = 1 adegan. Contoh: <span className="text-[#C8CFD9]">latar: warung</span>,{' '}
            <span className="text-[#C8CFD9]">musik: santai</span>,{' '}
            <span className="text-[#C8CFD9]">musik: kaget</span>,{' '}
            <span className="text-[#C8CFD9]">musik: degdegan</span>,{' '}
            <span className="text-[#C8CFD9]">Budi membawa banner demo &quot;Halo!&quot;</span>.
          </p>
        </section>

        {/* Bagian 1B: Musik Latar & Efek Suasana */}
        <section className="rounded-lg bg-[#121418] border border-[#2A303B] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[11px] font-semibold text-[#E6E9EF] inline-flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[#E5A035]" />
              <span>Musik Latar</span>
            </h3>
            <button
              type="button"
              onClick={onToggleBgm}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                bgmEnabled
                  ? 'bg-[#E5A035]/20 border-[#E5A035]/60 text-[#F4C465]'
                  : 'bg-[#181B21] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              {bgmEnabled ? 'Aktif' : 'Mati'}
            </button>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-[#8D96A5]">
            <span className="shrink-0">Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(bgmVolume * 100)}
              onChange={(e) => onBgmVolumeChange(Number(e.target.value) / 100)}
              className="flex-1 accent-[#E5A035] h-1 cursor-pointer"
            />
            <span className="w-8 text-right font-mono tabular-nums text-[#C8CFD9]">
              {Math.round(bgmVolume * 100)}%
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {MOOD_MUSIC_LIST.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onPreviewBgm(m.id)}
                title={m.desc}
                className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors cursor-pointer ${
                  m.id === 'mati'
                    ? 'bg-[#181B21] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
                    : m.id === 'kaget'
                    ? 'bg-[#D94B4B]/15 border-[#D94B4B]/45 text-[#F6A1A1] hover:bg-[#D94B4B]/25'
                    : 'bg-[#181B21] border-[#2A303B] text-[#C8CFD9] hover:border-[#E5A035]/60 hover:text-[#E6E9EF]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-[9.5px] leading-snug text-[#8D96A5]">
            Klik untuk dengar contoh. Saat dialog bicara, musik otomatis mengecil agar suara jelas.
          </p>
        </section>

        {/* Bagian 2: Form Tambah / Edit Adegan Manual */}
        {formOpen && (
          <section className="rounded-lg bg-[#121418] border border-[#4A90D9]/60 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold text-[#E6E9EF]">
                {editingId ? 'Edit Adegan' : 'Tambah Adegan Baru'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                }}
                className="text-[10px] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {action !== 'background' && action !== 'music' && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Karakter</label>
                <select
                  value={actorId}
                  onChange={(e) => setActorId(e.target.value)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getShortCharacterName(c.name)}
                    </option>
                  ))}
                </select>
                {(() => {
                  const editingStep = editingId
                    ? steps.find((s) => s.id === editingId)
                    : undefined;
                  if (
                    editingStep?.action === 'talk' &&
                    editingStep.audioDataUrl &&
                    editingStep.actorCharacterId !== actorId
                  ) {
                    return (
                      <p className="text-[10px] text-[#F08A8A] leading-snug">
                        Mengganti karakter akan menghapus rekaman suara dialog ini saat disimpan.
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[10px] text-[#8D96A5]">Aksi</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as StoryActionType)}
                className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
              >
                {STORY_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {(action === 'approach' ||
              action === 'away' ||
              action === 'face' ||
              action === 'transform') && (() => {
              const otherChars = characters.filter((c) => c.id !== actorId);
              return (
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-[#8D96A5]">
                    {action === 'transform' ? 'Berubah menjadi' : 'Ke karakter'}
                  </label>
                  <select
                    value={otherChars.some((c) => c.id === targetId) ? targetId : otherChars[0]?.id ?? ''}
                    disabled={otherChars.length === 0}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] disabled:opacity-50 focus:outline-none focus:border-[#4A90D9]"
                  >
                    {otherChars.length === 0 ? (
                      <option value="">Tambah karakter lain dulu</option>
                    ) : (
                      otherChars.map((c) => (
                        <option key={c.id} value={c.id}>
                          {getShortCharacterName(c.name)}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              );
            })()}

            {action === 'talk' && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">
                  Kalimat dialog
                </label>
                <textarea
                  rows={2}
                  value={dialogue}
                  onChange={(e) => setDialogue(e.target.value)}
                  placeholder="Tulis ucapan karakter..."
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9] resize-none"
                />
                <label className="block text-[10px] text-[#8D96A5] pt-1">
                  Subtitle video (opsional, kosong = mengikuti dialog)
                </label>
                <textarea
                  rows={2}
                  value={subtitleText}
                  onChange={(e) => setSubtitleText(e.target.value)}
                  placeholder="Teks subtitle yang tampil di video..."
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9] resize-none"
                />
              </div>
            )}

            {(action === 'action' || action === 'talk') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Gerakan tambahan</label>
                <select
                  value={movement}
                  onChange={(e) => setMovement(e.target.value as MovementId)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {MOVEMENT_META.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(action === 'expression' || action === 'talk') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Ekspresi wajah</label>
                <select
                  value={expression}
                  onChange={(e) => setExpression(e.target.value as ExpressionId)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {EXPRESSION_META.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(action === 'prop-use' || action === 'prop-leave') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Properti</label>
                <select
                  value={propId}
                  onChange={(e) => setPropId(e.target.value as BuiltinPropId)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {BUILTIN_PROPS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                {action === 'prop-use' && getBuiltinPropMeta(propId)?.supportsText && (
                  <input
                    type="text"
                    value={propText}
                    onChange={(e) => setPropText(e.target.value)}
                    placeholder="Teks pada banner..."
                    className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  />
                )}
                {action === 'prop-use' && getBuiltinPropMeta(propId)?.defaultMode === 'ride' && (
                  <select
                    value={enterFrom}
                    onChange={(e) => setEnterFrom(e.target.value as 'left' | 'right' | '')}
                    className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  >
                    <option value="">Arah masuk otomatis</option>
                    <option value="left">Masuk dari kiri</option>
                    <option value="right">Masuk dari kanan</option>
                  </select>
                )}
              </div>
            )}

            {action === 'music' ? (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">
                  Pilih suasana musik latar
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={musicMood}
                    onChange={(e) => setMusicMood(e.target.value as MoodMusicId)}
                    className="flex-1 bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#E5A035]"
                  >
                    {MOOD_MUSIC_LIST.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} — {m.desc}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onPreviewBgm(musicMood)}
                    className="px-2 py-1 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#E5A035]/50 text-[10px] text-[#F4C465] cursor-pointer whitespace-nowrap"
                  >
                    Tes
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">
                  {action === 'background' ? 'Pilih latar belakang' : 'Ganti latar (opsional)'}
                </label>
                <select
                  value={action === 'background' ? backgroundPreset || 'night' : backgroundPreset}
                  onChange={(e) =>
                    setBackgroundPreset(e.target.value as BackgroundPresetId | '')
                  }
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {action !== 'background' && <option value="">Tetap seperti sebelumnya</option>}
                  {BACKGROUND_PRESETS.map((bg) => (
                    <option key={bg.id} value={bg.id}>
                      {bg.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[10px] text-[#C8CFD9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDuration}
                  onChange={(e) => setAutoDuration(e.target.checked)}
                  className="accent-[#4A90D9]"
                />
                <span>Durasi otomatis</span>
              </label>
              {!autoDuration && (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.1}
                    value={manualDuration}
                    onChange={(e) => setManualDuration(Number(e.target.value))}
                    className="w-14 bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-0.5 text-[11px] text-[#E6E9EF] tabular-nums"
                  />
                  <span className="text-[10px] text-[#8D96A5]">dtk</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveStep}
              className="w-full py-1.5 rounded bg-[#4A90D9] hover:bg-[#5c9ee2] text-[#121418] text-xs font-semibold cursor-pointer"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Urutan'}
            </button>
          </section>
        )}

        {/* Bagian 2.5: Pengaturan Suara Tetap per Karakter */}
        {(() => {
          const castMap = new Map<string, string>();
          for (const st of steps) {
            if (st.action === 'background' || st.action === 'music') continue;
            if (!castMap.has(st.actorCharacterId)) {
              castMap.set(st.actorCharacterId, st.actorLabel);
            }
          }
          const castEntries = Array.from(castMap.entries());
          if (!voice || castEntries.length === 0) return null;
          const runBatchTts = async (mode: 'missing' | 'regenerate-tts' = 'missing') => {
            if (batchTts) {
              batchTts.onRun(mode);
              return;
            }
            const targets = steps.filter((st) => st.action === 'talk' && Boolean(st.dialogue?.trim()));
            const pending =
              mode === 'regenerate-tts'
                ? targets.filter((st) => st.audioSource !== 'mic' && st.audioSource !== 'upload')
                : targets.filter((st) => !st.audioDataUrl);
            if (pending.length === 0) {
              setLocalBatchMessage(
                mode === 'regenerate-tts'
                  ? 'Tidak ada baris TTS untuk dibuat ulang (rekaman mic/upload aman).'
                  : 'Semua dialog sudah memiliki audio.'
              );
              return;
            }
            batchTtsCancelRef.current = false;
            setLocalBatchBusy(true);
            setLocalBatchMessage('');
            setLocalBatchProgress({ done: 0, total: pending.length, failed: 0, skipped: targets.length - pending.length, current: '' });
            let done = 0;
            let failed = 0;
            let workingSteps = [...steps];
            for (const st of pending) {
              if (batchTtsCancelRef.current) break;
              const dialogue = st.dialogue?.trim() ?? '';
              setLocalBatchProgress((p) => ({ ...p, done, failed, current: `${st.actorLabel}: ${dialogue.slice(0, 54)}` }));
              try {
                if (dialogue.length > 600) throw new Error('Dialog lebih dari 600 karakter.');
                const allowed = getAvailableTtsVoices(st.actorCharacterId, st.actorLabel);
                const saved = voice.ttsVoices?.[st.actorCharacterId];
                const selected = saved && allowed.some((item) => item.id === saved)
                  ? saved
                  : getDefaultTtsVoice(st.actorCharacterId, st.actorLabel);
                const audioDataUrl = await generateExportSpeech(
                  dialogue,
                  selected,
                  st.expression,
                  st.actorCharacterId,
                  st.actorLabel
                );
                const audioBuffer = await loadClip(audioDataUrl);
                const activeEffect = voice.effects[st.actorCharacterId] ?? 'normal';
                const activeTuning = voice.tuning?.[st.actorCharacterId];
                const patch: Partial<StoryStep> = {
                  audioDataUrl,
                  audioDurationSec: Number(audioBuffer.duration.toFixed(2)),
                  durationSec: Number((audioBuffer.duration / getCombinedPlaybackRate(activeEffect, activeTuning) + 0.15).toFixed(1)),
                  autoDuration: true,
                  audioSource: 'tts',
                };
                workingSteps = workingSteps.map((item) => item.id === st.id ? { ...item, ...patch } : item);
                onStepsChange(workingSteps);
                done += 1;
              } catch (err) {
                failed += 1;
                console.warn('Batch TTS gagal:', st.id, err);
              }
              setLocalBatchProgress((p) => ({ ...p, done, failed }));
            }
            setLocalBatchBusy(false);
            setLocalBatchProgress((p) => ({ ...p, current: '' }));
            setLocalBatchMessage(batchTtsCancelRef.current
              ? `Proses dihentikan. ${done} berhasil, ${failed} gagal.`
              : `Selesai. ${done} audio dibuat, ${failed} gagal, ${targets.length - pending.length} dilewati.`);
          };
          if (castEntries.length === 0) return null;
          return (
            <section className="rounded-lg bg-[#121418] border border-[#2A303B] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[11px] font-semibold text-[#E6E9EF] inline-flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#4A90D9]" />
                  <span>Suara per Karakter</span>
                </h3>
                <span className="text-[9px] text-[#8D96A5]">Konsisten</span>
              </div>
              <div className="space-y-2">
                {castEntries.map(([charId, label]) => {
                  const charTuning = normalizeVoiceTuning(voice.tuning?.[charId]);
                  const isCustom = !isDefaultVoiceTuning(charTuning);
                  const isOpen = openTuningCharId === charId;
                  return (
                    <div key={charId} className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-[10px] font-medium text-[#C8CFD9] truncate">
                          {label}
                        </div>
                        {isCustom && (
                          <span className="text-[9px] text-[#E5A035] font-mono shrink-0">
                            {charTuning.pitchSemitones >= 0 ? `+${charTuning.pitchSemitones}` : charTuning.pitchSemitones}st · {charTuning.speed.toFixed(2)}×
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <select
                          value={voice.ttsVoices?.[charId] ?? getDefaultTtsVoice(charId, label)}
                          onChange={(e) =>
                            voice.setTtsVoice?.(charId, e.target.value as TtsVoiceId)
                          }
                          className="min-w-0 flex-1 bg-[#181B21] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-0.5 px-1"
                          title={`Suara AI tetap untuk ${label}`}
                        >
                          {getAvailableTtsVoices(charId, label).map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={voice.effects[charId] ?? 'normal'}
                          onChange={(e) =>
                            voice.setEffect(charId, e.target.value as VoiceEffectId)
                          }
                          className="min-w-0 flex-1 bg-[#181B21] border border-[#2A303B] rounded text-[10px] text-[#E6E9EF] py-0.5 px-1"
                          title={`Efek suara tetap untuk ${label}`}
                        >
                          {VOICE_EFFECTS.map((ef) => (
                            <option key={ef.id} value={ef.id}>
                              {ef.label}
                            </option>
                          ))}
                        </select>
                        {voice.setTuning && (
                          <button
                            type="button"
                            onClick={() => setOpenTuningCharId(isOpen ? null : charId)}
                            className={`p-1 rounded border cursor-pointer shrink-0 transition-colors ${
                              isOpen || isCustom
                                ? 'bg-[#E5A035]/15 border-[#E5A035]/70 text-[#E5A035]'
                                : 'bg-[#181B21] border-[#2A303B] text-[#8D96A5] hover:text-[#E6E9EF]'
                            }`}
                            title={`Atur nada, kecepatan & bass/cempreng untuk ${label}`}
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                          </button>
                        )}
                        {voice.previewVoice && (
                          <button
                            type="button"
                            onClick={() => voice.previewVoice?.(charId, label)}
                            className="p-1 rounded border bg-[#181B21] border-[#2A303B] text-[#8DBBFF] hover:text-white cursor-pointer shrink-0"
                            title={`Tes suara ${label}`}
                          >
                            <Play className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {isOpen && voice.setTuning && (
                        <div className="rounded border border-[#2F3947] bg-[#171B22] p-2 space-y-2 mt-1">
                          <div className="flex flex-wrap gap-1">
                            {VOICE_TUNING_PRESETS.map((preset) => {
                              const activePreset =
                                charTuning.pitchSemitones === preset.tuning.pitchSemitones &&
                                Math.abs(charTuning.speed - preset.tuning.speed) < 0.02 &&
                                charTuning.tone === preset.tuning.tone;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    voice.setTuning?.(charId, { ...preset.tuning });
                                    voice.previewVoice?.(charId, label, preset.tuning);
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-medium border cursor-pointer transition-colors ${
                                    activePreset
                                      ? 'bg-[#E5A035] border-[#E5A035] text-[#121418]'
                                      : 'bg-[#121418] border-[#2A303B] text-[#C8CFD9] hover:border-[#4A90D9]'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="space-y-1.5">
                            <label className="block space-y-0.5">
                              <div className="flex items-center justify-between text-[9.5px] text-[#8D96A5]">
                                <span>Nada (Ngebass ↔ Cempreng)</span>
                                <span className="font-mono text-[#E6E9EF]">
                                  {charTuning.pitchSemitones > 0
                                    ? `+${charTuning.pitchSemitones}`
                                    : charTuning.pitchSemitones}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-12}
                                max={12}
                                step={1}
                                value={charTuning.pitchSemitones}
                                onChange={(e) =>
                                  voice.setTuning?.(charId, {
                                    ...charTuning,
                                    pitchSemitones: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-[#E5A035] h-1.5 cursor-pointer"
                              />
                            </label>

                            <label className="block space-y-0.5">
                              <div className="flex items-center justify-between text-[9.5px] text-[#8D96A5]">
                                <span>Kecepatan Bicara</span>
                                <span className="font-mono text-[#E6E9EF]">
                                  {charTuning.speed.toFixed(2)}×
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0.7}
                                max={1.5}
                                step={0.02}
                                value={charTuning.speed}
                                onChange={(e) =>
                                  voice.setTuning?.(charId, {
                                    ...charTuning,
                                    speed: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-[#4A90D9] h-1.5 cursor-pointer"
                              />
                            </label>

                            <label className="block space-y-0.5">
                              <div className="flex items-center justify-between text-[9.5px] text-[#8D96A5]">
                                <span>Tone (Bass Tebal ↔ Nyaring)</span>
                                <span className="font-mono text-[#E6E9EF]">
                                  {charTuning.tone > 0 ? `+${charTuning.tone}` : charTuning.tone}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-10}
                                max={10}
                                step={1}
                                value={charTuning.tone}
                                onChange={(e) =>
                                  voice.setTuning?.(charId, {
                                    ...charTuning,
                                    tone: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-[#6CC4A1] h-1.5 cursor-pointer"
                              />
                            </label>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => voice.setTuning?.(charId, { ...DEFAULT_VOICE_TUNING })}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#121418] hover:bg-[#232833] border border-[#2A303B] text-[9.5px] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
                            >
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>Reset</span>
                            </button>
                            {voice.previewVoice && (
                              <button
                                type="button"
                                onClick={() => voice.previewVoice?.(charId, label)}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#2869A8] hover:bg-[#347DBF] text-white text-[9.5px] font-semibold cursor-pointer"
                              >
                                <Play className="w-2.5 h-2.5" />
                                <span>Tes Suara</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-[#2A303B] pt-2 space-y-1.5">
                <button
                  type="button"
                  disabled={batchTtsBusy || !steps.some((st) => st.action === 'talk' && st.dialogue?.trim() && !st.audioDataUrl)}
                  onClick={() => void runBatchTts('missing')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#2869A8] hover:bg-[#347DBF] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11px] font-semibold py-2 cursor-pointer"
                >
                  {batchTtsBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {batchTtsBusy ? `Membuat audio ${batchTtsProgress.done}/${batchTtsProgress.total}` : 'Buat Semua Suara TTS (1 Klik)'}
                </button>
                <button
                  type="button"
                  disabled={batchTtsBusy || !steps.some((st) => st.action === 'talk' && st.dialogue?.trim() && st.audioSource !== 'mic' && st.audioSource !== 'upload')}
                  onClick={() => void runBatchTts('regenerate-tts')}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#3B4352] disabled:opacity-50 disabled:cursor-not-allowed text-[#E6E9EF] text-[10.5px] font-medium py-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-[#E5A035]" />
                  <span>Buat Ulang Semua Suara</span>
                </button>
                {batchTtsBusy && (
                  <>
                    <div className="h-1.5 rounded-full bg-[#252B35] overflow-hidden">
                      <div className="h-full bg-[#55B88A] transition-all" style={{ width: `${batchTtsProgress.total ? (batchTtsProgress.done + batchTtsProgress.failed) / batchTtsProgress.total * 100 : 0}%` }} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[9px] text-[#AAB3C0]">
                      <span className="truncate">{batchTtsProgress.current || 'Menyiapkan dialog…'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (batchTts) batchTts.onCancel();
                          else batchTtsCancelRef.current = true;
                        }}
                        className="text-[#F0A0A0] hover:text-white shrink-0 cursor-pointer"
                      >
                        Hentikan
                      </button>
                    </div>
                  </>
                )}
                {!batchTtsBusy && batchTtsMessage && (
                  <div className="text-[9px] text-[#AAB3C0] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#55B88A]" /> {batchTtsMessage}
                  </div>
                )}
                <p className="text-[9px] text-[#7F8998]">Hanya mengganti suara TTS. Rekaman mikrofon, unggahan file, dan baris yang diedit selama proses tetap aman.</p>
              </div>
            </section>
          );
        })()}

        <div className="border-t border-[#2A303B]" />

        {/* Bagian 3: Urutan Kartu Adegan */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
              Urutan Adegan ({steps.length})
            </h3>
            {steps.length > 0 && (
              <span className="text-[10px] text-[#8D96A5] tabular-nums">
                {sceneCount} adegan · Total ~{totalSec.toFixed(1)} dtk
              </span>
            )}
          </div>

          {steps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#2A303B] bg-[#121418]/60 px-3 py-5 text-center space-y-1.5">
              <p className="text-xs text-[#8D96A5]">
                Belum ada urutan adegan.
              </p>
              <p className="text-[10px] text-[#6A7383]">
                Klik <span className="text-[#E5A035]">Contoh</span> atau tulis cerita di atas lalu tekan{' '}
                <span className="text-[#E5A035]">Susun Adegan</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {steps.map((step, idx) => {
                const isActive = idx === currentStepIndex;
                const isWarn = step.recognized === false;
                const startsScene = idx === 0 || !!step.sceneBreakBefore;
                const sceneNo = sceneNumberAt(idx);
                const startSec =
                  steps
                    .slice(0, idx)
                    .reduce((sum, prev) => sum + prev.durationSec, 0) / safeSpeed;
                const endSec = startSec + step.durationSec / safeSpeed;
                const transDur =
                  step.transitionDurationSec ?? getTransitionDurationForStep(step);
                const transEase =
                  step.transitionEasing ??
                  getEasingForAction(step.action, step.movement, step.expression);
                return (
                  <React.Fragment key={step.id}>
                  {startsScene && (
                    <div className="flex items-center gap-2 pt-2 first:pt-0">
                      <div className="h-px flex-1 bg-[#4A90D9]/40" />
                      <span className="text-[10px] font-semibold tracking-wide text-[#7BB6F0]">
                        ADEGAN {sceneNo}
                      </span>
                      <span className="text-[9px] text-[#8D96A5]">
                        {steps.slice(idx).findIndex((candidate, offset) => offset > 0 && candidate.sceneBreakBefore) < 0
                          ? `${(steps.slice(idx).reduce((sum, candidate) => sum + candidate.durationSec, 0) / safeSpeed).toFixed(1)} dtk`
                          : `${(steps.slice(idx, idx + steps.slice(idx).findIndex((candidate, offset) => offset > 0 && candidate.sceneBreakBefore)).reduce((sum, candidate) => sum + candidate.durationSec, 0) / safeSpeed).toFixed(1)} dtk`}
                      </span>
                      <div className="h-px flex-1 bg-[#4A90D9]/40" />
                    </div>
                  )}
                  <div
                    key={`${step.id}-card`}
                    onClick={() => onJumpToStep(idx)}
                    className={`rounded-md border px-2.5 py-2 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#E5A035]/15 border-[#E5A035]'
                        : isWarn
                        ? 'bg-[#D94B4B]/10 border-[#D94B4B]/50 hover:border-[#D94B4B]'
                        : 'bg-[#1F242C] border-[#2A303B] hover:border-[#4A90D9]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold tabular-nums shrink-0 ${
                              isActive ? 'text-[#E5A035]' : 'text-[#8D96A5]'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-[#E6E9EF] truncate inline-flex items-center gap-1">
                            {step.action === 'music' && (
                              <Music className="w-3 h-3 text-[#E5A035] shrink-0" />
                            )}
                            {formatStoryStepActorsLabel(step)}
                          </span>
                          <span className="text-[10px] text-[#8D96A5] font-mono tabular-nums shrink-0">
                            {startSec.toFixed(1)}–{endSec.toFixed(1)}d
                          </span>
                        </div>
                        <p className="text-[11px] text-[#C8CFD9] leading-snug break-words">
                          {formatStoryStepSummary(step)}
                        </p>
                        <div className="text-[9.5px] font-mono text-[#7BB6F0]/85 tabular-nums">
                          transisi {transDur.toFixed(2)}d · {transEase}
                        </div>
                        {step.subtitleText && (
                          <p className="text-[10px] text-[#7BB6F0] leading-snug break-words">
                            Subtitle: {step.subtitleText}
                          </p>
                        )}
                        {isWarn && (
                          <p className="text-[10px] text-[#F08A8A] inline-flex items-center gap-1 pt-0.5">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>Pola belum dikenal — klik edit untuk atur.</span>
                          </p>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => moveStep(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-30 cursor-pointer"
                          title="Geser naik"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(idx, 1)}
                          disabled={idx === steps.length - 1}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-30 cursor-pointer"
                          title="Geser turun"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleSceneBreak(step.id)}
                            className={`px-1 py-1 rounded text-[9px] font-semibold cursor-pointer ${
                              step.sceneBreakBefore
                                ? 'text-[#7BB6F0] bg-[#7BB6F0]/10'
                                : 'text-[#8D96A5] hover:bg-[#2A313D]'
                            }`}
                            title={step.sceneBreakBefore ? 'Gabungkan ke adegan sebelumnya' : 'Mulai adegan baru dari sini'}
                          >
                            {step.sceneBreakBefore ? 'Gabung' : 'Pisah'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditForm(step)}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#4A90D9] cursor-pointer"
                          title="Edit adegan"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStep(step.id)}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#D94B4B] cursor-pointer"
                          title="Hapus adegan"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {step.action === 'talk' && <VoiceRow step={step} />}
                  </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Footer Kontrol Pemutar Cerita + Tempo + Suara */}
      <div className="p-2 border-t border-[#2A303B] bg-[#14171D] space-y-1.5 shrink-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] text-[#8D96A5] shrink-0">Tempo</span>
          <div className="grid grid-cols-5 gap-0.5 flex-1 p-0.5 rounded bg-[#121418] border border-[#2A303B]">
            {STORY_SPEED_PRESETS.map((preset) => {
              const active = Math.abs(safeSpeed - preset) < 0.01;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onStorySpeedChange(preset)}
                  className={`py-0.5 rounded text-[9.5px] font-semibold tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E5A035] text-[#121418]'
                      : 'text-[#8D96A5] hover:text-[#E6E9EF]'
                  }`}
                  title={`Kecepatan putar naskah ${preset}x`}
                >
                  {preset}×
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={steps.length === 0}
            onClick={onPlayToggle}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap transition-colors ${
              isStoryPlaying
                ? 'bg-[#E5A035] text-[#121418]'
                : 'bg-[#4A90D9] hover:bg-[#5b9ee2] text-[#121418]'
            }`}
          >
            {isStoryPlaying ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Putar</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={steps.length === 0}
            onClick={onNextStep}
            className="inline-flex items-center justify-center gap-0.5 px-2 py-1.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10.5px] font-medium text-[#E6E9EF] cursor-pointer disabled:opacity-40 whitespace-nowrap"
            title="Lanjut ke adegan berikutnya"
          >
            <span>Lanjut</span>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            type="button"
            disabled={steps.length === 0 && currentStepIndex < 0}
            onClick={onStopReset}
            className="p-1.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#C8CFD9] hover:text-white cursor-pointer disabled:opacity-40"
            title="Hentikan & ulang dari awal"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleVoice}
          className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
            voiceEnabled
              ? 'bg-[#4A90D9]/15 border-[#4A90D9]/70 text-[#E6E9EF]'
              : 'bg-[#121418] border-[#2A303B] text-[#8D96A5]'
          }`}
        >
          {voiceEnabled ? (
            <Volume2 className="w-3 h-3 text-[#4A90D9]" />
          ) : (
            <VolumeX className="w-3 h-3" />
          )}
          <span>{voiceEnabled ? 'Suara Karakter: Nyala' : 'Suara Karakter: Mati'}</span>
        </button>
      </div>

      <PromptMasterModal
        open={promptMasterOpen}
        characters={characters}
        activeStageCharacterIds={activeStageCharacterIds}
        onClose={() => setPromptMasterOpen(false)}
      />
    </div>
  );
};
