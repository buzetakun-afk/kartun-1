import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight, Pause, Play, X } from 'lucide-react';
import {
  BackgroundPresetId,
  BoneId,
  BuiltinPropId,
  CameraViewId,
  CharacterAsset,
  ControlMode,
  EasingType,
  ExpressionId,
  HistorySnapshot,
  MoodMusicId,
  MovementId,
  PoseMap,
  RootTransform,
  StageActor,
  StageOptions,
  StageProp,
  StoryStep,
  StudioMode,
  StudioProject,
  TimelineClip,
  VoiceTuning,
  WeatherId,
} from './types/puppet';
import { getBuiltinPropMeta } from './engine/propsCatalog';
import {
  DEFAULT_TRANSFORM,
  clampBoneAngle,
  clonePose,
  createZeroPose,
  getBoneGroup,
} from './engine/skeleton';
import { createBuiltinCharacters } from './engine/characterCatalog';
import { resetTransientState } from './engine/actorReset';
import {
  applyEasing,
  buildTimelineFromStorySteps,
  createDefaultTimeline,
  createPoseKeyframes,
  getEasingForAction,
  upsertKeyframe,
} from './engine/timeline';
import { createFlatPngCharacter, loadImageFromFile } from './engine/pngSlicer';
import {
  createDefaultProject,
  deleteCharacterFromDb,
  loadStudioData,
  migrateProject,
  saveAllStudioData,
  saveCharacter,
} from './storage/indexedDb';
import {
  exportProjectToJson,
  importProjectFromJsonFile,
} from './storage/jsonBackup';
import { RightDockTab, TopToolbar } from './components/TopToolbar';
import { CharacterLibrary } from './components/CharacterLibrary';
import {
  PuppetStageHandle,
  PuppetStageViewport,
} from './components/PuppetStageViewport';
import { RigPrepWorkspace } from './components/RigPrepWorkspace';
import { ControlsPanel } from './components/ControlsPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { AudioDirectorPanel } from './components/AudioDirectorPanel';
import { applyArmLiftDelta } from './components/DalangControlPad';
import {
  TtsApiError,
  generateExportSpeech,
  speakCharacterLine,
  stopCharacterSpeech,
} from './engine/voiceEngine';
import {
  playMoodMusic,
  setMoodMusicDucking,
  setMoodMusicVolume,
  stopMoodMusic,
} from './engine/moodMusic';
import { setCartoonSfxEnabled } from './engine/cartoonSfx';
import {
  VideoRecorder,
  downloadBlob,
  startVideoRecorder,
} from './engine/videoExport';
import {
  getCombinedPlaybackRate,
  getFullTrackTime,
  isClipPlaying,
  isFullTrackPlaying,
  loadClip,
  playClip,
  startAudioCapture,
  stopAudioCapture,
  unlockAudio,
  playFullTrack,
  stopFullTrack,
  type VoiceEffectId,
} from './engine/voiceAudio';
import {
  audioSegmentsToStorySteps,
  buildTimelineFromAudioSegments,
  findActiveAudioSegment,
  formatSubtitleForSegment,
  mapEmotionToExpression,
  mapVisualToMovement,
  matchSpeakerToCharacterId,
} from './engine/audioSync';
import { getAvailableTtsVoices, getDefaultTtsVoice, VoiceContext } from './components/VoiceRow';
import { applyTtsAudioIfUnchanged, createStepSnapshot } from './engine/storyAudioPatch';
import {
  STAGE_WORLD_HALF,
  deOverlapStageActors,
  getRequiredActorGap,
  pickFreeSpawnAndRebalanceActors,
  resolveNonOverlappingPosition,
  spreadActorsEvenly,
} from './engine/actorSpacing';
import { computeGroupFormationTargets } from './engine/groupFormation';
import { formatStoryStepActorsLabel } from './engine/storyScript';
import { getBuiltinMeta } from './engine/characterCatalog';
import {
  resolveTransformEffect,
  type TransformEffectSpec,
} from './engine/transformFx';

const VOICE_STORAGE_KEY = 'puppet_studio_voice_enabled';
const MAX_FULL_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_HISTORY = 50;

function recalcStepDurationsForEffect(
  steps: StoryStep[] | undefined,
  characterId: string,
  effect: VoiceEffectId,
  tuning?: VoiceTuning
): StoryStep[] | undefined {
  if (!steps) return steps;
  const rate = getCombinedPlaybackRate(effect, tuning);
  return steps.map((s) =>
    s.action === 'talk' &&
    s.actorCharacterId === characterId &&
    s.autoDuration &&
    s.audioDataUrl &&
    s.audioDurationSec &&
    s.audioDurationSec > 0
      ? { ...s, durationSec: Number((s.audioDurationSec / rate + 0.15).toFixed(1)) }
      : s
  );
}

interface ToastState {
  message: string;
  isError?: boolean;
}

function getShortCharName(name: string): string {
  const base = name.split('(')[0]?.trim();
  return base || name;
}

function syncActiveActor(curr: StudioProject): StudioProject {
  const list = curr.actors ?? [];
  if (list.length === 0) return curr;
  const activeId = curr.activeActorId ?? list[0].instanceId;
  return {
    ...curr,
    activeActorId: activeId,
    actors: list.map((a) =>
      a.instanceId === activeId
        ? {
            ...a,
            characterId: curr.activeCharacterId,
            transform: { ...curr.transform },
            facing: curr.facing,
            pose: { ...curr.pose },
            expression: curr.expression,
            movement: curr.movement,
            movementSpeed: curr.movementSpeed,
            speechText: curr.speechText,
            showSpeechBubble: curr.showSpeechBubble,
          }
        : a
    ),
  };
}

function getStageActors(project: StudioProject, activeCharName: string): StageActor[] {
  const list = project.actors;
  const fallback: StageActor = {
    instanceId: project.activeActorId ?? 'actor-main',
    characterId: project.activeCharacterId,
    label: getShortCharName(activeCharName),
    transform: project.transform,
    facing: project.facing,
    pose: project.pose,
    expression: project.expression,
    movement: project.movement,
    movementSpeed: project.movementSpeed,
    speechText: project.speechText,
    showSpeechBubble: project.showSpeechBubble,
  };
  if (!list || list.length === 0) return [fallback];
  const activeId = project.activeActorId ?? list[0].instanceId;
  return list.map((a) =>
    a.instanceId === activeId
      ? {
          ...a,
          characterId: project.activeCharacterId,
          transform: project.transform,
          facing: project.facing,
          pose: project.pose,
          expression: project.expression,
          movement: project.movement,
          movementSpeed: project.movementSpeed,
          speechText: project.speechText,
          showSpeechBubble: project.showSpeechBubble,
        }
      : a
  );
}

const PANIC_ENTRANCE_RE =
  /\b(panik|tolong|awas|bahaya|kebakaran|maling|hantu|setan|kabur|cepet|cepat|astaga|gawat|darurat|buruan|kejar|ampun|terburu)\b/i;

const TRANSIT_MOVEMENTS = new Set<MovementId>([
  'walk',
  'run',
  'panic_run',
  'flee',
  'chase',
  'sneak',
]);

function inferNaturalEntryMovement(step: StoryStep): MovementId {
  if (step.movement && TRANSIT_MOVEMENTS.has(step.movement)) {
    return step.movement;
  }
  const combinedText = `${step.rawText ?? ''} ${step.dialogue ?? ''}`;
  if (
    step.expression === 'afraid' ||
    step.expression === 'pain' ||
    PANIC_ENTRANCE_RE.test(combinedText)
  ) {
    return 'panic_run';
  }
  if (
    step.expression === 'surprised' ||
    step.expression === 'angry' ||
    (step.dialogue &&
      /!\s*$/.test(step.dialogue.trim()) &&
      step.expression !== 'happy' &&
      step.expression !== 'laughing')
  ) {
    return 'run';
  }
  return 'walk';
}

function isFastTransitMovement(mov: MovementId): boolean {
  return mov === 'run' || mov === 'panic_run' || mov === 'flee' || mov === 'chase';
}

function readAnyImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Harap pilih file gambar (PNG, JPG, atau WebP).'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Ukuran gambar melebihi 15 MB. Silakan perkecil terlebih dahulu.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Tidak dapat membaca file gambar.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [characters, setCharacters] = useState<CharacterAsset[]>(() =>
    createBuiltinCharacters()
  );
  const [project, setProject] = useState<StudioProject>(() =>
    createDefaultProject()
  );
  const [studioMode, setStudioMode] = useState<StudioMode>('stage');
  const [controlMode, setControlMode] = useState<ControlMode>('wayang');
  const [selectedBoneId, setSelectedBoneId] = useState<BoneId | null>(null);
  const [activePropId, setActivePropId] = useState<string | null>(null);
  const [characterSelected, setCharacterSelected] = useState(true);
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playheadTime, setPlayheadTime] = useState(0);
  const [storyStepIndex, setStoryStepIndex] = useState<number>(-1);
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(VOICE_STORAGE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('puppet-studio-bgm-enabled');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [bgmVolume, setBgmVolume] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('puppet-studio-bgm-volume'));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.45;
    } catch {
      return 0.45;
    }
  });
  const [zoom, setZoom] = useState(1);
  const [lastSavedText, setLastSavedText] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [exporting, setExporting] = useState<'story' | 'timeline' | null>(null);
  const exportBusyRef = useRef(false);
  const exportRef = useRef<{
    recorder: VideoRecorder;
    before: StudioProject;
    playhead: number;
    seenPlaying: boolean;
    startTimer: number;
  } | null>(null);

  const [stageOptions, setStageOptions] = useState<StageOptions>({
    showBones: false,
    showGrid: false,
    showCheckerboard: false,
    showSelectionBox: false,
    showWayangRods: false,
    ambientAnimation: true,
    cartoonFx: true,
    sfxEnabled: true,
    weather: 'cerah',
    autoTitleCard: true,
    lightMode: false,
    showFps: false,
  });
  const stageOptionsRef = useRef<StageOptions>(stageOptions);
  const projectNameRef = useRef<string>(project.name);

  // Mode Rekam layar penuh bersih (Spasi hitung mundur 3 detik, Esc keluar)
  const [recordMode, setRecordMode] = useState(false);
  const [recordCountdown, setRecordCountdown] = useState<number | null>(null);
  const recordCountdownRef = useRef<number | null>(null);

  // Lifted Batch TTS state agar progres & tombol Hentikan tetap terlihat saat pindah tab
  const [batchTtsBusy, setBatchTtsBusy] = useState(false);
  const [batchTtsProgress, setBatchTtsProgress] = useState({
    done: 0,
    total: 0,
    failed: 0,
    skipped: 0,
    current: '',
  });
  const [batchTtsMessage, setBatchTtsMessage] = useState('');
  const batchTtsCancelRef = useRef(false);

  useEffect(() => {
    stageOptionsRef.current = stageOptions;
    setCartoonSfxEnabled(stageOptions.sfxEnabled !== false);
  }, [stageOptions]);

  useEffect(() => {
    projectNameRef.current = project.name;
  }, [project.name]);

  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);
  const stageRef = useRef<PuppetStageHandle>(null);
  const toastTimerRef = useRef<number | null>(null);
  const recordSampleTimeByTrackRef = useRef<Record<string, number>>({});
  const storyTimerRef = useRef<number | null>(null);
  const storyMoveRafRef = useRef<number | null>(null);
  const storyTweensRef = useRef<
    Array<{
      actorInstanceId: string;
      fromX: number;
      toX: number;
      durationMs: number;
      elapsedMs: number;
      easing?: EasingType;
      endFacing?: 1 | -1;
      endMovement?: MovementId;
    }>
  >([]);
  const storyStepStartRef = useRef<number | null>(null);
  const storyStepWaitMsRef = useRef<number>(0);
  const storyRemainingMsRef = useRef<number | null>(null);
  const storySpeechPendingRef = useRef<boolean>(false);
  const storySpeechStartedRef = useRef<boolean>(false);
  const projectRef = useRef<StudioProject>(project);
  projectRef.current = project;
  const charactersRef = useRef<CharacterAsset[]>(characters);
  charactersRef.current = characters;
  const storyCharactersRef = useRef<CharacterAsset[]>(characters);
  storyCharactersRef.current = characters;
  const storyStepsRef = useRef<StoryStep[]>(project.storySteps ?? []);
  storyStepsRef.current = project.storySteps ?? [];
  const voiceEffectsRef = useRef(project.voiceEffects ?? {});
  voiceEffectsRef.current = project.voiceEffects ?? {};
  const voiceTuningRef = useRef(project.voiceTuning ?? {});
  voiceTuningRef.current = project.voiceTuning ?? {};
  const ttsVoicesRef = useRef(project.ttsVoices ?? {});
  ttsVoicesRef.current = project.ttsVoices ?? {};
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const bgmEnabledRef = useRef<boolean>(bgmEnabled);
  bgmEnabledRef.current = bgmEnabled;
  const bgmVolumeRef = useRef<number>(bgmVolume);
  bgmVolumeRef.current = bgmVolume;
  const storySpeed = Number.isFinite(project.storySpeed)
    ? Math.max(0.5, Math.min(2.5, project.storySpeed!))
    : 1;
  const storySpeedRef = useRef<number>(storySpeed);
  storySpeedRef.current = storySpeed;

  const canSampleTrack = useCallback((trackId: string, intervalMs: number, force: boolean) => {
    const now = performance.now();
    if (force) {
      recordSampleTimeByTrackRef.current[trackId] = now;
      return true;
    }
    const prev = recordSampleTimeByTrackRef.current[trackId] ?? 0;
    if (now - prev > intervalMs) {
      recordSampleTimeByTrackRef.current[trackId] = now;
      return true;
    }
    return false;
  }, []);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadStudioData()
      .then(({ characters: loadedChars, project: loadedProject }) => {
        if (!mounted) return;
        setCharacters(loadedChars);
        setProject(loadedProject);
        setHydrated(true);
      })
      .catch(() => {
        if (!mounted) return;
        setHydrated(true);
        notify('Berjalan dalam mode memori (IndexedDB tidak tersedia).', true);
      });
    return () => {
      mounted = false;
    };
  }, [notify]);

  const activeCharacter =
    characters.find((c) => c.id === project.activeCharacterId) ?? characters[0];
  const liveActors = getStageActors(project, activeCharacter.name);
  const activeActorId = project.activeActorId ?? liveActors[0].instanceId;
  const activeActor =
    liveActors.find((a) => a.instanceId === activeActorId) ?? liveActors[0];

  const makeSnapshot = useCallback(
    (p: StudioProject): HistorySnapshot => {
      const synced = syncActiveActor(p);
      return {
        transform: { ...synced.transform },
        pose: clonePose(synced.pose),
        expression: synced.expression,
        movement: synced.movement,
        movementSpeed: synced.movementSpeed,
        speechText: synced.speechText,
        showSpeechBubble: synced.showSpeechBubble,
        cameraView: synced.cameraView,
        facing: synced.facing,
        aspectRatio: synced.aspectRatio,
        props: JSON.parse(JSON.stringify(synced.props)),
        background: { ...synced.background },
        timeline: {
          ...synced.timeline,
          keyframes: synced.timeline.keyframes.map((k) => ({
            ...k,
            value: {
              ...k.value,
              root: k.value.root ? { ...k.value.root } : undefined,
              pose: k.value.pose ? { ...k.value.pose } : undefined,
            },
          })),
        },
        activeCharacterId: synced.activeCharacterId,
        actors: synced.actors ? JSON.parse(JSON.stringify(synced.actors)) : undefined,
        activeActorId: synced.activeActorId,
        voiceEffects: synced.voiceEffects ? { ...synced.voiceEffects } : undefined,
        voiceTuning: synced.voiceTuning ? { ...synced.voiceTuning } : undefined,
        ttsVoices: synced.ttsVoices ? { ...synced.ttsVoices } : undefined,
        storyRawText: synced.storyRawText,
        storySteps: synced.storySteps
          ? JSON.parse(JSON.stringify(synced.storySteps))
          : undefined,
      };
    },
    []
  );

  const pushHistory = useCallback(
    (currentProject: StudioProject) => {
      setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), makeSnapshot(currentProject)]);
      setFuture([]);
    },
    [makeSnapshot]
  );

  const handleInteractionStart = useCallback(() => {
    pushHistory(projectRef.current);
  }, [pushHistory]);

  const handleSave = useCallback(async () => {
    try {
      await saveAllStudioData(syncActiveActor(project), characters);
      const timeStr = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastSavedText(`Tersimpan ${timeStr}`);
      notify('Proyek berhasil disimpan ke IndexedDB lokal.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan secara lokal.', true);
    }
  }, [project, characters, notify]);

  const applySnapshot = useCallback((curr: StudioProject, snap: HistorySnapshot): StudioProject => ({
    ...curr,
    transform: snap.transform,
    pose: snap.pose,
    expression: snap.expression,
    movement: snap.movement,
    movementSpeed: snap.movementSpeed ?? curr.movementSpeed,
    speechText: snap.speechText ?? curr.speechText,
    showSpeechBubble: snap.showSpeechBubble ?? curr.showSpeechBubble,
    cameraView: snap.cameraView,
    facing: snap.facing,
    aspectRatio: snap.aspectRatio ?? curr.aspectRatio,
    props: snap.props,
    background: snap.background,
    timeline: snap.timeline,
    activeCharacterId: snap.activeCharacterId,
    actors: snap.actors ?? curr.actors,
    activeActorId: snap.activeActorId ?? curr.activeActorId,
    voiceEffects: snap.voiceEffects ?? curr.voiceEffects,
    voiceTuning: snap.voiceTuning ?? curr.voiceTuning,
    ttsVoices: snap.ttsVoices ?? curr.ttsVoices,
    storyRawText: snap.storyRawText ?? curr.storyRawText,
    storySteps: snap.storySteps ?? curr.storySteps,
  }), []);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const currentSnap = makeSnapshot(project);
    setIsPlaying(false);
    setIsRecording(false);
    setPast((prev) => prev.slice(0, -1));
    setFuture((f) => [currentSnap, ...f.slice(0, MAX_HISTORY - 1)]);
    setProject((curr) => applySnapshot(curr, previous));
  }, [past, project, makeSnapshot, applySnapshot]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const currentSnap = makeSnapshot(project);
    setIsPlaying(false);
    setIsRecording(false);
    setFuture((prev) => prev.slice(1));
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), currentSnap]);
    setProject((curr) => applySnapshot(curr, next));
  }, [future, project, makeSnapshot, applySnapshot]);

  const handleSelectActor = useCallback((instanceId: string) => {
    setProject((curr) => {
      const synced = syncActiveActor(curr);
      const list = synced.actors ?? [];
      const target = list.find((a) => a.instanceId === instanceId);
      if (!target) return curr;
      return {
        ...synced,
        activeActorId: target.instanceId,
        activeCharacterId: target.characterId,
        transform: { ...target.transform },
        facing: target.facing,
        pose: clonePose(target.pose),
        expression: target.expression,
        movement: target.movement,
        movementSpeed: target.movementSpeed,
        speechText: target.speechText,
        showSpeechBubble: target.showSpeechBubble,
      };
    });
    setSelectedBoneId(null);
    setCharacterSelected(true);
    setStudioMode('stage');
  }, []);

  const handleAddActorToStage = useCallback(
    (characterId: string) => {
      const char = characters.find((c) => c.id === characterId);
      if (!char) return;
      pushHistory(project);
      const shortName = getShortCharName(char.name);
      setProject((curr) => {
        const synced = syncActiveActor(curr);
        const list = synced.actors ?? [];
        const { spawnX, adjustedExisting } = pickFreeSpawnAndRebalanceActors(
          list,
          synced.props
        );
        const sameCount = adjustedExisting.filter((a) => a.characterId === characterId).length;
        const label = sameCount > 0 ? `${shortName} ${sameCount + 1}` : shortName;
        const newActor: StageActor = {
          instanceId: `actor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          characterId: char.id,
          label,
          transform: { x: spawnX, y: DEFAULT_TRANSFORM.y, scale: 1, rotation: 0 },
          facing: spawnX > 0 ? -1 : 1,
          pose: createZeroPose(),
          expression: 'smile',
          movement: 'idle',
          movementSpeed: 1,
          speechText: '',
          showSpeechBubble: false,
        };
        return {
          ...synced,
          actors: [...adjustedExisting, newActor],
          activeActorId: newActor.instanceId,
          activeCharacterId: newActor.characterId,
          transform: { ...newActor.transform },
          facing: newActor.facing,
          pose: clonePose(newActor.pose),
          expression: newActor.expression,
          movement: newActor.movement,
          movementSpeed: newActor.movementSpeed,
          speechText: '',
          showSpeechBubble: false,
        };
      });
      setSelectedBoneId(null);
      setCharacterSelected(true);
      setStudioMode('stage');
      notify(`"${shortName}" ditambahkan ke panggung!`);
    },
    [characters, project, pushHistory, notify]
  );

  const handleRemoveActor = useCallback(
    (instanceId: string) => {
      pushHistory(project);
      setProject((curr) => {
        const synced = syncActiveActor(curr);
        const list = synced.actors ?? [];
        if (list.length <= 1) return curr;
        const remaining = list.filter((a) => a.instanceId !== instanceId);
        const nextActive =
          synced.activeActorId === instanceId
            ? remaining[0]
            : remaining.find((a) => a.instanceId === synced.activeActorId) ?? remaining[0];
        return {
          ...synced,
          actors: remaining,
          activeActorId: nextActive.instanceId,
          activeCharacterId: nextActive.characterId,
          transform: { ...nextActive.transform },
          facing: nextActive.facing,
          pose: clonePose(nextActive.pose),
          expression: nextActive.expression,
          movement: nextActive.movement,
          movementSpeed: nextActive.movementSpeed,
          speechText: nextActive.speechText,
          showSpeechBubble: nextActive.showSpeechBubble,
        };
      });
    },
    [project, pushHistory]
  );

  const cancelStoryTimers = useCallback(() => {
    if (storyTimerRef.current !== null) {
      window.clearTimeout(storyTimerRef.current);
      storyTimerRef.current = null;
    }
    if (storyMoveRafRef.current !== null) {
      window.cancelAnimationFrame(storyMoveRafRef.current);
      storyMoveRafRef.current = null;
    }
    storyStepStartRef.current = null;
  }, []);

  const runStoryTween = useCallback(() => {
    if (storyMoveRafRef.current !== null) {
      window.cancelAnimationFrame(storyMoveRafRef.current);
      storyMoveRafRef.current = null;
    }
    if (storyTweensRef.current.length === 0) return;
    let last = performance.now();
    const tick = (now: number) => {
      const tweens = storyTweensRef.current;
      if (tweens.length === 0) {
        storyMoveRafRef.current = null;
        return;
      }
      const dt = Math.min(80, Math.max(0, now - last));
      last = now;
      const updates = new Map<
        string,
        { x: number; done: boolean; endFacing?: 1 | -1; endMovement?: MovementId }
      >();
      const remaining: typeof tweens = [];
      for (const meta of tweens) {
        meta.elapsedMs = Math.min(meta.durationMs, meta.elapsedMs + dt);
        const rawT = Math.min(1, meta.elapsedMs / Math.max(1, meta.durationMs));
        const eased = applyEasing(rawT, meta.easing ?? 'power2.out');
        const nx = Number((meta.fromX + (meta.toX - meta.fromX) * eased).toFixed(1));
        const done = rawT >= 1;
        updates.set(meta.actorInstanceId, {
          x: nx,
          done,
          endFacing: meta.endFacing,
          endMovement: meta.endMovement,
        });
        if (!done) remaining.push(meta);
      }
      storyTweensRef.current = remaining;
      setProject((curr) => {
        const activeUpdate = curr.activeActorId
          ? updates.get(curr.activeActorId)
          : undefined;
        const activeIsRidingOrSitting = curr.activeActorId
          ? curr.props.some(
              (p) =>
                p.attachedToActorId === curr.activeActorId &&
                (p.attachMode === 'ride' || p.attachMode === 'sit')
            )
          : false;
        const mappedList = (curr.actors ?? []).map((a) => {
          const upd = updates.get(a.instanceId);
          if (!upd) return a;
          const isRidingOrSitting = curr.props.some(
            (p) =>
              p.attachedToActorId === a.instanceId &&
              (p.attachMode === 'ride' || p.attachMode === 'sit')
          );
          const finishMovement: MovementId =
            upd.endMovement ?? (isRidingOrSitting ? 'sit' : 'idle');
          return {
            ...a,
            transform: { ...a.transform, x: upd.x },
            facing: upd.done && upd.endFacing ? upd.endFacing : a.facing,
            movement: upd.done ? finishMovement : a.movement,
          };
        });
        const list =
          remaining.length === 0
            ? deOverlapStageActors(mappedList, curr.props, curr.activeActorId)
            : mappedList;
        const nextActive = list.find((a) => a.instanceId === curr.activeActorId);
        return {
          ...curr,
          actors: list,
          transform: nextActive
            ? { ...curr.transform, x: nextActive.transform.x }
            : activeUpdate
            ? { ...curr.transform, x: activeUpdate.x }
            : curr.transform,
          facing:
            activeUpdate && activeUpdate.done && activeUpdate.endFacing
              ? activeUpdate.endFacing
              : curr.facing,
          movement:
            activeUpdate && activeUpdate.done
              ? activeUpdate.endMovement ??
                (activeIsRidingOrSitting ? 'sit' : 'idle')
              : curr.movement,
        };
      });
      if (remaining.length > 0) {
        storyMoveRafRef.current = window.requestAnimationFrame(tick);
      } else {
        storyMoveRafRef.current = null;
      }
    };
    storyMoveRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      cancelStoryTimers();
      stopFullTrack();
    };
  }, [cancelStoryTimers]);

  useEffect(() => {
    if (!isPlaying && !exportRef.current) {
      stopFullTrack();
    }
  }, [isPlaying]);

  const stopAllStorySpeaking = useCallback(() => {
    storySpeechPendingRef.current = false;
    storySpeechStartedRef.current = false;
    stopCharacterSpeech();
    setMoodMusicDucking(false);
    stopMoodMusic(0.35);
    setProject((curr) => {
      const synced = syncActiveActor(curr);
      const list = (synced.actors ?? []).map((a) => ({
        ...a,
        showSpeechBubble: false,
        isTalking: false,
        expression: a.expression === 'talking' ? ('neutral' as ExpressionId) : a.expression,
        movement: TRANSIT_MOVEMENTS.has(a.movement)
          ? ('idle' as MovementId)
          : a.movement,
      }));
      const activeId = synced.activeActorId ?? list[0]?.instanceId;
      const active = list.find((a) => a.instanceId === activeId);
      return {
        ...synced,
        actors: list,
        showSpeechBubble: false,
        expression: active
          ? active.expression
          : synced.expression === 'talking'
          ? 'neutral'
          : synced.expression,
        movement: active
          ? active.movement
          : TRANSIT_MOVEMENTS.has(synced.movement)
          ? 'idle'
          : synced.movement,
      };
    });
  }, []);

  const executeStoryStep = useCallback(
    (index: number) => {
      const steps = storyStepsRef.current;
      const step = steps[index];
      if (!step) {
        cancelStoryTimers();
        stopAllStorySpeaking();
        setIsStoryPlaying(false);
        setStoryStepIndex(-1);
        return;
      }

      if (storyMoveRafRef.current !== null) {
        window.cancelAnimationFrame(storyMoveRafRef.current);
        storyMoveRafRef.current = null;
      }
      storyTweensRef.current = [];
      storyRemainingMsRef.current = null;
      storyStepStartRef.current = null;
      storySpeechStartedRef.current = false;
      setIsPlaying(false);
      setStudioMode('stage');

      const tweensBox: {
        list: Array<{
          actorInstanceId: string;
          fromX: number;
          toX: number;
          durationMs: number;
          easing?: EasingType;
          endFacing?: 1 | -1;
          endMovement?: MovementId;
        }>;
      } = { list: [] };

      const makeSpawnActor = (
        charId: string,
        existing: StageActor[],
        propsList: StageProp[],
        preferredSide?: 'left' | 'right'
      ): { actor: StageActor; adjustedExisting: StageActor[] } => {
        const char = storyCharactersRef.current.find((c) => c.id === charId);
        const label = char ? getShortCharName(char.name) : 'Karakter';
        const { spawnX, adjustedExisting } = pickFreeSpawnAndRebalanceActors(
          existing,
          propsList,
          preferredSide
        );
        return {
          actor: {
            instanceId: `actor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            characterId: charId,
            label,
            transform: { x: spawnX, y: DEFAULT_TRANSFORM.y, scale: 1, rotation: 0 },
            facing: spawnX > 0 ? -1 : 1,
            pose: createZeroPose(),
            expression: 'neutral',
            movement: 'idle',
            movementSpeed: 1,
            speechText: '',
            showSpeechBubble: false,
          },
          adjustedExisting,
        };
      };

      const listenerShockBox = { fired: false };
      const transformFxBox: {
        list: Array<{ spec: TransformEffectSpec; x: number; y: number }>;
      } = { list: [] };

      if (step.action === 'music') {
        storySpeechPendingRef.current = false;
        storySpeechStartedRef.current = false;
        setMoodMusicDucking(false);
        if (step.musicMood === 'kaget') {
          stageRef.current?.triggerImpact('shock');
          stageRef.current?.triggerListenerShock();
        }
        if (bgmEnabledRef.current) {
          playMoodMusic(step.musicMood ?? 'mati', bgmVolumeRef.current);
        } else {
          stopMoodMusic(0.25);
        }
        return;
      }

      if (step.action === 'weather') {
        storySpeechPendingRef.current = false;
        storySpeechStartedRef.current = false;
        const nextWeather: WeatherId = step.weatherPreset ?? 'cerah';
        setStageOptions((prev) => ({ ...prev, weather: nextWeather }));
        return;
      }

      // flushSync: hitung tujuan perpindahan SEKARANG, sebelum tweensBox dicek di bawah
      flushSync(() => setProject((curr) => {
        const synced = syncActiveActor(curr);
        let list = [...(synced.actors ?? [])];

        const bgChanged =
          Boolean(step.backgroundPreset) &&
          step.backgroundPreset !== synced.background.preset;
        const nextBackground = step.backgroundPreset
          ? { ...synced.background, preset: step.backgroundPreset }
          : synced.background;
        // Saat ganti latar, bersihkan properti lepas/parkir yang tidak dipegang atau dinaiki karakter
        let nextProps = bgChanged
          ? synced.props.filter((p) => Boolean(p.attachedToActorId))
          : synced.props;

        if (step.action === 'background') {
          if (list.length === 0 && step.targetCharacterId && step.actorCharacterId) {
            const spawnedActor = makeSpawnActor(step.actorCharacterId, list, nextProps, 'left');
            const spawnedTarget = makeSpawnActor(
              step.targetCharacterId,
              [spawnedActor.actor],
              nextProps,
              'right'
            );
            list = [spawnedActor.actor, spawnedTarget.actor];
          }
          return {
            ...synced,
            background: nextBackground,
            props: nextProps,
            actors: list,
          };
        }

        // Kembalikan gerak transien, tetapi pertahankan emosi reaksi pendengar saat percakapan berlangsung
        const preserveReactionExpression =
          step.action === 'talk' || step.action === 'face' || step.action === 'expression';
        list = list.map((a) => resetTransientState(a, { preserveReactionExpression }));

        // Auto-spawn acting character if missing (for transform-back, also match actor by originalCharacterId)
        const hadActorsBefore = list.length > 0;
        const findActorIdxByCharId = (charId: string): number => {
          const direct = list.findIndex((a) => a.characterId === charId);
          if (direct >= 0) return direct;
          if (step.action === 'transform') {
            return list.findIndex((a) => a.originalCharacterId === charId);
          }
          return -1;
        };
        let actorIdx = findActorIdxByCharId(step.actorCharacterId);
        let actorWasSpawned = false;
        if (actorIdx === -1) {
          let inferredSide = step.enterFrom;
          if (!inferredSide && hadActorsBefore) {
            const avgX =
              list.reduce((sum, a) => sum + a.transform.x, 0) / list.length;
            inferredSide = avgX >= 0 ? 'left' : 'right';
          }
          const spawned = makeSpawnActor(step.actorCharacterId, list, nextProps, inferredSide);
          list = [...spawned.adjustedExisting, spawned.actor];
          actorIdx = list.length - 1;
          actorWasSpawned = true;
        }

        // Auto-spawn target character only for explicit spatial actions (skip 'transform' & 'talk' so mentioned/upcoming names never pop onto stage!)
        let targetIdx = -1;
        let targetWasSpawned = false;
        const canAutoSpawnTarget =
          step.action !== 'transform' && step.action !== 'talk';
        if (
          canAutoSpawnTarget &&
          step.targetCharacterId &&
          step.targetCharacterId !== step.actorCharacterId
        ) {
          targetIdx = list.findIndex((a) => a.characterId === step.targetCharacterId);
          if (targetIdx === -1) {
            const spawnedTarget = makeSpawnActor(step.targetCharacterId, list, nextProps);
            list = [...spawnedTarget.adjustedExisting, spawnedTarget.actor];
            targetIdx = list.length - 1;
            targetWasSpawned = true;
          }
        }

        // Auto-spawn co-actors for simultaneous group actions (e.g. "Budi dan Siti berlari bareng")
        const spawnedCoActorIds = new Set<string>();
        const coActorIndices: number[] = [];
        if (step.extraActorCharacterIds && step.extraActorCharacterIds.length > 0) {
          for (const extraCharId of step.extraActorCharacterIds) {
            if (extraCharId === step.actorCharacterId) continue;
            if (step.targetCharacterId && extraCharId === step.targetCharacterId) continue;
            let exIdx = list.findIndex((a) => a.characterId === extraCharId);
            if (exIdx === -1) {
              const spawnedEx = makeSpawnActor(extraCharId, list, nextProps, step.enterFrom);
              list = [...spawnedEx.adjustedExisting, spawnedEx.actor];
              exIdx = list.length - 1;
              spawnedCoActorIds.add(spawnedEx.actor.instanceId);
            }
            if (!coActorIndices.includes(exIdx)) {
              coActorIndices.push(exIdx);
            }
          }
        }

        // Refresh actorIdx/targetIdx after any spawns
        actorIdx = findActorIdxByCharId(step.actorCharacterId);
        if (
          step.action !== 'transform' &&
          step.targetCharacterId &&
          step.targetCharacterId !== step.actorCharacterId
        ) {
          targetIdx = list.findIndex((a) => a.characterId === step.targetCharacterId);
        }

        // Build full set of acting indices when groupAction or extraActorCharacterIds are present
        const actingIndexSet = new Set<number>([actorIdx, ...coActorIndices]);
        if (step.groupAction) {
          for (let i = 0; i < list.length; i += 1) {
            if (i === targetIdx) continue;
            actingIndexSet.add(i);
          }
        }
        const actingIndices = Array.from(actingIndexSet).filter((i) => i >= 0 && i < list.length);
        const isMultiActorStep = actingIndices.length >= 2;

        // Bila beberapa tokoh muncul pertama kali secara serentak dari panggung kosong, tata simetris di tengah
        if (!hadActorsBefore && isMultiActorStep) {
          const placed = spreadActorsEvenly(
            actingIndices.map((i) => list[i]),
            nextProps,
            0,
            STAGE_WORLD_HALF
          );
          const placedById = new Map(placed.map((a) => [a.instanceId, a]));
          list = list.map((a) => placedById.get(a.instanceId) ?? a);
        }

        const actor = { ...list[actorIdx], transform: { ...list[actorIdx].transform } };
        const target =
          targetIdx >= 0
            ? { ...list[targetIdx], transform: { ...list[targetIdx].transform } }
            : null;
        const otherActor = target ?? list.find((_, idx) => idx !== actorIdx) ?? null;
        const otherActors = list.filter((_, idx) => idx !== actorIdx);
        const nonActingActors = list.filter((_, idx) => !actingIndexSet.has(idx));
        const actingActorsSnapshot = actingIndices.map((i) => ({
          ...list[i],
          transform: { ...list[i].transform },
        }));

        const wantsSideEntrance =
          actorWasSpawned &&
          step.action !== 'prop-use' &&
          step.action !== 'prop-leave' &&
          (hadActorsBefore ||
            Boolean(step.enterFrom) ||
            (step.action === 'action' &&
              Boolean(step.movement && TRANSIT_MOVEMENTS.has(step.movement))) ||
            /\b(datang|tiba|masuk|muncul|nyusul|menyusul)\b/i.test(step.rawText ?? ''));

        const entryMovement = wantsSideEntrance
          ? inferNaturalEntryMovement(step)
          : null;

        const pushGroupMoveTweens = (params: {
          mode: 'left' | 'right' | 'center' | 'travel' | 'approach' | 'away';
          mov: MovementId;
          travelDist: number;
          durationMs: number;
          preferredDir?: 1 | -1;
          endFacingToTarget?: boolean;
          easing?: EasingType;
        }) => {
          const formation = computeGroupFormationTargets({
            actingActors: actingActorsSnapshot,
            staticActors: nonActingActors,
            props: nextProps,
            mode: params.mode,
            travelDist: params.travelDist,
            preferredDir: params.preferredDir ?? actor.facing,
            targetActor: target,
            maxBound: STAGE_WORLD_HALF,
          });
          for (const idx of actingIndices) {
            const member = { ...list[idx], transform: { ...list[idx].transform } };
            const toX = formation.targetXs.get(member.instanceId) ?? member.transform.x;
            const endFacing: 1 | -1 =
              params.endFacingToTarget && target
                ? target.transform.x >= toX
                  ? 1
                  : -1
                : formation.facing;
            member.facing = Math.abs(toX - member.transform.x) > 8 ? (toX >= member.transform.x ? 1 : -1) : endFacing;
            member.movement = Math.abs(toX - member.transform.x) > 8 ? params.mov : 'idle';
            if (step.expression) member.expression = step.expression;
            list[idx] = member;
            if (member.instanceId === actor.instanceId) {
              actor.facing = member.facing;
              actor.movement = member.movement;
              if (step.expression) actor.expression = step.expression;
            }
            if (Math.abs(toX - member.transform.x) > 8) {
              tweensBox.list.push({
                actorInstanceId: member.instanceId,
                fromX: member.transform.x,
                toX,
                endFacing,
                endMovement: 'idle',
                easing: params.easing,
                durationMs: params.durationMs,
              });
            }
          }
          if (params.endFacingToTarget && target && targetIdx >= 0) {
            target.facing = formation.facing === 1 ? -1 : 1;
            list[targetIdx] = target;
          }
        };

        if (step.action === 'prop-use' && step.propId) {
          const meta = getBuiltinPropMeta(step.propId);
          if (meta) {
            const mode = step.propAction ?? meta.defaultMode;
            if (mode === 'ride' || mode === 'sit') {
              // Reuse existing prop of same type if attached to this actor or free
              let targetProp =
                nextProps.find(
                  (p) =>
                    p.kind === 'builtin' &&
                    p.builtinId === meta.id &&
                    p.attachedToActorId === actor.instanceId
                ) ??
                nextProps.find(
                  (p) =>
                    p.kind === 'builtin' &&
                    p.builtinId === meta.id &&
                    !p.attachedToActorId
                );
              if (!targetProp) {
                targetProp = {
                  id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  name: meta.label,
                  kind: 'builtin',
                  builtinId: meta.id,
                  x: actor.transform.x,
                  y: 192 - meta.groundOffsetY * meta.defaultScale,
                  scale: meta.defaultScale,
                  rotation: 0,
                  layer: meta.defaultLayer,
                  flipX: false,
                };
                nextProps = [...nextProps, targetProp];
              }
              const targetPropId = targetProp.id;
              nextProps = nextProps.map((p) => {
                if (p.id === targetPropId) {
                  return {
                    ...p,
                    attachedToActorId: actor.instanceId,
                    attachMode: mode,
                    layer: meta.defaultLayer,
                    flipX: false,
                  };
                }
                // Detach any previous ride/sit prop from this same actor
                if (
                  p.attachedToActorId === actor.instanceId &&
                  (p.attachMode === 'ride' || p.attachMode === 'sit')
                ) {
                  return { ...p, attachedToActorId: undefined, attachMode: undefined };
                }
                return p;
              });

              actor.transform = {
                ...actor.transform,
                y: DEFAULT_TRANSFORM.y + (meta.seatOffset?.y ?? 4),
              };
              actor.movement = 'sit';
              if (step.expression) actor.expression = step.expression;

              if (mode === 'ride') {
                const moveDirText = step.rawText ?? '';
                const wantsDriveLeft = /\b(ke kiri|geser kiri)\b/i.test(moveDirText);
                const wantsDriveRight = /\b(ke kanan|geser kanan)\b/i.test(moveDirText);
                if (!actorWasSpawned && (wantsDriveLeft || wantsDriveRight) && !step.enterFrom) {
                  const dir: 1 | -1 = wantsDriveRight ? 1 : -1;
                  const fromX = actor.transform.x;
                  const endX = resolveNonOverlappingPosition(
                    fromX + dir * 360,
                    actor,
                    otherActors,
                    nextProps,
                    STAGE_WORLD_HALF
                  );
                  actor.facing = dir;
                  tweensBox.list.push({
                    actorInstanceId: actor.instanceId,
                    fromX,
                    toX: endX,
                    durationMs: Math.max(
                      420,
                      Math.min(2200, step.durationSec * 920) / storySpeedRef.current
                    ),
                  });
                } else {
                  let side: 'left' | 'right' = step.enterFrom ?? 'left';
                  if (!step.enterFrom && otherActor) {
                    side = otherActor.transform.x >= 0 ? 'left' : 'right';
                  }
                  const rideGap = otherActor
                    ? Math.max(210, getRequiredActorGap(actor, otherActor, nextProps) + 12)
                    : 210;
                  const rawEndX = otherActor
                    ? otherActor.transform.x + (side === 'left' ? -rideGap : rideGap)
                    : side === 'left'
                    ? -40
                    : 40;
                  const endX = resolveNonOverlappingPosition(
                    rawEndX,
                    actor,
                    otherActors,
                    nextProps,
                    STAGE_WORLD_HALF
                  );
                  const rideDist = !hadActorsBefore ? 740 : 540;
                  const startX = Math.max(
                    -STAGE_WORLD_HALF,
                    Math.min(
                      STAGE_WORLD_HALF,
                      side === 'left' ? endX - rideDist : endX + rideDist
                    )
                  );
                  actor.facing = endX >= startX ? 1 : -1;
                  actor.transform = { ...actor.transform, x: startX };
                  tweensBox.list.push({
                    actorInstanceId: actor.instanceId,
                    fromX: startX,
                    toX: endX,
                    endFacing: otherActor
                      ? otherActor.transform.x >= endX
                        ? 1
                        : -1
                      : actor.facing,
                    durationMs: Math.max(
                      480,
                      Math.min(2400, step.durationSec * 950) / storySpeedRef.current
                    ),
                  });
                }
              } else {
                const seatSafeX = resolveNonOverlappingPosition(
                  targetProp.x,
                  actor,
                  otherActors,
                  nextProps,
                  STAGE_WORLD_HALF,
                  140
                );
                actor.transform = { ...actor.transform, x: seatSafeX };
              }
            } else if (mode === 'hold') {
              const existing = nextProps.find(
                (p) =>
                  p.kind === 'builtin' &&
                  p.builtinId === meta.id &&
                  p.attachedToActorId === actor.instanceId
              );
              const nextText = step.propText ?? meta.defaultText;
              if (existing) {
                nextProps = nextProps.map((p) =>
                  p.id === existing.id
                    ? { ...p, text: nextText, attachMode: 'hold', flipX: false }
                    : p
                );
              } else {
                const newProp: StageProp = {
                  id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  name: meta.label,
                  kind: 'builtin',
                  builtinId: meta.id,
                  text: nextText,
                  x: actor.transform.x,
                  y: 120,
                  scale: meta.defaultScale,
                  rotation: 0,
                  layer: meta.defaultLayer,
                  flipX: false,
                  attachedToActorId: actor.instanceId,
                  attachMode: 'hold',
                };
                nextProps = [
                  ...nextProps.map((p) =>
                    p.attachedToActorId === actor.instanceId && p.attachMode === 'hold'
                      ? { ...p, attachedToActorId: undefined, attachMode: undefined }
                      : p
                  ),
                  newProp,
                ];
              }
              if (step.expression) actor.expression = step.expression;
              if (step.movement) actor.movement = step.movement;
            } else {
              const newProp: StageProp = {
                id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: meta.label,
                kind: 'builtin',
                builtinId: meta.id,
                text: step.propText ?? meta.defaultText,
                x: Math.max(
                  -STAGE_WORLD_HALF,
                  Math.min(STAGE_WORLD_HALF, actor.transform.x + actor.facing * 140)
                ),
                y: 192 - meta.groundOffsetY * meta.defaultScale,
                scale: meta.defaultScale,
                rotation: 0,
                layer: meta.defaultLayer,
                flipX: false,
              };
              nextProps = [...nextProps, newProp];
            }
          }
        } else if (step.action === 'prop-leave') {
          let leftRideOrSit = false;
          nextProps = nextProps.map((p) => {
            if (p.attachedToActorId !== actor.instanceId) return p;
            if (step.propId && p.builtinId !== step.propId) return p;
            const meta = getBuiltinPropMeta(p.builtinId);
            const safeScale = Number.isFinite(p.scale) && p.scale > 0.05 ? p.scale : 1;
            const groundOff = meta?.groundOffsetY ?? 40;
            const seatX = meta?.seatOffset?.x ?? 0;
            if (p.attachMode === 'ride' || p.attachMode === 'sit') {
              leftRideOrSit = true;
            }
            return {
              ...p,
              attachedToActorId: undefined,
              attachMode: undefined,
              x:
                p.attachMode === 'hold'
                  ? Math.max(
                      -STAGE_WORLD_HALF,
                      Math.min(STAGE_WORLD_HALF, actor.transform.x + actor.facing * 72)
                    )
                  : actor.transform.x - seatX * safeScale * actor.facing,
              y: 192 - groundOff * safeScale,
              flipX: actor.facing === -1,
            };
          });
          if (leftRideOrSit) {
            const stepSide = actor.facing === 1 ? -145 : 145;
            const stepOffX = resolveNonOverlappingPosition(
              actor.transform.x + stepSide,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            actor.transform = {
              ...actor.transform,
              x: stepOffX,
              y: DEFAULT_TRANSFORM.y,
            };
            actor.movement = 'idle';
          }
          if (step.expression) actor.expression = step.expression;
        } else if (step.action === 'approach' && target) {
          if (isMultiActorStep && !wantsSideEntrance) {
            const approachMov =
              step.movement && TRANSIT_MOVEMENTS.has(step.movement)
                ? step.movement
                : inferNaturalEntryMovement(step);
            if (step.movement === 'stop') {
              for (const idx of actingIndices) {
                list[idx] = {
                  ...list[idx],
                  movement: 'idle',
                  ...(step.expression ? { expression: step.expression } : {}),
                };
              }
              actor.movement = 'idle';
            } else {
              pushGroupMoveTweens({
                mode: 'approach',
                mov: approachMov,
                travelDist: 280,
                endFacingToTarget: true,
                durationMs: Math.max(
                  260,
                  Math.min(1800, step.durationSec * 820) / storySpeedRef.current
                ),
              });
            }
          } else if (targetWasSpawned && !actorWasSpawned) {
            // Target baru muncul berjalan/berlari masuk dari pinggir layar ke ruang kosong di dekat actor
            const enterSide: 1 | -1 = actor.transform.x <= 0 ? 1 : -1;
            const targetOtherActors = list.filter((_, idx) => idx !== targetIdx);
            const desiredApproachGap = Math.max(
              186,
              getRequiredActorGap(actor, target, nextProps) + 4
            );
            const endX = resolveNonOverlappingPosition(
              actor.transform.x + enterSide * desiredApproachGap,
              target,
              targetOtherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            const startX = Math.max(
              -STAGE_WORLD_HALF - 120,
              Math.min(STAGE_WORLD_HALF + 120, endX + enterSide * 520)
            );
            const targetEntryMov = inferNaturalEntryMovement(step);
            const fastTargetEntry = isFastTransitMovement(targetEntryMov);
            actor.facing = endX >= actor.transform.x ? 1 : -1;
            actor.movement = 'idle';
            if (step.expression) actor.expression = step.expression;
            target.transform.x = startX;
            target.facing = endX >= startX ? 1 : -1;
            target.movement = targetEntryMov;
            tweensBox.list.push({
              actorInstanceId: target.instanceId,
              fromX: startX,
              toX: endX,
              endFacing: actor.transform.x >= endX ? 1 : -1,
              endMovement: 'idle',
              durationMs: Math.max(
                360,
                Math.min(fastTargetEntry ? 1100 : 1800, step.durationSec * (fastTargetEntry ? 720 : 820)) /
                  storySpeedRef.current
              ),
            });
            list[targetIdx] = target;
          } else {
            const side = actor.transform.x <= target.transform.x ? -1 : 1;
            const desiredApproachGap = Math.max(
              184,
              getRequiredActorGap(actor, target, nextProps) + 4
            );
            const desiredX = resolveNonOverlappingPosition(
              target.transform.x + side * desiredApproachGap,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            const dir: 1 | -1 = target.transform.x >= desiredX ? 1 : -1;
            actor.facing = dir;
            target.facing = dir === 1 ? -1 : 1;
            if (step.expression) actor.expression = step.expression;
            if (step.movement === 'stop') {
              actor.movement = 'idle';
            } else if (wantsSideEntrance) {
              actor.transform = { ...actor.transform, x: desiredX };
            } else {
              const approachMov =
                step.movement && TRANSIT_MOVEMENTS.has(step.movement)
                  ? step.movement
                  : inferNaturalEntryMovement(step);
              actor.movement = approachMov;
              if (Math.abs(desiredX - actor.transform.x) > 8) {
                tweensBox.list.push({
                  actorInstanceId: actor.instanceId,
                  fromX: actor.transform.x,
                  toX: desiredX,
                  endFacing: dir,
                  endMovement: 'idle',
                  durationMs: Math.max(
                    220,
                    Math.min(1800, step.durationSec * 820) / storySpeedRef.current
                  ),
                });
              } else {
                actor.movement = 'idle';
              }
            }
            list[targetIdx] = target;
          }
        } else if (step.action === 'away' && target) {
          const awayMov: MovementId =
            step.movement && TRANSIT_MOVEMENTS.has(step.movement)
              ? step.movement
              : 'walk';
          const awayDist = isFastTransitMovement(awayMov) ? 320 : 240;
          if (isMultiActorStep) {
            pushGroupMoveTweens({
              mode: 'away',
              mov: awayMov,
              travelDist: awayDist,
              durationMs: Math.max(
                240,
                Math.min(1600, step.durationSec * 800) / storySpeedRef.current
              ),
            });
          } else {
            const awayDir: 1 | -1 = actor.transform.x <= target.transform.x ? -1 : 1;
            const desiredX = resolveNonOverlappingPosition(
              actor.transform.x + awayDir * awayDist,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            actor.facing = awayDir;
            actor.movement = awayMov;
            if (step.expression) actor.expression = step.expression;
            if (Math.abs(desiredX - actor.transform.x) > 8) {
              tweensBox.list.push({
                actorInstanceId: actor.instanceId,
                fromX: actor.transform.x,
                toX: desiredX,
                endMovement: 'idle',
                durationMs: Math.max(
                  240,
                  Math.min(1600, step.durationSec * 800) / storySpeedRef.current
                ),
              });
            } else {
              actor.movement = 'idle';
            }
          }
        } else if (step.action === 'face' && target) {
          if (isMultiActorStep) {
            for (const idx of actingIndices) {
              const member = list[idx];
              const mDir: 1 | -1 = target.transform.x >= member.transform.x ? 1 : -1;
              list[idx] = {
                ...member,
                facing: mDir,
                movement: 'idle',
                ...(step.expression ? { expression: step.expression } : {}),
              };
            }
            const firstDir: 1 | -1 = target.transform.x >= actor.transform.x ? 1 : -1;
            actor.facing = firstDir;
            actor.movement = 'idle';
            if (step.expression) actor.expression = step.expression;
            target.facing = firstDir === 1 ? -1 : 1;
            list[targetIdx] = target;
          } else {
            const dir: 1 | -1 = target.transform.x >= actor.transform.x ? 1 : -1;
            actor.facing = dir;
            target.facing = dir === 1 ? -1 : 1;
            if (step.expression) actor.expression = step.expression;
            actor.movement = 'idle';
            list[targetIdx] = target;
          }
        } else if (step.action === 'move-left') {
          const mov = step.movement ?? 'walk';
          const moveDist = isFastTransitMovement(mov) ? 390 : 300;
          if (isMultiActorStep) {
            pushGroupMoveTweens({
              mode: 'left',
              mov,
              travelDist: moveDist,
              preferredDir: -1,
              durationMs: Math.max(
                260,
                Math.min(1700, step.durationSec * 820) / storySpeedRef.current
              ),
            });
          } else {
            const desiredX = resolveNonOverlappingPosition(
              actor.transform.x - moveDist,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            actor.facing = -1;
            actor.movement = mov;
            if (Math.abs(desiredX - actor.transform.x) > 8) {
              tweensBox.list.push({
                actorInstanceId: actor.instanceId,
                fromX: actor.transform.x,
                toX: desiredX,
                endMovement: 'idle',
                durationMs: Math.max(
                  260,
                  Math.min(1700, step.durationSec * 820) / storySpeedRef.current
                ),
              });
            } else {
              actor.movement = 'idle';
            }
          }
        } else if (step.action === 'move-right') {
          const mov = step.movement ?? 'walk';
          const moveDist = isFastTransitMovement(mov) ? 390 : 300;
          if (isMultiActorStep) {
            pushGroupMoveTweens({
              mode: 'right',
              mov,
              travelDist: moveDist,
              preferredDir: 1,
              durationMs: Math.max(
                260,
                Math.min(1700, step.durationSec * 820) / storySpeedRef.current
              ),
            });
          } else {
            const desiredX = resolveNonOverlappingPosition(
              actor.transform.x + moveDist,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            actor.facing = 1;
            actor.movement = mov;
            if (Math.abs(desiredX - actor.transform.x) > 8) {
              tweensBox.list.push({
                actorInstanceId: actor.instanceId,
                fromX: actor.transform.x,
                toX: desiredX,
                endMovement: 'idle',
                durationMs: Math.max(
                  260,
                  Math.min(1700, step.durationSec * 820) / storySpeedRef.current
                ),
              });
            } else {
              actor.movement = 'idle';
            }
          }
        } else if (step.action === 'center') {
          const mov = step.movement ?? 'walk';
          if (isMultiActorStep) {
            pushGroupMoveTweens({
              mode: 'center',
              mov,
              travelDist: 300,
              durationMs: Math.max(
                260,
                Math.min(1700, step.durationSec * 820) / storySpeedRef.current
              ),
            });
          } else {
            const desiredX = resolveNonOverlappingPosition(
              0,
              actor,
              otherActors,
              nextProps,
              STAGE_WORLD_HALF
            );
            actor.facing = desiredX >= actor.transform.x ? 1 : -1;
            actor.movement = mov;
            if (Math.abs(desiredX - actor.transform.x) > 8) {
              tweensBox.list.push({
                actorInstanceId: actor.instanceId,
                fromX: actor.transform.x,
                toX: desiredX,
                endMovement: 'idle',
                durationMs: Math.max(
                  260,
                  Math.min(1700, step.durationSec * 820) / storySpeedRef.current
                ),
              });
            } else {
              actor.movement = 'idle';
            }
          }
        } else if (step.action === 'talk') {
          setMoodMusicDucking(true);
          if (otherActor) {
            const dir: 1 | -1 = otherActor.transform.x >= actor.transform.x ? 1 : -1;
            actor.facing = dir;
            if (target && targetIdx >= 0) {
              target.facing = dir === 1 ? -1 : 1;
              list[targetIdx] = target;
            }
          }
          actor.movement = step.movement ?? (actor.movement === 'sit' ? 'sit' : 'idle');
          actor.expression = step.expression ?? 'talking';
          actor.isTalking = true;
          actor.speechText = step.dialogue ?? 'Halo!';
          actor.showSpeechBubble = true;
          // Reaksi otomatis pendengar: semua karakter lain menoleh ke pembicara,
          // memakai postur mendengarkan yang hidup, dan ikut kaget ringan bila pembicara berteriak.
          const isShoutLine =
            actor.expression === 'angry' ||
            actor.expression === 'surprised' ||
            /!/.test(actor.speechText);
          let hasListeningReaction = false;
          for (let i = 0; i < list.length; i += 1) {
            if (i === actorIdx) continue;
            const listener = list[i];
            if (
              listener.movement === 'sleep' ||
              listener.movement === 'dead' ||
              listener.movement === 'lie_down'
            ) {
              continue;
            }
            const nextFacing: 1 | -1 =
              actor.transform.x >= listener.transform.x ? 1 : -1;
            const shouldSurprise =
              isShoutLine &&
              (listener.expression === 'neutral' ||
                listener.expression === 'smile' ||
                listener.expression === 'happy' ||
                listener.expression === 'talking');
            if (shouldSurprise) hasListeningReaction = true;
            list[i] = {
              ...listener,
              facing: nextFacing,
              movement: listener.movement === 'idle' ? ('listen' as MovementId) : listener.movement,
              expression: shouldSurprise ? ('surprised' as ExpressionId) : listener.expression,
            };
          }
          if (isShoutLine && hasListeningReaction) {
            listenerShockBox.fired = true;
          }
          if (step.audioDataUrl) {
            storySpeechPendingRef.current = true;
            storySpeechStartedRef.current = false;
            playClip(
              step.audioDataUrl,
              voiceEffectsRef.current[actor.characterId],
              voiceEnabledRef.current,
              storySpeedRef.current,
              voiceTuningRef.current[actor.characterId],
              () => {
                storySpeechPendingRef.current = false;
              },
              () => {
                storySpeechStartedRef.current = true;
              }
            );
          } else if (!exportRef.current && voiceEnabledRef.current) {
            storySpeechPendingRef.current = true;
            storySpeechStartedRef.current = false;
            speakCharacterLine(
              actor.speechText,
              actor.characterId,
              actor.label,
              voiceEnabledRef.current,
              () => {
                storySpeechPendingRef.current = false;
              },
              ttsVoicesRef.current[actor.characterId],
              storySpeedRef.current,
              voiceTuningRef.current[actor.characterId],
              () => {
                storySpeechStartedRef.current = true;
              }
            );
          } else {
            storySpeechPendingRef.current = false;
            storySpeechStartedRef.current = false;
          }
        } else if (step.action === 'action') {
          storySpeechPendingRef.current = false;
          storySpeechStartedRef.current = false;
          setMoodMusicDucking(false);
          const groupMov = step.movement ?? 'idle';
          const travels = TRANSIT_MOVEMENTS.has(groupMov);
          if (isMultiActorStep) {
            for (const idx of actingIndices) {
              list[idx] = {
                ...list[idx],
                movement: groupMov,
                ...(step.expression ? { expression: step.expression } : {}),
              };
            }
            actor.movement = groupMov;
            if (step.expression) actor.expression = step.expression;
            if (!wantsSideEntrance && travels && !/di ?tempat/i.test(step.rawText ?? '')) {
              const travelStep = isFastTransitMovement(groupMov) ? 310 : 230;
              pushGroupMoveTweens({
                mode: 'travel',
                mov: groupMov,
                travelDist: travelStep,
                preferredDir: actor.facing,
                durationMs: Math.max(
                  260,
                  Math.min(1600, step.durationSec * 820) / storySpeedRef.current
                ),
              });
            }
          } else {
            actor.movement = groupMov;
            if (step.expression) actor.expression = step.expression;
            // Jalan/lari tanpa tujuan: melangkah jauh menyusuri latar panoramik, kecuali "di tempat" atau baru masuk dari samping
            if (!wantsSideEntrance && travels && !/di ?tempat/i.test(step.rawText ?? '')) {
              const fromX = actor.transform.x;
              const travelStep = isFastTransitMovement(actor.movement) ? 310 : 230;
              let toX = resolveNonOverlappingPosition(
                fromX + actor.facing * travelStep,
                actor,
                otherActors,
                nextProps,
                STAGE_WORLD_HALF
              );
              if (Math.abs(toX - fromX) < 60) {
                const altDir: 1 | -1 = actor.facing === 1 ? -1 : 1;
                const altToX = resolveNonOverlappingPosition(
                  fromX + altDir * travelStep,
                  actor,
                  otherActors,
                  nextProps,
                  STAGE_WORLD_HALF
                );
                if (Math.abs(altToX - fromX) > Math.abs(toX - fromX)) {
                  actor.facing = altDir;
                  toX = altToX;
                }
              }
              if (Math.abs(toX - fromX) > 12) {
                tweensBox.list.push({
                  actorInstanceId: actor.instanceId,
                  fromX,
                  toX,
                  endMovement: 'idle',
                  durationMs: Math.max(
                    260,
                    Math.min(1600, step.durationSec * 820) / storySpeedRef.current
                  ),
                });
              }
            }
          }
        } else if (step.action === 'expression') {
          setMoodMusicDucking(false);
          if (isMultiActorStep) {
            for (const idx of actingIndices) {
              list[idx] = {
                ...list[idx],
                expression: step.expression ?? 'neutral',
                movement: 'idle',
              };
            }
          }
          actor.expression = step.expression ?? 'neutral';
          actor.movement = 'idle';
        } else if (step.action === 'transform') {
          setMoodMusicDucking(false);
          const revertCharId = step.transformBack
            ? actor.originalCharacterId ?? step.targetCharacterId
            : step.targetCharacterId;
          if (revertCharId) {
            const nextChar = storyCharactersRef.current.find((c) => c.id === revertCharId);
            const nextMeta = nextChar
              ? getBuiltinMeta(nextChar.id, nextChar.rig.id)
              : undefined;
            const nextLabel = step.transformBack && revertCharId === actor.originalCharacterId
              ? actor.originalLabel ?? (nextChar ? nextChar.name.split('(')[0].trim() : actor.label)
              : step.targetLabel ?? (nextChar ? nextChar.name.split('(')[0].trim() : actor.label);

            if (step.transformBack && revertCharId === actor.originalCharacterId) {
              actor.originalCharacterId = undefined;
              actor.originalLabel = undefined;
            } else if (!actor.originalCharacterId) {
              actor.originalCharacterId = actor.characterId;
              actor.originalLabel = actor.label;
            }
            actor.characterId = revertCharId;
            actor.label = nextLabel;
            actor.expression =
              step.expression ??
              (nextMeta?.category === 'hantu' ? 'laughing' : 'surprised');
            actor.movement = step.movement ?? 'idle';
            actor.pose = createZeroPose();

            const fxSpec = resolveTransformEffect({
              category: nextMeta?.category,
              species: nextMeta?.species,
              style: nextMeta?.style,
              id: revertCharId,
            });
            transformFxBox.list.push({
              spec: fxSpec,
              x: actor.transform.x,
              y: actor.transform.y,
            });
          }
        }

        // Jalankan animasi masuk dari samping untuk tokoh pendatang (berjalan / berlari / lari panik)
        if (wantsSideEntrance && entryMovement) {
          const entranceIndices =
            spawnedCoActorIds.size > 0
              ? actingIndices.filter(
                  (idx) =>
                    list[idx].instanceId === actor.instanceId ||
                    spawnedCoActorIds.has(list[idx].instanceId)
                )
              : [actorIdx];
          const groupEndXs = entranceIndices.map((idx) => list[idx].transform.x);
          const groupAvgEndX =
            groupEndXs.reduce((s, x) => s + x, 0) / Math.max(1, groupEndXs.length);
          const enterFromLeft = step.enterFrom
            ? step.enterFrom === 'left'
            : otherActor && nonActingActors.length > 0
            ? groupAvgEndX < nonActingActors[0].transform.x
            : groupAvgEndX <= 0;
          const entryOffset = !hadActorsBefore ? 640 : 520;
          const fast = isFastTransitMovement(entryMovement);
          const entryDurationMs = Math.max(
            420,
            Math.round((fast ? (!hadActorsBefore ? 820 : 660) : !hadActorsBefore ? 1150 : 920) / storySpeedRef.current)
          );
          const postEntryMovement: MovementId =
            step.action === 'action' &&
            step.movement &&
            !TRANSIT_MOVEMENTS.has(step.movement)
              ? step.movement
              : step.action === 'talk' &&
                step.movement &&
                !TRANSIT_MOVEMENTS.has(step.movement)
              ? step.movement
              : 'idle';

          // Pastikan formasi saat berlari masuk mempertahankan urutan dan jarak aman antar anggota
          const orderedEntrants = [...entranceIndices].sort(
            (a, b) => list[a].transform.x - list[b].transform.x
          );
          for (const idx of orderedEntrants) {
            const member = { ...list[idx], transform: { ...list[idx].transform } };
            const endX =
              !hadActorsBefore && orderedEntrants.length === 1 ? 0 : member.transform.x;
            const startX = enterFromLeft
              ? Math.max(-STAGE_WORLD_HALF - 180, endX - entryOffset)
              : Math.min(STAGE_WORLD_HALF + 180, endX + entryOffset);
            const settleFacing: 1 | -1 =
              orderedEntrants.length > 1
                ? enterFromLeft
                  ? 1
                  : -1
                : otherActor
                ? otherActor.transform.x >= endX
                  ? 1
                  : -1
                : enterFromLeft
                ? 1
                : -1;
            member.transform = { ...member.transform, x: startX };
            member.facing = endX >= startX ? 1 : -1;
            member.movement = entryMovement;
            list[idx] = member;
            if (member.instanceId === actor.instanceId) {
              actor.transform = member.transform;
              actor.facing = member.facing;
              actor.movement = member.movement;
            }
            tweensBox.list.push({
              actorInstanceId: member.instanceId,
              fromX: startX,
              toX: endX,
              durationMs: entryDurationMs,
              easing: fast ? 'power2.out' : 'smooth',
              endFacing: settleFacing,
              endMovement: postEntryMovement,
            });
          }
        }

        // Untuk co-actor baru yang tidak ikut side-entrance utama tapi baru muncul
        if (!wantsSideEntrance && spawnedCoActorIds.size > 0) {
          // Biarkan mereka sudah berada di posisi formasi hasil tweensBox atau deOverlap
        }

        list[actorIdx] = actor;

        // Pastikan aktor yang sedang diam/tidak sedang bergerak masuk tidak bertumpuk satu sama lain
        const tweeningIds = new Set(tweensBox.list.map((t) => t.actorInstanceId));
        const stationaryList = list.filter((a) => !tweeningIds.has(a.instanceId));
        if (stationaryList.length >= 2) {
          const separated = deOverlapStageActors(
            stationaryList,
            nextProps,
            !tweeningIds.has(actor.instanceId) ? actor.instanceId : undefined
          );
          const sepById = new Map(separated.map((a) => [a.instanceId, a]));
          list = list.map((a) => sepById.get(a.instanceId) ?? a);
        }
        const finalActor = list.find((a) => a.instanceId === actor.instanceId) ?? actor;

        return {
          ...synced,
          background: nextBackground,
          props: nextProps,
          actors: list,
          activeActorId: finalActor.instanceId,
          activeCharacterId: finalActor.characterId,
          transform: { ...finalActor.transform },
          facing: finalActor.facing,
          pose: clonePose(finalActor.pose),
          expression: finalActor.expression,
          movement: finalActor.movement,
          movementSpeed: finalActor.movementSpeed,
          speechText: finalActor.speechText,
          showSpeechBubble: finalActor.showSpeechBubble,
        };
      }));

      if (listenerShockBox.fired) {
        stageRef.current?.triggerListenerShock();
      }
      for (const fx of transformFxBox.list) {
        stageRef.current?.triggerTransformFx(fx.spec, fx.x, fx.y);
      }

      if (tweensBox.list.length > 0) {
        const stepEasing =
          step.transitionEasing ??
          getEasingForAction(step.action, step.movement, step.expression);
        storyTweensRef.current = tweensBox.list.map((t) => ({
          ...t,
          easing: t.easing ?? stepEasing,
          elapsedMs: 0,
        }));
        runStoryTween();
      }
    },
    [cancelStoryTimers, stopAllStorySpeaking, runStoryTween]
  );

  // Shot yang berlaku = perintah terakhir sampai baris yang sedang diputar
  useEffect(() => {
    let shot: StoryStep['shot'];
    for (let i = storyStepIndex; i >= 0 && !shot; i -= 1) shot = storyStepsRef.current[i]?.shot;
    stageRef.current?.setShot(shot && shot !== 'auto' ? shot : null);
  }, [storyStepIndex]);

  // Auto-advance timer when story is playing (supports pause/resume without restarting step)
  useEffect(() => {
    if (!isStoryPlaying || storyStepIndex < 0) return;
    const steps = storyStepsRef.current;
    const step = steps[storyStepIndex];
    if (!step) {
      setIsStoryPlaying(false);
      setStoryStepIndex(-1);
      storyRemainingMsRef.current = null;
      storyTweensRef.current = [];
      stopAllStorySpeaking();
      return;
    }

    const speed = storySpeedRef.current;
    const seconds =
      step.audioDataUrl && step.audioDurationSec
        ? (step.audioDurationSec /
            getCombinedPlaybackRate(
              voiceEffectsRef.current[step.actorCharacterId],
              voiceTuningRef.current[step.actorCharacterId]
            ) +
            0.15) /
          speed
        : step.durationSec / speed;
    const isInstantDirective =
      step.action === 'weather' ||
      (step.action === 'music' && step.musicMood !== 'kaget' && step.musicMood !== 'mati');
    const minWaitMs = isInstantDirective ? 30 : step.action === 'music' ? 120 : 220;
    const defaultWaitMs = Math.max(minWaitMs, seconds * 1000);
    const waitMs =
      storyRemainingMsRef.current !== null
        ? Math.max(isInstantDirective ? 30 : 120, storyRemainingMsRef.current)
        : defaultWaitMs;
    storyRemainingMsRef.current = null;
    storyStepWaitMsRef.current = waitMs;
    storyStepStartRef.current = performance.now();

    const advanceToNext = () => {
      storySpeechPendingRef.current = false;
      storySpeechStartedRef.current = false;
      storyStepStartRef.current = null;
      const nextIdx = storyStepIndex + 1;
      if (nextIdx < storyStepsRef.current.length) {
        setStoryStepIndex(nextIdx);
        executeStoryStep(nextIdx);
      } else {
        setIsStoryPlaying(false);
        setStoryStepIndex(-1);
        storyTweensRef.current = [];
        stopAllStorySpeaking();
        if (stageOptionsRef.current.autoTitleCard !== false) {
          stageRef.current?.showTitleCard(projectNameRef.current, 'outro', 2.0);
        }
        notify('Cerita selesai diputar!');
      }
    };

    const isStillSpeaking = () => {
      if (step.action !== 'talk' || !voiceEnabledRef.current) return false;
      if (step.audioDataUrl) {
        return storySpeechPendingRef.current || isClipPlaying();
      }
      if (exportRef.current) return false;
      const browserBusy =
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        (window.speechSynthesis.speaking || window.speechSynthesis.pending);
      return storySpeechPendingRef.current || browserBusy;
    };

    // Jika dialog bersuara aktif, ikuti akhir ucapan asli + jeda napas alami agar tidak ada ruang kosong mengambang.
    // Jika suara browser tidak tersedia/bisu atau ekspor tanpa klip audio, pakai estimasi waitMs secara otomatis.
    const useVoiceSync =
      step.action === 'talk' &&
      voiceEnabledRef.current &&
      (!exportRef.current || Boolean(step.audioDataUrl));

    if (!useVoiceSync) {
      storyTimerRef.current = window.setTimeout(advanceToNext, waitMs);
      return () => {
        if (storyTimerRef.current !== null) {
          window.clearTimeout(storyTimerRef.current);
          storyTimerRef.current = null;
        }
      };
    }

    const dialogueText = (step.dialogue ?? '').trim();
    const wordCount = dialogueText.split(/\s+/).filter(Boolean).length;
    const isTrailingPause =
      /(\.{2,}|…)$/.test(dialogueText) ||
      step.expression === 'thinking' ||
      step.expression === 'sad';
    const isQuickExclamation = wordCount <= 4 || /[!?]$/.test(dialogueText);
    const rawBreathMs = isTrailingPause ? 240 : isQuickExclamation ? 95 : 150;
    const breathMs = Math.max(70, Math.round(rawBreathMs / Math.max(0.75, speed)));

    const CHECK_INTERVAL_MS = 75;
    const MAX_TOTAL_WAIT_MS = waitMs + 6000;
    const minDisplayMs = step.audioDataUrl ? 240 : Math.min(waitMs, 480);
    const firstCheckMs = Math.min(260, Math.max(120, Math.round(waitMs * 0.35)));
    let elapsedMs = 0;
    let sawSpeechActive = storySpeechStartedRef.current;

    const pollVoiceEnd = (delayMs: number) => {
      storyTimerRef.current = window.setTimeout(() => {
        elapsedMs += delayMs;
        const browserSpeakingNow =
          !step.audioDataUrl &&
          !exportRef.current &&
          typeof window !== 'undefined' &&
          'speechSynthesis' in window &&
          window.speechSynthesis.speaking;
        if (storySpeechStartedRef.current || isClipPlaying() || browserSpeakingNow) {
          sawSpeechActive = true;
        }
        const stillSpeaking = isStillSpeaking();
        if (stillSpeaking && elapsedMs < MAX_TOTAL_WAIT_MS) {
          pollVoiceEnd(CHECK_INTERVAL_MS);
          return;
        }
        if (sawSpeechActive && !stillSpeaking) {
          if (elapsedMs < minDisplayMs) {
            pollVoiceEnd(minDisplayMs - elapsedMs);
            return;
          }
          storyTimerRef.current = window.setTimeout(advanceToNext, breathMs);
          return;
        }
        if (elapsedMs < waitMs) {
          pollVoiceEnd(Math.min(CHECK_INTERVAL_MS, waitMs - elapsedMs));
          return;
        }
        advanceToNext();
      }, delayMs);
    };

    pollVoiceEnd(firstCheckMs);

    return () => {
      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
        storyTimerRef.current = null;
      }
    };
  }, [isStoryPlaying, storyStepIndex, executeStoryStep, stopAllStorySpeaking, notify]);

  const resetStageForStoryStart = useCallback(() => {
    setActivePropId(null);
    setSelectedBoneId(null);
    setCharacterSelected(false);
    setStageOptions((prev) =>
      prev.weather && prev.weather !== 'cerah' ? { ...prev, weather: 'cerah' } : prev
    );
    flushSync(() => {
      setProject((curr) => ({
        ...curr,
        actors: [],
        activeActorId: undefined,
        props: [],
        speechText: '',
        showSpeechBubble: false,
        pose: createZeroPose(),
        expression: 'neutral',
        movement: 'idle',
        transform: { ...DEFAULT_TRANSFORM },
      }));
    });
  }, []);

  const handleStoryPlayToggle = useCallback(() => {
    unlockAudio();
    const steps = storyStepsRef.current;
    if (steps.length === 0) return;
    if (isStoryPlaying) {
      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
        storyTimerRef.current = null;
      }
      if (storyMoveRafRef.current !== null) {
        window.cancelAnimationFrame(storyMoveRafRef.current);
        storyMoveRafRef.current = null;
      }
      if (storyStepStartRef.current !== null) {
        const elapsed = performance.now() - storyStepStartRef.current;
        storyRemainingMsRef.current = Math.max(150, storyStepWaitMsRef.current - elapsed);
        storyStepStartRef.current = null;
      }
      setIsStoryPlaying(false);
      stopCharacterSpeech();
      stopMoodMusic(0.3);
      return;
    }
    if (
      storyStepIndex >= 0 &&
      storyStepIndex < steps.length &&
      storyRemainingMsRef.current !== null
    ) {
      runStoryTween();
      setIsStoryPlaying(true);
      return;
    }
    const startIdx =
      storyStepIndex >= 0 && storyStepIndex < steps.length ? storyStepIndex : 0;
    storyRemainingMsRef.current = null;
    storyTweensRef.current = [];
    if (startIdx === 0) {
      resetStageForStoryStart();
      if (stageOptionsRef.current.autoTitleCard !== false) {
        stageRef.current?.showTitleCard(projectNameRef.current, 'intro', 1.9);
      }
    }
    setStoryStepIndex(startIdx);
    executeStoryStep(startIdx);
    setIsStoryPlaying(true);
  }, [isStoryPlaying, storyStepIndex, executeStoryStep, runStoryTween, resetStageForStoryStart]);

  const handleStoryNextStep = useCallback(() => {
    const steps = storyStepsRef.current;
    if (steps.length === 0) return;
    cancelStoryTimers();
    storyRemainingMsRef.current = null;
    storyTweensRef.current = [];
    const nextIdx = storyStepIndex + 1;
    if (nextIdx >= steps.length) {
      setIsStoryPlaying(false);
      setStoryStepIndex(-1);
      stopAllStorySpeaking();
      notify('Sudah di akhir cerita.');
      return;
    }
    setStoryStepIndex(nextIdx);
    executeStoryStep(nextIdx);
  }, [storyStepIndex, cancelStoryTimers, executeStoryStep, stopAllStorySpeaking, notify]);

  const handleStoryStopReset = useCallback(() => {
    cancelStoryTimers();
    storyRemainingMsRef.current = null;
    storyTweensRef.current = [];
    setIsStoryPlaying(false);
    setStoryStepIndex(-1);
    stopAllStorySpeaking();
  }, [cancelStoryTimers, stopAllStorySpeaking]);

  const handleNewVideo = useCallback(() => {
    cancelStoryTimers();
    stopCharacterSpeech();
    storyRemainingMsRef.current = null;
    storyTweensRef.current = [];
    setIsStoryPlaying(false);
    setStoryStepIndex(-1);
    setIsPlaying(false);
    setIsRecording(false);
    setPlayheadTime(0);
    setSelectedBoneId(null);
    setActivePropId(null);
    const defaultCharId = characters[0]?.id ?? 'starter-sunny-puppet';
    setProject((curr) => ({
      ...curr,
      activeCharacterId: defaultCharId,
      storyRawText: '',
      storySteps: [],
      actors: [],
      activeActorId: undefined,
      props: [],
      speechText: '',
      showSpeechBubble: false,
      cameraView: 'front',
      transform: { ...DEFAULT_TRANSFORM },
      pose: createZeroPose(),
      expression: 'neutral',
      movement: 'idle',
      timeline: {
        ...curr.timeline,
        keyframes: [],
      },
      audioSyncSegments: [],
      audioSyncSummary: undefined,
      audioSyncNotes: undefined,
      audioSyncEnabled: false,
    }));
    stageRef.current?.resetCamera();
    notify('Panggung dibersihkan. Siap untuk video baru!');
  }, [cancelStoryTimers, notify]);

  const handleStoryJumpToStep = useCallback(
    (index: number) => {
      const steps = storyStepsRef.current;
      if (index < 0 || index >= steps.length) return;
      cancelStoryTimers();
      storyRemainingMsRef.current = null;
      storyTweensRef.current = [];
      setStoryStepIndex(index);
      executeStoryStep(index);
    },
    [cancelStoryTimers, executeStoryStep]
  );

  useEffect(() => {
    if (!hydrated || exporting) return;
    const timer = window.setTimeout(() => {
      void saveAllStudioData(syncActiveActor(project), characters)
        .then(() => {
          const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          setLastSavedText(`Tersimpan ${timeStr}`);
        })
        .catch(() => {});
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [hydrated, project, characters, exporting]);

  const handleImportPng = useCallback(
    async (file: File) => {
      try {
        const meta = await loadImageFromFile(file);
        const char = createFlatPngCharacter(file.name, meta);
        await saveCharacter(char).catch(() => {});
        setCharacters((prev) => [prev[0], char, ...prev.slice(1)]);
        pushHistory(project);
        setProject((curr) => {
          const synced = syncActiveActor(curr);
          const shortName = getShortCharName(char.name);
          const nextActors = (synced.actors ?? []).map((a) =>
            a.instanceId === synced.activeActorId
              ? {
                  ...a,
                  characterId: char.id,
                  label: shortName,
                  pose: createZeroPose(),
                  transform: { ...DEFAULT_TRANSFORM },
                  movement: 'stop' as MovementId,
                }
              : a
          );
          return {
            ...synced,
            activeCharacterId: char.id,
            actors: nextActors,
            pose: createZeroPose(),
            transform: { ...DEFAULT_TRANSFORM },
            movement: 'stop',
          };
        });
        setSelectedBoneId(null);
        setStudioMode('stage');
        notify(`"${char.name}" diimpor sebagai PNG datar. Klik Siapkan Rig untuk memotong bagian tubuh.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Impor PNG gagal.', true);
      }
    },
    [project, pushHistory, notify]
  );

  const handleImportSidePng = useCallback(
    async (characterId: string, file: File) => {
      try {
        const dataUrl = await readAnyImageAsDataUrl(file);
        setCharacters((prev) =>
          prev.map((c) => {
            if (c.id !== characterId) return c;
            const updated = { ...c, sideImageDataUrl: dataUrl, updatedAt: Date.now() };
            void saveCharacter(updated).catch(() => {});
            return updated;
          })
        );
        notify('Gambar tampak samping disimpan! Klik kamera "Samping" untuk melihatnya.');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal memuat gambar samping.', true);
      }
    },
    [notify]
  );

  const handleRemoveSidePng = useCallback(
    (characterId: string) => {
      setCharacters((prev) =>
        prev.map((c) => {
          if (c.id !== characterId) return c;
          const updated = { ...c, sideImageDataUrl: null, updatedAt: Date.now() };
          void saveCharacter(updated).catch(() => {});
          return updated;
        })
      );
      notify('Gambar samping dihapus.');
    },
    [notify]
  );

  const handleCameraViewChange = useCallback(
    (view: CameraViewId) => {
      pushHistory(project);
      setProject((curr) => {
        let nextTimeline = curr.timeline;
        if (isRecording) {
          const label =
            view === 'front'
              ? 'Depan'
              : view === 'side'
              ? 'Samping'
              : view === 'top'
              ? 'Atas'
              : 'Wajah';
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'camera',
            easing: 'linear',
            label,
            value: { cameraView: view, facing: curr.facing },
          });
        }
        return { ...curr, cameraView: view, timeline: nextTimeline };
      });
    },
    [project, pushHistory, isRecording, playheadTime]
  );

  const handleFlipFacing = useCallback(() => {
    pushHistory(project);
    setProject((curr) => {
      const nextFacing: 1 | -1 = curr.facing === 1 ? -1 : 1;
      let nextTimeline = curr.timeline;
      if (isRecording) {
        nextTimeline = upsertKeyframe(curr.timeline, {
          time: playheadTime,
          trackId: 'camera',
          easing: 'linear',
          label: nextFacing === 1 ? 'Hadap Kanan' : 'Hadap Kiri',
          value: { cameraView: curr.cameraView, facing: nextFacing },
        });
      }
      return { ...curr, facing: nextFacing, timeline: nextTimeline };
    });
  }, [project, pushHistory, isRecording, playheadTime]);

  const handleTidyActors = useCallback(() => {
    const syncedNow = syncActiveActor(project);
    if ((syncedNow.actors?.length ?? 0) < 2) return;
    pushHistory(project);
    setProject((curr) => {
      const synced = syncActiveActor(curr);
      const list = synced.actors ?? [];
      if (list.length < 2) return synced;
      const xs = list.map((a) => a.transform.x);
      const centerX = Math.max(
        -480,
        Math.min(480, (Math.min(...xs) + Math.max(...xs)) * 0.5)
      );
      const spread = spreadActorsEvenly(list, synced.props, centerX);
      const activeId = synced.activeActorId ?? spread[0].instanceId;
      const active = spread.find((a) => a.instanceId === activeId) ?? spread[0];
      return {
        ...synced,
        actors: spread,
        activeActorId: active.instanceId,
        transform: { ...active.transform },
        facing: active.facing,
      };
    });
    notify('Posisi karakter dirapikan!');
  }, [project, pushHistory, notify]);

  const handleBackgroundPresetChange = useCallback(
    (preset: BackgroundPresetId) => {
      pushHistory(project);
      setProject((curr) => ({
        ...curr,
        background: { ...curr.background, preset },
      }));
    },
    [project, pushHistory]
  );

  const handleUploadBackground = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readAnyImageAsDataUrl(file);
        pushHistory(project);
        setProject((curr) => ({
          ...curr,
          background: { preset: 'custom', customImageDataUrl: dataUrl },
        }));
        notify('Gambar latar belakang berhasil dipasang!');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal memuat latar.', true);
      }
    },
    [project, pushHistory, notify]
  );

  const handleAddImageProp = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readAnyImageAsDataUrl(file);
        pushHistory(project);
        const newProp: StageProp = {
          id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name.replace(/\.[^.]+$/, '') || 'Properti',
          kind: 'image',
          imageDataUrl: dataUrl,
          x: 165,
          y: 70,
          scale: 0.9,
          rotation: 0,
          layer: 'front',
          flipX: false,
        };
        setProject((curr) => ({ ...curr, props: [...curr.props, newProp] }));
        setActivePropId(newProp.id);
        notify(`Properti "${newProp.name}" ditambahkan! Seret langsung di panggung.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal menambah gambar properti.', true);
      }
    },
    [project, pushHistory, notify]
  );

  const handleAddTextProp = useCallback(
    (text: string) => {
      pushHistory(project);
      const newProp: StageProp = {
        id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: text.slice(0, 18),
        kind: 'text',
        text,
        x: -175,
        y: -120,
        scale: 1,
        rotation: 0,
        layer: 'front',
        flipX: false,
      };
      setProject((curr) => ({ ...curr, props: [...curr.props, newProp] }));
      setActivePropId(newProp.id);
    },
    [project, pushHistory]
  );

  const handleAddBuiltinProp = useCallback(
    (builtinId: BuiltinPropId) => {
      const meta = getBuiltinPropMeta(builtinId);
      if (!meta) return;
      pushHistory(project);
      const attach = meta.defaultMode === 'hold' || meta.defaultMode === 'ride';
      const newProp: StageProp = {
        id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: meta.label,
        kind: 'builtin',
        builtinId: meta.id,
        text: meta.supportsText ? meta.defaultText : undefined,
        x: attach
          ? project.transform.x
          : Math.max(
              -STAGE_WORLD_HALF,
              Math.min(STAGE_WORLD_HALF, project.transform.x + project.facing * 130)
            ),
        y: 192 - meta.groundOffsetY * meta.defaultScale,
        scale: meta.defaultScale,
        rotation: 0,
        layer: meta.defaultLayer,
        flipX: false,
        attachedToActorId: attach ? activeActorId : undefined,
        attachMode:
          meta.defaultMode === 'hold'
            ? 'hold'
            : meta.defaultMode === 'ride'
            ? 'ride'
            : undefined,
      };
      setProject((curr) => ({
        ...curr,
        props: [...curr.props, newProp],
        ...(meta.defaultMode === 'ride'
          ? {
              movement: 'sit' as MovementId,
              transform: {
                ...curr.transform,
                y: DEFAULT_TRANSFORM.y + (meta.seatOffset?.y ?? 4),
              },
            }
          : {}),
      }));
      setActivePropId(newProp.id);
      notify(
        meta.defaultMode === 'ride'
          ? `${meta.label} dipasang ke ${activeActor.label}.`
          : meta.defaultMode === 'hold'
          ? `${meta.label} dipegang oleh ${activeActor.label}.`
          : `${meta.label} ditambahkan ke panggung.`
      );
    },
    [project, pushHistory, activeActorId, activeActor.label, notify]
  );

  const handleUpdateProp = useCallback(
    (id: string, patch: Partial<StageProp>, commit = false) => {
      if (commit) pushHistory(project);
      setProject((curr) => ({
        ...curr,
        props: curr.props.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    },
    [project, pushHistory]
  );

  const handleMoveProp = useCallback(
    (id: string, x: number, y: number, commit: boolean, skipHistory = false) => {
      if (commit && !skipHistory) pushHistory(projectRef.current);
      setProject((curr) => ({
        ...curr,
        props: curr.props.map((p) => (p.id === id ? { ...p, x, y } : p)),
      }));
    },
    [pushHistory]
  );

  const handleDeleteProp = useCallback(
    (id: string) => {
      pushHistory(project);
      setProject((curr) => ({
        ...curr,
        props: curr.props.filter((p) => p.id !== id),
      }));
      if (activePropId === id) setActivePropId(null);
    },
    [project, pushHistory, activePropId]
  );

  const handleTransformChange = useCallback(
    (nextTransform: RootTransform, commit: boolean, skipHistory = false) => {
      if (commit && !skipHistory) pushHistory(projectRef.current);
      setProject((curr) => {
        let nextTimeline = curr.timeline;
        if (isRecording && canSampleTrack('root', 120, commit)) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'root',
            actorId: curr.activeActorId,
            easing: 'smooth',
            value: { root: { ...nextTransform }, pose: { body: curr.pose.body } },
          });
        }
        return { ...curr, transform: nextTransform, timeline: nextTimeline };
      });
    },
    [pushHistory, isRecording, playheadTime, canSampleTrack]
  );

  const handlePoseChange = useCallback(
    (nextPose: PoseMap, changedBone: BoneId, commit: boolean, skipHistory = false) => {
      if (commit && !skipHistory) pushHistory(projectRef.current);
      if (isPlaying && !isRecording) setIsPlaying(false);
      setProject((curr) => {
        const shouldCalmMovement =
          curr.movement !== 'idle' &&
          curr.movement !== 'stop' &&
          getBoneGroup(changedBone) === 'arms';
        let nextTimeline = curr.timeline;
        if (isRecording) {
          const trackId = getBoneGroup(changedBone);
          if (canSampleTrack(trackId, 100, commit)) {
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId,
              actorId: curr.activeActorId,
              easing: 'smooth',
              value: { pose: { ...nextPose } },
            });
          }
        }
        return {
          ...curr,
          pose: nextPose,
          movement: shouldCalmMovement ? 'idle' : curr.movement,
          timeline: nextTimeline,
        };
      });
    },
    [pushHistory, isRecording, isPlaying, playheadTime, canSampleTrack]
  );

  const handleResetPose = useCallback(() => {
    pushHistory(project);
    setProject((curr) => ({ ...curr, pose: createZeroPose() }));
  }, [project, pushHistory]);

  const handleResetTransform = useCallback(() => {
    pushHistory(project);
    setProject((curr) => ({ ...curr, transform: { ...DEFAULT_TRANSFORM } }));
  }, [project, pushHistory]);

  const handleMoveBody = useCallback(
    (dx: number, dy: number, commit: boolean) => {
      if (commit) pushHistory(projectRef.current);
      setProject((curr) => {
        const nextTransform: RootTransform = {
          ...curr.transform,
          x: Math.max(
            -STAGE_WORLD_HALF,
            Math.min(STAGE_WORLD_HALF, Number((curr.transform.x + dx).toFixed(1)))
          ),
          y: Math.max(-240, Math.min(180, Number((curr.transform.y + dy).toFixed(1)))),
        };
        const nextFacing: 1 | -1 =
          dx > 0.35 ? 1 : dx < -0.35 ? -1 : curr.facing;
        let nextTimeline = curr.timeline;
        if (isRecording && canSampleTrack('root', 100, commit)) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'root',
            actorId: curr.activeActorId,
            easing: 'smooth',
            value: { root: { ...nextTransform }, pose: { body: curr.pose.body } },
          });
          if (nextFacing !== curr.facing) {
            nextTimeline = upsertKeyframe(nextTimeline, {
              time: playheadTime,
              trackId: 'camera',
              easing: 'linear',
              value: { cameraView: curr.cameraView, facing: nextFacing },
            });
          }
        }
        return {
          ...curr,
          transform: nextTransform,
          facing: nextFacing,
          timeline: nextTimeline,
        };
      });
    },
    [pushHistory, isRecording, playheadTime, canSampleTrack]
  );

  const handleAdjustArm = useCallback(
    (side: 'left' | 'right', deltaLift: number, commit: boolean) => {
      if (activeCharacter.sourceType === 'flat-png') return;
      if (commit) pushHistory(projectRef.current);
      if (isPlaying && !isRecording) setIsPlaying(false);
      setProject((curr) => {
        const shouldCalmMovement =
          curr.movement !== 'idle' && curr.movement !== 'stop';
        // Always match screen left/right even after horizontal flip (F)
        const actualSide: 'left' | 'right' =
          curr.facing === -1 ? (side === 'left' ? 'right' : 'left') : side;
        const nextPose = applyArmLiftDelta(
          activeCharacter.rig.bones,
          curr.pose,
          actualSide,
          deltaLift
        );
        let nextTimeline = curr.timeline;
        if (isRecording && canSampleTrack('arms', 90, commit)) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'arms',
            actorId: curr.activeActorId,
            easing: 'smooth',
            value: { pose: { ...nextPose } },
          });
        }
        return {
          ...curr,
          pose: nextPose,
          movement: shouldCalmMovement ? 'idle' : curr.movement,
          timeline: nextTimeline,
        };
      });
    },
    [activeCharacter, pushHistory, isRecording, isPlaying, playheadTime, canSampleTrack]
  );

  const handleAdjustHead = useCallback(
    (deltaDeg: number, commit: boolean) => {
      if (activeCharacter.sourceType === 'flat-png') return;
      if (commit) pushHistory(projectRef.current);
      setProject((curr) => {
        const clamped = Number(
          clampBoneAngle(
            activeCharacter.rig.bones,
            'head',
            (curr.pose.head ?? 0) + deltaDeg
          ).toFixed(1)
        );
        const nextPose = { ...curr.pose, head: clamped };
        let nextTimeline = curr.timeline;
        if (isRecording && canSampleTrack('head', 90, commit)) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'head',
            actorId: curr.activeActorId,
            easing: 'smooth',
            value: { pose: { head: clamped } },
          });
        }
        return { ...curr, pose: nextPose, timeline: nextTimeline };
      });
    },
    [activeCharacter, pushHistory, isRecording, playheadTime, canSampleTrack]
  );

  const handleCenterHead = useCallback(() => {
    if (activeCharacter.sourceType === 'flat-png') return;
    pushHistory(project);
    setProject((curr) => ({ ...curr, pose: { ...curr.pose, head: 0 } }));
  }, [activeCharacter.sourceType, project, pushHistory]);

  const handleExpressionChange = useCallback(
    (expr: ExpressionId) => {
      pushHistory(project);
      if (isPlaying && !isRecording) setIsPlaying(false);
      setProject((curr) => {
        const nextExpr: ExpressionId =
          curr.expression === expr && expr !== 'neutral' ? 'neutral' : expr;
        let nextTimeline = curr.timeline;
        if (isRecording) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'expression',
            actorId: curr.activeActorId,
            easing: 'linear',
            label: nextExpr,
            value: { expression: nextExpr, movement: curr.movement },
          });
        }
        return { ...curr, expression: nextExpr, timeline: nextTimeline };
      });
    },
    [project, pushHistory, isRecording, isPlaying, playheadTime]
  );

  const handleMovementChange = useCallback(
    (mov: MovementId) => {
      pushHistory(project);
      setProject((curr) => {
        let nextTimeline = curr.timeline;
        if (isRecording) {
          nextTimeline = upsertKeyframe(curr.timeline, {
            time: playheadTime,
            trackId: 'expression',
            actorId: curr.activeActorId,
            easing: 'linear',
            label: mov,
            value: { expression: curr.expression, movement: mov },
          });
        }
        return { ...curr, movement: mov, timeline: nextTimeline };
      });
    },
    [project, pushHistory, isRecording, playheadTime]
  );

  const handleToggleFaceOverlay = useCallback(
    (enabled: boolean) => {
      setCharacters((prev) =>
        prev.map((c) => {
          if (c.id !== activeCharacter.id) return c;
          const updated: CharacterAsset = {
            ...c,
            rig: { ...c.rig, faceOverlay: { ...c.rig.faceOverlay, enabled } },
            updatedAt: Date.now(),
          };
          void saveCharacter(updated).catch(() => {});
          return updated;
        })
      );
    },
    [activeCharacter.id]
  );

  const handleApplyRig = useCallback((updated: CharacterAsset) => {
    setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    void saveCharacter(updated).catch(() => {});
    setStudioMode('stage');
    if (updated.sourceType === 'cutout-rig') setSelectedBoneId('head');
  }, []);

  const handleDuplicateCharacter = useCallback(
    (id: string) => {
      const source = characters.find((c) => c.id === id);
      if (!source) return;
      const now = Date.now();
      const copy: CharacterAsset = {
        ...JSON.parse(JSON.stringify(source)),
        id: `char-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} Salinan`,
        createdAt: now,
        updatedAt: now,
      };
      setCharacters((prev) => [...prev, copy]);
      void saveCharacter(copy).catch(() => {});
      notify(`"${source.name}" berhasil diduplikat.`);
    },
    [characters, notify]
  );

  const handleRenameCharacter = useCallback((id: string, name: string) => {
    setCharacters((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, name, updatedAt: Date.now() };
        void saveCharacter(next).catch(() => {});
        return next;
      })
    );
  }, []);

  const handleDeleteCharacter = useCallback(
    (id: string) => {
      const remaining = charactersRef.current.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        notify('Minimal harus tersisa satu karakter di pustaka.', true);
        return;
      }
      const fallback = remaining[0];
      const fallbackLabel = getShortCharName(fallback.name);
      setCharacters(remaining);
      setProject((curr) => {
        const synced = syncActiveActor(curr);
        const keptActors = (synced.actors ?? []).filter((a) => a.characterId !== id);
        let nextActors: StageActor[];
        if (keptActors.length > 0) {
          nextActors = keptActors;
        } else {
          nextActors = [
            {
              instanceId: synced.activeActorId ?? 'actor-main',
              characterId: fallback.id,
              label: fallbackLabel,
              transform: { ...DEFAULT_TRANSFORM },
              facing: 1,
              pose: createZeroPose(),
              expression: 'neutral',
              movement: 'idle',
              movementSpeed: 1,
              speechText: '',
              showSpeechBubble: false,
            },
          ];
        }
        const activeStillExists = nextActors.some(
          (a) => a.instanceId === synced.activeActorId
        );
        const nextActive = activeStillExists
          ? nextActors.find((a) => a.instanceId === synced.activeActorId)!
          : nextActors[0];
        const nextStorySteps = (synced.storySteps ?? []).map((s) => {
          const updatedActor =
            s.actorCharacterId === id
              ? { actorCharacterId: fallback.id, actorLabel: fallbackLabel }
              : {};
          const updatedTarget =
            s.targetCharacterId === id
              ? { targetCharacterId: undefined, targetLabel: undefined }
              : {};
          return { ...s, ...updatedActor, ...updatedTarget };
        });
        return {
          ...synced,
          actors: nextActors,
          activeActorId: nextActive.instanceId,
          activeCharacterId: nextActive.characterId,
          transform: { ...nextActive.transform },
          facing: nextActive.facing,
          pose: clonePose(nextActive.pose),
          expression: nextActive.expression,
          movement: nextActive.movement,
          movementSpeed: nextActive.movementSpeed,
          speechText: nextActive.speechText,
          showSpeechBubble: nextActive.showSpeechBubble,
          storySteps: nextStorySteps,
        };
      });
      void deleteCharacterFromDb(id).catch(() => {});
      notify('Karakter dihapus dari pustaka lokal.');
    },
    [notify]
  );

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage quota errors
      }
      if (!next) stopCharacterSpeech();
      return next;
    });
  }, []);

  const handleSpeakNow = useCallback(
    (text: string) => {
      const clean = text.trim() || 'Halo!';
      const actorId = activeActorId;
      setProject((curr) => {
        const synced = syncActiveActor(curr);
        const nextActors = (synced.actors ?? []).map((a) =>
          a.instanceId === actorId
            ? {
                ...a,
                speechText: clean,
                showSpeechBubble: true,
                isTalking: voiceEnabledRef.current,
              }
            : a
        );
        return {
          ...synced,
          actors: nextActors,
          speechText: clean,
          showSpeechBubble: true,
        };
      });
      if (!voiceEnabledRef.current) {
        notify('Suara dimatikan — nyalakan Suara On untuk mendengar.');
        return;
      }
      speakCharacterLine(
        clean,
        activeCharacter.id,
        activeActor.label,
        true,
        () => {
          setProject((curr) => ({
            ...curr,
            actors: (curr.actors ?? []).map((a) =>
              a.instanceId === actorId ? { ...a, isTalking: false } : a
            ),
          }));
        },
        ttsVoicesRef.current[activeCharacter.id],
        1,
        voiceTuningRef.current[activeCharacter.id]
      );
    },
    [activeActorId, activeCharacter.id, activeActor.label, notify]
  );

  const handleToggleRecord = useCallback(() => {
    if (isRecording) {
      setIsRecording(false);
      setIsPlaying(false);
      notify('Perekaman dihentikan.');
      return;
    }
    // Pause any running story so it doesn't interfere with manual live recording
    if (isStoryPlaying) {
      cancelStoryTimers();
      setIsStoryPlaying(false);
    }
    stopCharacterSpeech();
    if (playheadTime >= project.timeline.duration - 0.15) {
      setPlayheadTime(0);
    }
    setIsRecording(true);
    setIsPlaying(true);
    notify('Rekam aktif — gerakan baru disimpan tanpa memutar gerakan lama.');
  }, [isRecording, isStoryPlaying, cancelStoryTimers, playheadTime, project.timeline.duration, notify]);

  const handleAddKeyframe = useCallback(() => {
    pushHistory(project);
    setProject((curr) => ({
      ...curr,
      timeline: createPoseKeyframes(
        curr.timeline,
        playheadTime,
        curr.transform,
        curr.pose,
        curr.expression,
        curr.movement,
        curr.cameraView,
        curr.facing,
        'smooth',
        curr.activeActorId
      ),
    }));
    notify(`Keyframe ditambahkan pada ${playheadTime.toFixed(2)}d.`);
  }, [project, pushHistory, playheadTime, notify]);

  const handleDeleteSelectedKeyframe = useCallback(() => {
    if (!selectedKeyframeId) return;
    pushHistory(project);
    setProject((curr) => ({
      ...curr,
      timeline: {
        ...curr.timeline,
        keyframes: curr.timeline.keyframes.filter((k) => k.id !== selectedKeyframeId),
      },
    }));
    setSelectedKeyframeId(null);
  }, [selectedKeyframeId, project, pushHistory]);

  const handleClearTimeline = useCallback(() => {
    pushHistory(project);
    setProject((curr) => ({ ...curr, timeline: createDefaultTimeline() }));
    setSelectedKeyframeId(null);
    setPlayheadTime(0);
    notify('Semua keyframe di timeline telah dihapus.');
  }, [project, pushHistory, notify]);

  const handleMoveKeyframe = useCallback(
    (id: string, nextTime: number, commit: boolean) => {
      if (commit) pushHistory(project);
      setProject((curr) => ({
        ...curr,
        timeline: {
          ...curr.timeline,
          keyframes: curr.timeline.keyframes
            .map((k) => (k.id === id ? { ...k, time: nextTime } : k))
            .sort((a, b) => a.time - b.time),
        },
      }));
    },
    [project, pushHistory]
  );

  const handleChangeKeyframeEasing = useCallback(
    (id: string, easing: EasingType) => {
      pushHistory(project);
      setProject((curr) => ({
        ...curr,
        timeline: {
          ...curr.timeline,
          keyframes: curr.timeline.keyframes.map((k) =>
            k.id === id ? { ...k, easing } : k
          ),
        },
      }));
    },
    [project, pushHistory]
  );

  const handleExportJson = useCallback(() => {
    exportProjectToJson(syncActiveActor(project), characters);
    notify('Cadangan proyek JSON berhasil diekspor.');
  }, [project, characters, notify]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const imported = await importProjectFromJsonFile(file);
        cancelStoryTimers();
        stopCharacterSpeech();
        setIsStoryPlaying(false);
        setStoryStepIndex(-1);
        setIsPlaying(false);
        setIsRecording(false);
        const raw = imported.project;
        // Cadangan lama: data tokoh aktif terbaru ada di tingkat proyek
        imported.project = migrateProject(
          raw.transform && raw.pose ? syncActiveActor(raw) : raw
        );
        const fallbackChar = imported.characters[0];
        const fallbackLabel = getShortCharName(fallbackChar.name);
        const knownIds = new Set(imported.characters.map((c) => c.id));
        imported.project.actors = imported.project.actors?.map((a) =>
          knownIds.has(a.characterId)
            ? a
            : { ...a, characterId: fallbackChar.id, label: fallbackLabel }
        );
        if (imported.project.storySteps) {
          imported.project.storySteps = imported.project.storySteps.map((s) => ({
            ...s,
            ...(knownIds.has(s.actorCharacterId)
              ? {}
              : { actorCharacterId: fallbackChar.id, actorLabel: fallbackLabel }),
            ...(s.targetCharacterId && !knownIds.has(s.targetCharacterId)
              ? { targetCharacterId: undefined, targetLabel: undefined }
              : {}),
          }));
        }
        const active = imported.project.actors?.find(
          (a) => a.instanceId === imported.project.activeActorId
        );
        if (active) imported.project.activeCharacterId = active.characterId;
        setCharacters(imported.characters);
        setProject(imported.project);
        setPast([]);
        setFuture([]);
        setPlayheadTime(0);
        setStudioMode('stage');
        await saveAllStudioData(imported.project, imported.characters).catch(() => {});
        notify(`Cadangan "${imported.project.name}" berhasil dipulihkan.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal mengimpor cadangan JSON.', true);
      }
    },
    [notify, cancelStoryTimers]
  );

  const finishExport = useCallback(
    async (keep: boolean) => {
      const job = exportRef.current;
      if (!job) return;
      exportRef.current = null;
      window.clearTimeout(job.startTimer);
      cancelStoryTimers();
      stopCharacterSpeech();
      try {
        const video = await job.recorder.stop();
        if (keep) {
          const slug =
            job.before.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
            'kartun';
          const ratio = (job.before.aspectRatio ?? '16:9').replace(':', 'x');
          downloadBlob(video.blob, `${slug}-${ratio}.${video.extension}`);
          notify(`Video .${video.extension} selesai diunduh.`);
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Ekspor video gagal.', true);
      }
      stageRef.current?.stopCapture();
      stopAudioCapture();
      stopFullTrack();
      setIsStoryPlaying(false);
      setStoryStepIndex(-1);
      setIsPlaying(false);
      setPlayheadTime(job.playhead);
      setProject(job.before);
      setExporting(null);
    },
    [cancelStoryTimers, notify]
  );

  const handleExportVideo = useCallback(
    async (source: 'story' | 'timeline') => {
      if (exportRef.current || exportBusyRef.current || studioMode !== 'stage') return;
      exportBusyRef.current = true;
      cancelStoryTimers();
      stopCharacterSpeech();
      setIsStoryPlaying(false);
      setStoryStepIndex(-1);
      setIsPlaying(false);
      setIsRecording(false);
      setActivePropId(null);
      let before = syncActiveActor(project);
      try {
        unlockAudio();
        if (before.fullAudioDataUrl) {
          await loadClip(before.fullAudioDataUrl);
        }
        if (source === 'story') {
          // SpeechSynthesis browser tidak dapat direkam oleh MediaRecorder.
          // Siapkan audio TTS untuk semua dialog yang belum memiliki file audio.
          const originalSteps = storyStepsRef.current;
          const preparedSteps = originalSteps.map((step) => ({ ...step }));
          const missing = preparedSteps
            .map((step, index) => ({ step, index }))
            .filter(({ step }) => step.action === 'talk' && step.dialogue?.trim() && !step.audioDataUrl);

          if (missing.length > 0) {
            notify(`Mencoba menyiapkan ${missing.length} suara dialog AI untuk video...`);
            let generatedCount = 0;
            let unavailableCount = 0;
            let stopReason = '';
            for (const { step, index } of missing) {
              try {
                const audioDataUrl = await generateExportSpeech(
                  step.dialogue ?? '',
                  ttsVoicesRef.current[step.actorCharacterId] ??
                    getDefaultTtsVoice(step.actorCharacterId, step.actorLabel),
                  step.expression,
                  step.actorCharacterId,
                  step.actorLabel
                );
                const buffer = await loadClip(audioDataUrl);
                preparedSteps[index] = {
                  ...step,
                  audioDataUrl,
                  audioDurationSec: Number(buffer.duration.toFixed(2)),
                  durationSec: Number(
                    (
                      buffer.duration /
                        getCombinedPlaybackRate(
                          voiceEffectsRef.current[step.actorCharacterId],
                          voiceTuningRef.current[step.actorCharacterId]
                        ) +
                      0.15
                    ).toFixed(1)
                  ),
                  autoDuration: true,
                  audioSource: 'tts',
                };
                generatedCount += 1;
              } catch (error) {
                // Hentikan loop secepatnya saat kuota habis (429) atau kunci belum valid (403/503)
                // supaya tidak terus memanggil API suara AI secara sia-sia.
                unavailableCount += 1;
                if (error instanceof TtsApiError && (error.status === 429 || error.status === 403 || error.status === 503)) {
                  stopReason = error.message;
                  unavailableCount = missing.length - generatedCount;
                  break;
                }
                console.warn('[Ekspor] Suara AI tidak tersedia untuk dialog:', step.dialogue, error);
              }
            }
            if (generatedCount > 0) {
              // Simpan audio hasil persiapan ke proyek agar dapat dipakai lagi tanpa membuat ulang.
              before = { ...before, storySteps: preparedSteps };
              flushSync(() => {
                setProject((current) => ({ ...current, storySteps: preparedSteps }));
              });
              storyStepsRef.current = preparedSteps;
            }
            if (unavailableCount > 0) {
              notify(
                stopReason
                  ? `${stopReason} (${unavailableCount} dialog belum bersuara; rekaman video tetap berjalan).`
                  : `${unavailableCount} dialog belum memiliki audio. Rekaman video tetap berjalan. Rekam suara lewat mikrofon atau atur GEMINI_API_KEY untuk suara AI.`,
                true
              );
            }
          }

          const audioSteps = preparedSteps.filter((step) => step.audioDataUrl);
          const results = await Promise.allSettled(audioSteps.map((step) => loadClip(step.audioDataUrl!)));
          const failedCount = results.filter((result) => result.status === 'rejected').length;
          if (failedCount > 0) {
            throw new Error(`${failedCount} audio dialog tidak dapat dimuat. Periksa file audio sebelum ekspor ulang.`);
          }
        }
        const portrait = before.aspectRatio === '9:16';
        const canvas = stageRef.current!.startCapture(
          portrait ? 1080 : 1920,
          portrait ? 1920 : 1080
        );
        const hasVoice = Boolean(before.fullAudioDataUrl) ||
          (source === 'story' && (
            stageOptionsRef.current.sfxEnabled !== false ||
            storyStepsRef.current.some((step) =>
              (step.action === 'talk' && Boolean(step.audioDataUrl)) ||
              (step.action === 'music' && bgmEnabledRef.current && step.musicMood !== 'mati')
            )
          ));
        const recorder = startVideoRecorder(canvas, hasVoice ? startAudioCapture() : undefined);
        const startTimer = window.setTimeout(() => {
          if (before.fullAudioDataUrl) {
            void playFullTrack(before.fullAudioDataUrl).catch((error) => {
              console.warn('[Ekspor] Audio utuh gagal diputar:', error);
              notify('Audio utuh gagal diputar saat ekspor. Periksa kembali file audio.', true);
            });
          }
          if (source === 'story') {
            resetStageForStoryStart();
            if (stageOptionsRef.current.autoTitleCard !== false) {
              stageRef.current?.showTitleCard(before.name, 'intro', 1.9);
            }
            setStoryStepIndex(0);
            executeStoryStep(0);
            setIsStoryPlaying(true);
          } else {
            setProject((curr) => ({ ...curr, timeline: { ...curr.timeline, loop: false } }));
            setPlayheadTime(0);
            setIsPlaying(true);
          }
        }, 300);
        exportRef.current = {
          recorder,
          before,
          playhead: playheadTime,
          seenPlaying: false,
          startTimer,
        };
        setExporting(source);
      } catch (err) {
        stageRef.current?.stopCapture();
        stopAudioCapture();
        stopFullTrack();
        notify(err instanceof Error ? err.message : 'Ekspor video gagal.', true);
      } finally {
        exportBusyRef.current = false;
      }
    },
    [project, studioMode, playheadTime, cancelStoryTimers, executeStoryStep, resetStageForStoryStart, notify]
  );

  // Rekaman selesai saat pemutaran berhenti sendiri
  useEffect(() => {
    const job = exportRef.current;
    if (!exporting || !job) return;
    const active = exporting === 'story' ? isStoryPlaying : isPlaying;
    if (active) {
      job.seenPlaying = true;
      return;
    }
    if (!job.seenPlaying) return;
    const tailMs =
      exporting === 'story' && stageOptionsRef.current.autoTitleCard !== false
        ? 2100
        : 700;
    const tail = window.setTimeout(() => void finishExport(true), tailMs);
    return () => window.clearTimeout(tail);
  }, [exporting, isStoryPlaying, isPlaying, finishExport]);

  // Master Clock Audio-First: saat Audio Full diputar di mode Timeline/Ekspor,
  // AudioContext menjadi patokan waktu tunggal agar subtitle, ekspresi & lip-sync presisi.
  const lastSyncSegIdRef = useRef<string | null>(null);
  useEffect(() => {
    const useAudioMaster =
      isPlaying &&
      Boolean(project.fullAudioDataUrl) &&
      (project.audioSyncEnabled ?? true);
    if (!useAudioMaster) {
      if (lastSyncSegIdRef.current !== null) {
        lastSyncSegIdRef.current = null;
        setProject((curr) => ({
          ...curr,
          actors: (curr.actors ?? []).map((a) =>
            a.isTalking ? { ...a, isTalking: false } : a
          ),
        }));
      }
      return;
    }

    let rafId = 0;
    let startedAudio = false;
    const tick = () => {
      const audioTime = getFullTrackTime();
      if (audioTime !== null) {
        startedAudio = true;
        setPlayheadTime(audioTime);
        const segs = project.audioSyncSegments ?? [];
        const activeSeg = findActiveAudioSegment(segs, audioTime);
        const segKey = activeSeg?.id ?? '__none__';
        if (segKey !== lastSyncSegIdRef.current) {
          lastSyncSegIdRef.current = segKey;
          setProject((curr) => {
            const actors = curr.actors ?? [];
            if (actors.length === 0) return curr;
            const targetCharId = activeSeg
              ? activeSeg.actorCharacterId ??
                matchSpeakerToCharacterId(activeSeg.speaker, characters, curr.activeCharacterId)
              : undefined;
            const targetActor = targetCharId
              ? actors.find((a) => a.characterId === targetCharId)
              : undefined;
            const speakingId =
              activeSeg?.kind === 'dialogue'
                ? targetActor?.instanceId ?? curr.activeActorId
                : undefined;
            const nextExpr = activeSeg
              ? mapEmotionToExpression(activeSeg.emotion) ??
                (activeSeg.kind === 'dialogue' ? 'talking' : undefined)
              : undefined;
            const nextMov = activeSeg ? mapVisualToMovement(activeSeg.visual) : undefined;
            const nextActors = actors.map((a) => {
              if (activeSeg && speakingId && a.instanceId === speakingId) {
                return {
                  ...a,
                  isTalking: true,
                  expression: nextExpr ?? a.expression,
                  movement: nextMov ?? a.movement,
                };
              }
              if (a.isTalking) {
                return { ...a, isTalking: false };
              }
              if (activeSeg && targetActor && a.instanceId === targetActor.instanceId && (nextExpr || nextMov)) {
                return {
                  ...a,
                  expression: nextExpr ?? a.expression,
                  movement: nextMov ?? a.movement,
                };
              }
              return a;
            });
            const focused = nextActors.find((a) => a.instanceId === (speakingId ?? targetActor?.instanceId ?? curr.activeActorId));
            return {
              ...curr,
              actors: nextActors,
              activeActorId: focused?.instanceId ?? curr.activeActorId,
              activeCharacterId: focused?.characterId ?? curr.activeCharacterId,
              expression: focused?.expression ?? curr.expression,
              movement: focused?.movement ?? curr.movement,
            };
          });
        }
        const totalDur = project.fullAudioDurationSec || project.timeline.duration;
        if (totalDur > 0 && audioTime >= totalDur - 0.04) {
          setIsPlaying(false);
          setIsRecording(false);
          if (!exportRef.current) stopFullTrack();
          return;
        }
      } else if (startedAudio && !isFullTrackPlaying()) {
        setIsPlaying(false);
        setIsRecording(false);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    isPlaying,
    project.fullAudioDataUrl,
    project.fullAudioDurationSec,
    project.audioSyncEnabled,
    project.audioSyncSegments,
    project.timeline.duration,
    characters,
  ]);

  const movementKeysRef = useRef<Set<string>>(new Set());
  const keyboardCtrlRef = useRef({
    handleMoveBody,
    handleAdjustArm,
    handleAdjustHead,
    handlePoseChange,
    studioMode,
    controlMode,
    selectedBoneId,
    activeCharacter,
    project,
  });
  keyboardCtrlRef.current = {
    handleMoveBody,
    handleAdjustArm,
    handleAdjustHead,
    handlePoseChange,
    studioMode,
    controlMode,
    selectedBoneId,
    activeCharacter,
    project,
  };

  useEffect(() => {
    const CONTINUOUS_KEYS = new Set([
      'w',
      'a',
      's',
      'd',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'q',
      'e',
      'j',
      'l',
      'z',
      'c',
      'shift',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (exportRef.current) {
        e.preventDefault();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isTyping || recordMode) return;

      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        if (transportRef.current.isAnyPlaying) {
          transportRef.current.pause();
        } else {
          transportRef.current.play();
        }
      } else if (key === 'r' && studioMode === 'stage') {
        e.preventDefault();
        handleResetPose();
      } else if (key === 'f' && studioMode === 'stage') {
        e.preventDefault();
        handleFlipFacing();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedKeyframeId) {
        e.preventDefault();
        handleDeleteSelectedKeyframe();
      } else if (studioMode === 'stage' && CONTINUOUS_KEYS.has(key)) {
        const limbKeys = new Set(['q', 'e', 'j', 'l', 'z', 'c']);
        if (key !== 'shift') {
          e.preventDefault();
          const alreadyMoving = [...movementKeysRef.current].some((k) => k !== 'shift');
          const isFlatLimbNoop =
            limbKeys.has(key) &&
            keyboardCtrlRef.current.activeCharacter.sourceType === 'flat-png';
          if (!alreadyMoving && !e.repeat && !isFlatLimbNoop) {
            pushHistory(keyboardCtrlRef.current.project);
          }
        }
        movementKeysRef.current.add(key);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      movementKeysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      movementKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    handleSave,
    handleUndo,
    handleRedo,
    handleResetPose,
    handleFlipFacing,
    handleDeleteSelectedKeyframe,
    selectedKeyframeId,
    studioMode,
    recordMode,
    pushHistory,
  ]);

  // Smooth 60fps keyboard loop supporting diagonal WASD/Arrow movement & simultaneous limbs
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const keys = movementKeysRef.current;
      const ctrl = keyboardCtrlRef.current;

      if (ctrl.studioMode === 'stage' && keys.size > 0) {
        const fast = keys.has('shift') ? 1.85 : 1;
        const moveSpeed = 240 * fast * dt;
        const armSpeed = 165 * fast * dt;
        const headSpeed = 120 * fast * dt;

        const arrowActive =
          keys.has('arrowleft') ||
          keys.has('arrowright') ||
          keys.has('arrowup') ||
          keys.has('arrowdown');

        if (
          ctrl.controlMode === 'detail' &&
          ctrl.selectedBoneId &&
          ctrl.activeCharacter.sourceType !== 'flat-png' &&
          arrowActive
        ) {
          const dir =
            (keys.has('arrowright') || keys.has('arrowup') ? 1 : 0) -
            (keys.has('arrowleft') || keys.has('arrowdown') ? 1 : 0);
          if (dir !== 0) {
            const delta = dir * 130 * fast * dt;
            const clamped = Number(
              clampBoneAngle(
                ctrl.activeCharacter.rig.bones,
                ctrl.selectedBoneId,
                (ctrl.project.pose[ctrl.selectedBoneId] ?? 0) + delta
              ).toFixed(1)
            );
            ctrl.handlePoseChange(
              { ...ctrl.project.pose, [ctrl.selectedBoneId]: clamped },
              ctrl.selectedBoneId,
              false
            );
          }
        } else {
          let dx = 0;
          let dy = 0;
          if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
          if (keys.has('d') || keys.has('arrowright')) dx += 1;
          if (keys.has('w') || keys.has('arrowup')) dy -= 1;
          if (keys.has('s') || keys.has('arrowdown')) dy += 1;
          if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            ctrl.handleMoveBody((dx / len) * moveSpeed, (dy / len) * moveSpeed, false);
          }
        }

        if (keys.has('q')) ctrl.handleAdjustArm('left', armSpeed, false);
        if (keys.has('e')) ctrl.handleAdjustArm('left', -armSpeed, false);
        if (keys.has('j')) ctrl.handleAdjustArm('right', armSpeed, false);
        if (keys.has('l')) ctrl.handleAdjustArm('right', -armSpeed, false);
        if (keys.has('z')) ctrl.handleAdjustHead(-headSpeed, false);
        if (keys.has('c')) ctrl.handleAdjustHead(headSpeed, false);
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateTimeline = (updater: (tl: TimelineClip) => TimelineClip) => {
    setProject((curr) => ({ ...curr, timeline: updater(curr.timeline) }));
  };

  const cancelRecordCountdown = useCallback(() => {
    if (recordCountdownRef.current !== null) {
      window.clearInterval(recordCountdownRef.current);
      recordCountdownRef.current = null;
    }
    setRecordCountdown(null);
  }, []);

  const exitRecordMode = useCallback(() => {
    cancelRecordCountdown();
    setRecordMode(false);
  }, [cancelRecordCountdown]);

  useEffect(() => {
    if (!recordMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        exitRecordMode();
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (recordCountdownRef.current !== null) {
          cancelRecordCountdown();
          return;
        }
        if (isStoryPlaying || isPlaying) {
          if (isStoryPlaying) handleStoryPlayToggle();
          if (isPlaying) {
            setIsPlaying(false);
            stopFullTrack();
          }
          return;
        }
        // Hitung mundur 3 detik sebelum mulai putar agar perekam layar siap
        let count = 3;
        setRecordCountdown(count);
        recordCountdownRef.current = window.setInterval(() => {
          count -= 1;
          if (count <= 0) {
            cancelRecordCountdown();
            unlockAudio();
            if ((storyStepsRef.current?.length ?? 0) > 0) {
              handleStoryPlayToggle();
            } else {
              setIsPlaying(true);
              if (project.fullAudioDataUrl) {
                void playFullTrack(project.fullAudioDataUrl, playheadTime).catch(() => {});
              }
            }
          } else {
            setRecordCountdown(count);
          }
        }, 1000);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelRecordCountdown();
    };
  }, [
    recordMode,
    isStoryPlaying,
    isPlaying,
    playheadTime,
    project.fullAudioDataUrl,
    cancelRecordCountdown,
    exitRecordMode,
    handleStoryPlayToggle,
  ]);

  const runSafeBatchTts = useCallback(
    async (mode: 'missing' | 'regenerate-tts') => {
      if (batchTtsBusy) return;
      const snapshotSteps = storyStepsRef.current ?? [];
      const targets = snapshotSteps.filter(
        (st) => st.action === 'talk' && Boolean(st.dialogue?.trim())
      );
      const pending =
        mode === 'regenerate-tts'
          ? targets.filter((st) => st.audioSource !== 'mic' && st.audioSource !== 'upload')
          : targets.filter((st) => !st.audioDataUrl);
      if (pending.length === 0) {
        setBatchTtsMessage(
          mode === 'regenerate-tts'
            ? 'Tidak ada baris TTS untuk dibuat ulang (rekaman mic/upload aman).'
            : 'Semua dialog sudah memiliki audio.'
        );
        return;
      }

      batchTtsCancelRef.current = false;
      setBatchTtsBusy(true);
      setBatchTtsMessage('');
      setBatchTtsProgress({
        done: 0,
        total: pending.length,
        failed: 0,
        skipped: targets.length - pending.length,
        current: '',
      });

      let done = 0;
      let failed = 0;
      let skippedChanged = 0;

      for (const st of pending) {
        if (batchTtsCancelRef.current) break;
        const stepSnap = createStepSnapshot(st);
        const dialogue = st.dialogue?.trim() ?? '';
        setBatchTtsProgress((p) => ({
          ...p,
          done,
          failed,
          current: `${st.actorLabel}: ${dialogue.slice(0, 54)}`,
        }));
        try {
          if (dialogue.length > 600) throw new Error('Dialog lebih dari 600 karakter.');
          const allowed = getAvailableTtsVoices(st.actorCharacterId, st.actorLabel);
          const saved = ttsVoicesRef.current[st.actorCharacterId];
          const selected =
            saved && allowed.some((item) => item.id === saved)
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
          const activeEffect = voiceEffectsRef.current[st.actorCharacterId] ?? 'normal';
          const activeTuning = voiceTuningRef.current[st.actorCharacterId];
          const audioPatch = {
            audioDataUrl,
            audioDurationSec: Number(audioBuffer.duration.toFixed(2)),
            durationSec: Number(
              (audioBuffer.duration / getCombinedPlaybackRate(activeEffect, activeTuning) + 0.15).toFixed(1)
            ),
            autoDuration: true,
            audioSource: 'tts' as const,
          };

          let applied = false;
          setProject((curr) => {
            const res = applyTtsAudioIfUnchanged(
              curr.storySteps ?? [],
              stepSnap,
              audioPatch,
              mode === 'regenerate-tts'
            );
            applied = res.applied;
            if (!res.applied) return curr;
            return { ...curr, storySteps: res.steps };
          });
          if (applied) done += 1;
          else skippedChanged += 1;
        } catch (err) {
          failed += 1;
          console.warn('Batch TTS gagal:', st.id, err);
        }
        setBatchTtsProgress((p) => ({ ...p, done, failed }));
      }

      setBatchTtsBusy(false);
      setBatchTtsProgress((p) => ({ ...p, current: '' }));
      const extraSkip = skippedChanged > 0 ? `, ${skippedChanged} dilewati karena diedit` : '';
      setBatchTtsMessage(
        batchTtsCancelRef.current
          ? `Dihentikan. ${done} berhasil, ${failed} gagal${extraSkip}.`
          : `Selesai. ${done} audio dibuat, ${failed} gagal, ${targets.length - pending.length} dilewati${extraSkip}.`
      );
    },
    [batchTtsBusy]
  );

  const [rightDockTab, setRightDockTab] = useState<RightDockTab | null>('naskah');
  const [dalangSubTab, setDalangSubTab] = useState<'dalang' | 'detail'>('dalang');
  const [timelineOpen, setTimelineOpen] = useState(false);

  const toggleDockTab = useCallback((tab: RightDockTab) => {
    setRightDockTab((curr) => (curr === tab ? null : tab));
  }, []);

  const isAnyPlaying = isStoryPlaying || isPlaying;

  const handleTransportPlay = useCallback(() => {
    unlockAudio();
    const preferStory =
      isStoryPlaying ||
      ((project.storySteps?.length ?? 0) > 0 && !timelineOpen && !project.fullAudioDataUrl);
    if (preferStory) {
      if (!isStoryPlaying) {
        handleStoryPlayToggle();
      }
      return;
    }
    const startAt =
      !project.timeline.loop && playheadTime >= project.timeline.duration - 0.02
        ? 0
        : playheadTime;
    if (startAt === 0 && playheadTime !== 0) {
      setPlayheadTime(0);
    }
    setIsPlaying(true);
    if (!exportRef.current && !isStoryPlaying && project.fullAudioDataUrl) {
      void playFullTrack(project.fullAudioDataUrl, startAt).catch(() => {});
    }
  }, [
    isStoryPlaying,
    project.storySteps?.length,
    timelineOpen,
    project.fullAudioDataUrl,
    project.timeline.loop,
    project.timeline.duration,
    playheadTime,
    handleStoryPlayToggle,
  ]);

  const handleTransportPause = useCallback(() => {
    if (isStoryPlaying) {
      handleStoryPlayToggle();
    }
    if (isPlaying) {
      setIsPlaying(false);
      if (!exportRef.current) stopFullTrack();
    }
  }, [isStoryPlaying, isPlaying, handleStoryPlayToggle]);

  const handleTransportStop = useCallback(() => {
    handleStoryStopReset();
    setIsPlaying(false);
    setIsRecording(false);
    setPlayheadTime(0);
    stopFullTrack();
  }, [handleStoryStopReset]);

  const transportRef = useRef({
    isAnyPlaying: false,
    play: handleTransportPlay,
    pause: handleTransportPause,
  });
  transportRef.current = {
    isAnyPlaying,
    play: handleTransportPlay,
    pause: handleTransportPause,
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121418] text-[#E6E9EF] overflow-hidden">
      {!recordMode && (
      <TopToolbar
        projectName={project.name}
        onProjectNameChange={(name) => setProject((curr) => ({ ...curr, name }))}
        onImportPng={(file) => void handleImportPng(file)}
        onSave={() => void handleSave()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onExportJson={handleExportJson}
        onImportJson={(file) => void handleImportJson(file)}
        lastSavedText={lastSavedText}
        activeDockTab={rightDockTab}
        onToggleDockTab={toggleDockTab}
        timelineOpen={timelineOpen}
        onToggleTimeline={() => setTimelineOpen((v) => !v)}
      />
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {studioMode === 'prepare' && activeCharacter.sourceImageDataUrl ? (
          <RigPrepWorkspace
            character={activeCharacter}
            onApplyRig={handleApplyRig}
            onCancel={() => setStudioMode('stage')}
            onNotify={notify}
          />
        ) : (
          <PuppetStageViewport
            ref={stageRef}
            aspectRatio={project.aspectRatio ?? '16:9'}
            onAspectRatioChange={(aspectRatio) =>
              setProject((curr) => ({ ...curr, aspectRatio }))
            }
            canExportStory={(project.storySteps?.length ?? 0) > 0}
            onExportVideo={handleExportVideo}
            character={activeCharacter}
            characters={characters}
            actors={liveActors}
            activeActorId={activeActorId}
            activeActorLabel={activeActor.label}
            transform={project.transform}
            facing={project.facing}
            cameraView={project.cameraView}
            controlMode={controlMode}
            background={project.background}
            propsList={project.props}
            activePropId={activePropId}
            speechText={project.speechText}
            showSpeechBubble={project.showSpeechBubble}
            pose={project.pose}
            expression={project.expression}
            movement={project.movement}
            movementSpeed={project.movementSpeed}
            selectedBoneId={selectedBoneId}
            characterSelected={characterSelected}
            options={stageOptions}
            isPlaying={isPlaying}
            isAnyPlaying={isAnyPlaying}
            onTransportPlay={handleTransportPlay}
            onTransportPause={handleTransportPause}
            onTransportStop={handleTransportStop}
            playheadTime={playheadTime}
            timeline={project.timeline}
            isRecording={isRecording}
            stageEmpty={(project.actors ?? []).length === 0}
            activeSubtitle={(() => {
              if (project.showVideoSubtitles === false) return undefined;
              if (storyStepIndex >= 0) {
                const currentStep = project.storySteps?.[storyStepIndex];
                if (!currentStep) return undefined;
                const explicit = currentStep.subtitleText?.trim();
                if (explicit) return explicit;
                return currentStep.action === 'talk' ? currentStep.dialogue?.trim() : undefined;
              }
              if (
                project.fullAudioDataUrl &&
                (project.audioSyncEnabled ?? true) &&
                (project.audioSyncSegments?.length ?? 0) > 0
              ) {
                const activeSeg = findActiveAudioSegment(
                  project.audioSyncSegments,
                  playheadTime
                );
                return formatSubtitleForSegment(
                  activeSeg,
                  project.showSfxSubtitles ?? true
                );
              }
              return undefined;
            })()}
            storyControls={
              storyStepIndex >= 0 && (project.storySteps?.length ?? 0) > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#181B21] border border-[#E5A035]/70 shadow-sm">
                  <span className="text-[10px] font-semibold text-[#E5A035] tabular-nums whitespace-nowrap">
                    {storyStepIndex + 1}/{project.storySteps!.length}
                  </span>
                  <span className="text-[10px] text-[#E6E9EF] max-w-[150px] truncate">
                    {formatStoryStepActorsLabel(project.storySteps![storyStepIndex])}
                  </span>
                  <button
                    type="button"
                    onClick={handleStoryPlayToggle}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#4A90D9] hover:bg-[#5c9ee2] text-[#121418] text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {isStoryPlaying ? (
                      <>
                        <Pause className="w-2.5 h-2.5" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-2.5 h-2.5" />
                        <span>Putar</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleStoryNextStep}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#E6E9EF] text-[10px] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <span>Lanjut</span>
                    <ChevronRight className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleStoryStopReset}
                    className="p-0.5 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
                    title="Hentikan cerita"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : undefined
            }
            onTransformChange={handleTransformChange}
            onPoseChange={handlePoseChange}
            onMoveBody={handleMoveBody}
            onAdjustArm={handleAdjustArm}
            onAdjustHead={handleAdjustHead}
            onCenterHead={handleCenterHead}
            onResetTransform={handleResetTransform}
            onResetPose={handleResetPose}
            onMovementChange={handleMovementChange}
            onSelectBone={setSelectedBoneId}
            onSelectCharacter={setCharacterSelected}
            onSelectActor={handleSelectActor}
            onSelectProp={setActivePropId}
            onMoveProp={handleMoveProp}
            onInteractionStart={handleInteractionStart}
            onZoomChange={setZoom}
            onTimeTick={(nextTime) => {
              if (
                isPlaying &&
                project.fullAudioDataUrl &&
                (project.audioSyncEnabled ?? true) &&
                isFullTrackPlaying()
              ) {
                return;
              }
              setPlayheadTime(nextTime);
              if (!project.timeline.loop && nextTime >= project.timeline.duration) {
                setIsPlaying(false);
                setIsRecording(false);
                if (!exportRef.current) stopFullTrack();
              }
            }}
            onOpenPrepareRig={() => setStudioMode('prepare')}
            onCameraViewChange={handleCameraViewChange}
            onFlipFacing={handleFlipFacing}
            onTidyActors={handleTidyActors}
            onControlModeChange={setControlMode}
            autoCameraFocus={project.autoCameraFocus ?? true}
            onToggleAutoCameraFocus={() =>
              setProject((curr) => ({
                ...curr,
                autoCameraFocus: curr.autoCameraFocus === false ? true : false,
              }))
            }
            recordMode={recordMode}
            onEnterRecordMode={() => {
              setRecordMode(true);
            }}
            onToggleLightMode={() =>
              setStageOptions((prev) => ({ ...prev, lightMode: !prev.lightMode }))
            }
            onToggleShowFps={() =>
              setStageOptions((prev) => ({ ...prev, showFps: !prev.showFps }))
            }
          />
        )}

        {!recordMode && rightDockTab !== null && (
        <aside className="w-[340px] shrink-0 bg-[#181B21] border-l border-[#2A303B] flex flex-col min-h-0">
          <div className="h-8 shrink-0 px-2.5 bg-[#14171D] border-b border-[#2A303B] flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#E6E9EF] truncate">
              {
                {
                  naskah: 'Naskah Cerita & Suara',
                  karakter: 'Daftar Karakter',
                  latar: 'Latar & Cuaca',
                  properti: 'Properti Panggung',
                  dalang: 'Dalang & Sendi',
                }[rightDockTab]
              }
            </span>
            <button
              type="button"
              onClick={() => setRightDockTab(null)}
              className="inline-flex items-center justify-center w-5 h-5 rounded hover:bg-[#272D37] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
              title="Tutup panel samping agar panggung lebih luas"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(rightDockTab === 'karakter' ||
            rightDockTab === 'latar' ||
            rightDockTab === 'properti') && (
            <CharacterLibrary
              controlledTab={rightDockTab}
              hideTopTabs
              characters={characters}
              activeCharacterId={activeCharacter.id}
              actors={liveActors}
              activeActorId={activeActorId}
              studioMode={studioMode}
              stageOptions={stageOptions}
              zoom={zoom}
              background={project.background}
              propsList={project.props}
              activePropId={activePropId}
              onSelectCharacter={(id) => {
                const char = characters.find((c) => c.id === id);
                setProject((curr) => {
                  const synced = syncActiveActor(curr);
                  const zeroPose = createZeroPose();
                  const list = (synced.actors ?? []).map((a) =>
                    a.instanceId === synced.activeActorId
                      ? {
                          ...a,
                          characterId: id,
                          label: char ? getShortCharName(char.name) : a.label,
                          pose: zeroPose,
                          movement: 'idle' as MovementId,
                        }
                      : a
                  );
                  return {
                    ...synced,
                    activeCharacterId: id,
                    actors: list,
                    pose: zeroPose,
                    movement: 'idle',
                  };
                });
                setStudioMode('stage');
                setSelectedBoneId(null);
              }}
              onAddActorToStage={handleAddActorToStage}
              onSelectActor={handleSelectActor}
              onRemoveActor={handleRemoveActor}
              onImportPng={(file) => void handleImportPng(file)}
              onImportSidePng={(id, file) => void handleImportSidePng(id, file)}
              onRemoveSidePng={handleRemoveSidePng}
              onDuplicateCharacter={handleDuplicateCharacter}
              onRenameCharacter={handleRenameCharacter}
              onDeleteCharacter={handleDeleteCharacter}
              onOpenPrepareRig={() => {
                if (activeCharacter.sourceImageDataUrl) {
                  setIsPlaying(false);
                  setIsRecording(false);
                  setStudioMode('prepare');
                }
              }}
              onBackToStage={() => setStudioMode('stage')}
              onToggleStageOption={(key) =>
                setStageOptions((prev) => ({ ...prev, [key]: !prev[key] }))
              }
              onWeatherChange={(weather) =>
                setStageOptions((prev) => ({ ...prev, weather }))
              }
              onZoomChange={(z) => {
                setZoom(z);
                stageRef.current?.setZoom(z);
              }}
              onResetCamera={() => stageRef.current?.resetCamera()}
              onBackgroundPresetChange={handleBackgroundPresetChange}
              onUploadBackground={(file) => void handleUploadBackground(file)}
              onAddImageProp={(file) => void handleAddImageProp(file)}
              onAddTextProp={handleAddTextProp}
              onAddBuiltinProp={handleAddBuiltinProp}
              activeActorLabel={activeActor.label}
              onSelectProp={setActivePropId}
              onUpdateProp={handleUpdateProp}
              onDeleteProp={handleDeleteProp}
              ttsVoices={project.ttsVoices ?? {}}
              voiceEffects={project.voiceEffects ?? {}}
              onTtsVoiceChange={(characterId, voice) =>
                setProject((curr) => ({
                  ...curr,
                  ttsVoices: { ...curr.ttsVoices, [characterId]: voice },
                }))
              }
              onVoiceEffectChange={(characterId, effect) =>
                setProject((curr) => ({
                  ...curr,
                  voiceEffects: { ...curr.voiceEffects, [characterId]: effect },
                  storySteps: recalcStepDurationsForEffect(
                    curr.storySteps,
                    characterId,
                    effect,
                    curr.voiceTuning?.[characterId]
                  ),
                }))
              }
              onPreviewCharacterVoice={(characterId, characterName) => {
                const shortName = getShortCharName(characterName);
                speakCharacterLine(
                  `Halo, aku ${shortName}!`,
                  characterId,
                  shortName,
                  true,
                  undefined,
                  ttsVoicesRef.current[characterId],
                  1,
                  voiceTuningRef.current[characterId]
                );
              }}
            />
          )}

          {(rightDockTab === 'naskah' || rightDockTab === 'dalang') && (
          <VoiceContext.Provider
            value={{
            effects: project.voiceEffects ?? {},
            setEffect: (characterId, effect) =>
              setProject((curr) => ({
                ...curr,
                voiceEffects: { ...curr.voiceEffects, [characterId]: effect },
                storySteps: recalcStepDurationsForEffect(
                  curr.storySteps,
                  characterId,
                  effect,
                  curr.voiceTuning?.[characterId]
                ),
              })),
            tuning: project.voiceTuning ?? {},
            setTuning: (characterId, tuning) =>
              setProject((curr) => ({
                ...curr,
                voiceTuning: { ...curr.voiceTuning, [characterId]: tuning },
                storySteps: recalcStepDurationsForEffect(
                  curr.storySteps,
                  characterId,
                  curr.voiceEffects?.[characterId] ?? 'normal',
                  tuning
                ),
              })),
            previewVoice: (characterId, label, overrideTuning) => {
              unlockAudio();
              const activeEffect = voiceEffectsRef.current[characterId] ?? 'normal';
              const activeTuning = overrideTuning ?? voiceTuningRef.current[characterId];
              const sampleStep = (storyStepsRef.current ?? []).find(
                (s) => s.action === 'talk' && s.actorCharacterId === characterId && s.audioDataUrl
              );
              if (sampleStep?.audioDataUrl) {
                playClip(sampleStep.audioDataUrl, activeEffect, true, 1, activeTuning);
              } else {
                speakCharacterLine(
                  `Halo, aku ${label}!`,
                  characterId,
                  label,
                  true,
                  undefined,
                  ttsVoicesRef.current[characterId],
                  1,
                  activeTuning
                );
              }
            },
            ttsVoices: project.ttsVoices ?? {},
            setTtsVoice: (characterId, voice) =>
              setProject((curr) => ({
                ...curr,
                ttsVoices: { ...curr.ttsVoices, [characterId]: voice },
              })),
            updateStep: (stepId, patch) =>
              setProject((curr) => ({
                ...curr,
                storySteps: (curr.storySteps ?? []).map((s) =>
                  s.id === stepId ? { ...s, ...patch } : s
                ),
              })),
          }}
        >
        <ControlsPanel
          controlledTab={rightDockTab === 'naskah' ? 'naskah' : dalangSubTab}
          onControlledTabChange={(next) => {
            if (next === 'naskah') {
              setRightDockTab('naskah');
            } else {
              setDalangSubTab(next);
              setRightDockTab('dalang');
            }
          }}
          hideTabBar
          character={activeCharacter}
          activeActorLabel={activeActor.label}
          controlMode={controlMode}
          transform={project.transform}
          pose={project.pose}
          selectedBoneId={selectedBoneId}
          expression={project.expression}
          movement={project.movement}
          movementSpeed={project.movementSpeed}
          speechText={project.speechText}
          showSpeechBubble={project.showSpeechBubble}
          onTransformChange={handleTransformChange}
          onResetTransform={handleResetTransform}
          onPoseChange={handlePoseChange}
          onInteractionStart={handleInteractionStart}
          onSelectBone={setSelectedBoneId}
          onResetPose={handleResetPose}
          onExpressionChange={handleExpressionChange}
          onMovementChange={handleMovementChange}
          onMovementSpeedChange={(speed) =>
            setProject((curr) => ({ ...curr, movementSpeed: speed }))
          }
          onSpeechTextChange={(speechText) =>
            setProject((curr) => ({
              ...curr,
              speechText,
              showSpeechBubble: speechText.trim().length > 0 ? true : curr.showSpeechBubble,
            }))
          }
          onToggleSpeechBubble={(showSpeechBubble) =>
            setProject((curr) => ({ ...curr, showSpeechBubble }))
          }
          onToggleFaceOverlay={handleToggleFaceOverlay}
          characters={characters}
          activeStageCharacterIds={(project.actors ?? []).map((a) => a.characterId)}
          storyRawText={project.storyRawText ?? ''}
          storySteps={project.storySteps ?? []}
          storyStepIndex={storyStepIndex}
          isStoryPlaying={isStoryPlaying}
          onStoryRawTextChange={(storyRawText) =>
            setProject((curr) => ({ ...curr, storyRawText }))
          }
          onStoryStepsChange={(storySteps) => {
            if (storySteps.length === 0 || storyStepIndex >= storySteps.length) {
              cancelStoryTimers();
              storyRemainingMsRef.current = null;
              storyTweensRef.current = [];
              setIsStoryPlaying(false);
              setStoryStepIndex(-1);
              stopAllStorySpeaking();
            }
            setProject((curr) => ({ ...curr, storySteps }));
          }}
          storySpeed={storySpeed}
          onStorySpeedChange={(nextSpeed) =>
            setProject((curr) => ({ ...curr, storySpeed: nextSpeed }))
          }
          onStoryPlayToggle={handleStoryPlayToggle}
          onStoryNextStep={handleStoryNextStep}
          onStoryStopReset={handleStoryStopReset}
          onNewVideo={handleNewVideo}
          onStoryJumpToStep={handleStoryJumpToStep}
          onSyncStoryTimeline={(parsedSteps) => {
            setStoryStepIndex(-1);
            setActivePropId(null);
            setSelectedBoneId(null);
            setCharacterSelected(false);
            const firstCharId = parsedSteps.find((s) => s.actorCharacterId)?.actorCharacterId;
            setProject((curr) => ({
              ...curr,
              activeCharacterId: firstCharId ?? curr.activeCharacterId,
              actors: [],
              activeActorId: undefined,
              props: [],
              speechText: '',
              showSpeechBubble: false,
              pose: createZeroPose(),
              expression: 'neutral',
              movement: 'idle',
              transform: { ...DEFAULT_TRANSFORM },
              timeline: buildTimelineFromStorySteps(parsedSteps, curr.timeline, {}),
            }));
            notify(
              `Timeline berurutan disusun (${parsedSteps.length} adegan dengan transisi easing).`
            );
          }}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          bgmEnabled={bgmEnabled}
          bgmVolume={bgmVolume}
          onToggleBgm={() => {
            setBgmEnabled((prev) => {
              const next = !prev;
              try {
                window.localStorage.setItem('puppet-studio-bgm-enabled', next ? '1' : '0');
              } catch {
                // abaikan
              }
              if (!next) stopMoodMusic(0.25);
              return next;
            });
          }}
          onBgmVolumeChange={(vol) => {
            const clamped = Math.max(0, Math.min(1, vol));
            setBgmVolume(clamped);
            setMoodMusicVolume(clamped);
            try {
              window.localStorage.setItem('puppet-studio-bgm-volume', String(clamped));
            } catch {
              // abaikan
            }
          }}
          onPreviewBgm={(mood: MoodMusicId) => {
            unlockAudio();
            if (mood === 'mati') {
              stopMoodMusic(0.3);
            } else {
              playMoodMusic(mood, bgmVolumeRef.current);
            }
          }}
          onSpeakNow={handleSpeakNow}
          batchTts={{
            busy: batchTtsBusy,
            done: batchTtsProgress.done,
            total: batchTtsProgress.total,
            failed: batchTtsProgress.failed,
            skipped: batchTtsProgress.skipped,
            current: batchTtsProgress.current,
            message: batchTtsMessage,
            onRun: (mode) => void runSafeBatchTts(mode),
            onCancel: () => {
              batchTtsCancelRef.current = true;
            },
          }}
        />
        </VoiceContext.Provider>
          )}
        </aside>
        )}
      </div>

      {!recordMode && timelineOpen && (
      <div className="max-h-[42vh] shrink-0 border-t border-[#2A303B] bg-[#16191F] flex flex-col overflow-hidden">
        <div className="h-7 shrink-0 px-3 bg-[#14171D] border-b border-[#2A303B] flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#E6E9EF]">
            Timeline Keyframe & Audio Full
          </span>
          <button
            type="button"
            onClick={() => setTimelineOpen(false)}
            className="inline-flex items-center justify-center w-5 h-5 rounded hover:bg-[#272D37] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
            title="Tutup panel Timeline & Audio"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="px-3 py-2 border-b border-[#2A303B] bg-[#16191F] flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#E6E9EF]">Audio Full (Master Track)</div>
          <div className="text-[10px] text-[#8D96A5]">Impor MP3/WAV (ideal ≤ 60 detik). Video, lip-sync, dan subtitle akan mengikuti detik asli audio ini.</div>
        </div>
        <label className="px-3 py-1.5 rounded bg-[#2869A8] hover:bg-[#347DBF] text-white text-xs font-semibold cursor-pointer">
          Import Audio Full
          <input
            type="file"
            accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/*,.mp3,.wav"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (!file.type.startsWith('audio/') && !/\.(mp3|wav)$/i.test(file.name)) {
                notify('Pilih file audio MP3 atau WAV.', true);
                event.target.value = '';
                return;
              }
              if (file.size > MAX_FULL_AUDIO_BYTES) {
                notify('Ukuran Audio Full maksimal 10 MB.', true);
                event.target.value = '';
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                const dataUrl = String(reader.result || '');
                const audio = new Audio();
                audio.onloadedmetadata = () => {
                  const dur = Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : undefined;
                  setProject((current) => ({
                    ...current,
                    fullAudioDataUrl: dataUrl,
                    fullAudioName: file.name,
                    fullAudioDurationSec: dur,
                    audioSyncEnabled: true,
                    showVideoSubtitles: current.showVideoSubtitles ?? true,
                    showSfxSubtitles: current.showSfxSubtitles ?? true,
                    audioSyncSegments: [],
                    audioSyncSummary: undefined,
                    audioSyncNotes: undefined,
                    timeline: dur
                      ? { ...current.timeline, duration: Math.max(4, Math.ceil(dur)), loop: false }
                      : current.timeline,
                  }));
                  setPlayheadTime(0);
                  notify(`Audio Full berhasil dimuat: ${file.name}${dur ? ` (${dur.toFixed(1)}d)` : ''}`);
                };
                audio.onerror = () => notify('File audio tidak dapat dibaca browser.', true);
                audio.src = dataUrl;
              };
              reader.onerror = () => notify('Gagal membaca file audio.', true);
              reader.readAsDataURL(file);
              event.target.value = '';
            }}
          />
        </label>
        {project.fullAudioDataUrl && (
          <>
            <span className="max-w-[180px] truncate text-[11px] text-[#B8C3D2]" title={project.fullAudioName}>{project.fullAudioName || 'Audio terpasang'}</span>
            <audio controls preload="metadata" src={project.fullAudioDataUrl} className="h-8 max-w-[220px]" />
            <button
              type="button"
              onClick={() => {
                stopFullTrack();
                setProject((current) => ({
                  ...current,
                  fullAudioDataUrl: undefined,
                  fullAudioName: undefined,
                  fullAudioDurationSec: undefined,
                  audioSyncSegments: [],
                  audioSyncSummary: undefined,
                  audioSyncNotes: undefined,
                  audioSyncEnabled: false,
                }));
              }}
              className="px-2 py-1 rounded border border-[#713B42] text-[#F0A6AA] text-[11px] hover:bg-[#3A2024] cursor-pointer"
            >
              Hapus Audio
            </button>
          </>
        )}
      </div>
      <AudioDirectorPanel
        audioDataUrl={project.fullAudioDataUrl}
        audioName={project.fullAudioName}
        audioDurationSec={project.fullAudioDurationSec}
        characters={characters}
        activeCharacterId={activeCharacter.id}
        segments={project.audioSyncSegments ?? []}
        summary={project.audioSyncSummary}
        notes={project.audioSyncNotes}
        audioSyncEnabled={project.audioSyncEnabled ?? true}
        showVideoSubtitles={project.showVideoSubtitles ?? true}
        showSfxSubtitles={project.showSfxSubtitles ?? true}
        playheadTime={playheadTime}
        onSegmentsChange={(audioSyncSegments, audioSyncSummary, audioSyncNotes) =>
          setProject((curr) => ({
            ...curr,
            audioSyncSegments,
            audioSyncSummary,
            audioSyncNotes,
          }))
        }
        onToggleAudioSync={(audioSyncEnabled) =>
          setProject((curr) => ({ ...curr, audioSyncEnabled }))
        }
        onToggleVideoSubtitles={(showVideoSubtitles) =>
          setProject((curr) => ({ ...curr, showVideoSubtitles }))
        }
        onToggleSfxSubtitles={(showSfxSubtitles) =>
          setProject((curr) => ({ ...curr, showSfxSubtitles }))
        }
        onSeek={(timeSec) => {
          setPlayheadTime(timeSec);
          if (isPlaying && project.fullAudioDataUrl) {
            void playFullTrack(project.fullAudioDataUrl, timeSec).catch(() => {});
          }
        }}
        onApplyToProject={({ segments, scriptText, durationSec, summary, notes }) => {
          setProject((curr) => {
            const actorMap: Record<string, string> = {};
            for (const a of curr.actors ?? []) {
              actorMap[a.characterId] = a.instanceId;
            }
            const converted = audioSegmentsToStorySteps(
              segments,
              characters,
              curr.activeCharacterId
            );
            const syncedTimeline = buildTimelineFromAudioSegments(
              segments,
              durationSec,
              characters,
              actorMap,
              curr.timeline
            );
            return {
              ...curr,
              audioSyncSegments: segments,
              audioSyncSummary: summary,
              audioSyncNotes: notes,
              audioSyncEnabled: true,
              showVideoSubtitles: true,
              fullAudioDurationSec: Number(durationSec.toFixed(2)),
              storyRawText: scriptText || converted.scriptText || curr.storyRawText,
              storySteps: converted.steps.length > 0 ? converted.steps : curr.storySteps,
              timeline: syncedTimeline,
            };
          });
          setPlayheadTime(0);
          notify(
            `Sinkronisasi diterapkan (${segments.length} segmen terkunci ke audio ${durationSec.toFixed(1)}d). Tekan Putar untuk cek subtitle & lip-sync!`
          );
        }}
      />
      <TimelinePanel
        clip={project.timeline}
        playheadTime={playheadTime}
        isPlaying={isPlaying}
        isRecording={isRecording}
        selectedKeyframeId={selectedKeyframeId}
        onSeek={(time) => setPlayheadTime(time)}
        onToggleRecord={handleToggleRecord}
        onAddKeyframe={handleAddKeyframe}
        onSelectKeyframe={setSelectedKeyframeId}
        onDeleteSelectedKeyframe={handleDeleteSelectedKeyframe}
        onClearTimeline={handleClearTimeline}
        onToggleLoop={() => updateTimeline((tl) => ({ ...tl, loop: !tl.loop }))}
        onDurationChange={(duration) => {
          updateTimeline((tl) => ({
            ...tl,
            duration,
            keyframes: tl.keyframes.filter((k) => k.time <= duration),
          }));
          if (playheadTime > duration) setPlayheadTime(duration);
        }}
        onMoveKeyframe={handleMoveKeyframe}
        onChangeKeyframeEasing={handleChangeKeyframeEasing}
      />
        </div>
      </div>
      )}

      {/* Indikator progres Auto TTS yang selalu terlihat meski pindah tab */}
      {batchTtsBusy && !recordMode && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[#181B21]/95 border border-[#4A90D9]/70 shadow-xl text-[11px] max-w-[92vw]">
          <span className="font-semibold text-[#7BB6F0] whitespace-nowrap">
            TTS {batchTtsProgress.done + batchTtsProgress.failed}/{batchTtsProgress.total}
          </span>
          <span className="truncate max-w-[240px] text-[#C8CFD9]">
            {batchTtsProgress.current || 'Memproses suara…'}
          </span>
          <button
            type="button"
            onClick={() => {
              batchTtsCancelRef.current = true;
            }}
            className="px-2 py-0.5 rounded bg-[#D94B4B]/20 hover:bg-[#D94B4B]/40 border border-[#D94B4B]/60 text-[#F5C6C6] font-semibold cursor-pointer whitespace-nowrap"
          >
            Hentikan
          </button>
        </div>
      )}

      {/* Overlay Mode Rekam: hitung mundur 3-2-1 saat tekan Spasi */}
      {recordMode && recordCountdown !== null && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 pointer-events-none">
          <div className="w-28 h-28 rounded-full bg-[#E5A035]/95 text-[#121418] flex items-center justify-center text-6xl font-bold shadow-2xl">
            {recordCountdown}
          </div>
        </div>
      )}

      {/* Kunci layar selama merekam agar hasil tidak terganggu */}
      {exporting && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-lg bg-[#181B21] border border-[#D94B4B] text-xs whitespace-nowrap">
            <span>Merekam video… jangan pindah tab atau mengubah ukuran jendela.</span>
            <button
              type="button"
              onClick={() => void finishExport(false)}
              className="px-2 py-0.5 rounded bg-[#D94B4B] text-white font-semibold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed ${timelineOpen ? 'bottom-[44vh]' : 'bottom-4'} left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md border text-[11px] font-medium shadow-lg ${
            toast.isError
              ? 'bg-[#2A191A] border-[#D94B4B] text-[#F5C6C6]'
              : 'bg-[#1F242C] border-[#3B4352] text-[#E6E9EF]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
