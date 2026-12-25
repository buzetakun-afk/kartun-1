import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronRight, Pause, Play, X } from 'lucide-react';
import {
  BackgroundPresetId,
  BoneId,
  CameraViewId,
  CharacterAsset,
  ControlMode,
  EasingType,
  ExpressionId,
  HistorySnapshot,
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
} from './types/puppet';
import {
  DEFAULT_TRANSFORM,
  clampBoneAngle,
  clonePose,
  createZeroPose,
  getBoneGroup,
} from './engine/skeleton';
import { createBuiltinCharacters } from './engine/characterCatalog';
import {
  createDefaultTimeline,
  createPoseKeyframes,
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
import { TopToolbar } from './components/TopToolbar';
import { CharacterLibrary } from './components/CharacterLibrary';
import {
  PuppetStageHandle,
  PuppetStageViewport,
} from './components/PuppetStageViewport';
import { RigPrepWorkspace } from './components/RigPrepWorkspace';
import { ControlsPanel } from './components/ControlsPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { applyArmLiftDelta } from './components/DalangControlPad';
import {
  speakCharacterLine,
  stopCharacterSpeech,
} from './engine/voiceEngine';
import {
  VideoRecorder,
  downloadBlob,
  startVideoRecorder,
} from './engine/videoExport';
import {
  effectRate,
  loadClip,
  playClip,
  startAudioCapture,
  stopAudioCapture,
  unlockAudio,
} from './engine/voiceAudio';
import { VoiceContext } from './components/VoiceRow';

const VOICE_STORAGE_KEY = 'puppet_studio_voice_enabled';

const MAX_HISTORY = 50;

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
    showBones: true,
    showGrid: false,
    showCheckerboard: false,
    showSelectionBox: true,
    showWayangRods: true,
  });

  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);
  const stageRef = useRef<PuppetStageHandle>(null);
  const toastTimerRef = useRef<number | null>(null);
  const recordSampleTimeRef = useRef<number>(0);
  const storyTimerRef = useRef<number | null>(null);
  const storyMoveRafRef = useRef<number | null>(null);
  const storyCharactersRef = useRef<CharacterAsset[]>(characters);
  storyCharactersRef.current = characters;
  const storyStepsRef = useRef<StoryStep[]>(project.storySteps ?? []);
  storyStepsRef.current = project.storySteps ?? [];
  const voiceEffectsRef = useRef(project.voiceEffects ?? {});
  voiceEffectsRef.current = project.voiceEffects ?? {};
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;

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
        cameraView: synced.cameraView,
        facing: synced.facing,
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

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const currentSnap = makeSnapshot(project);
    setPast((prev) => prev.slice(0, -1));
    setFuture((f) => [currentSnap, ...f.slice(0, MAX_HISTORY - 1)]);
    setProject((curr) => ({
      ...curr,
      transform: previous.transform,
      pose: previous.pose,
      expression: previous.expression,
      movement: previous.movement,
      cameraView: previous.cameraView,
      facing: previous.facing,
      props: previous.props,
      background: previous.background,
      timeline: previous.timeline,
      activeCharacterId: previous.activeCharacterId,
      actors: previous.actors ?? curr.actors,
      activeActorId: previous.activeActorId ?? curr.activeActorId,
    }));
  }, [past, project, makeSnapshot]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const currentSnap = makeSnapshot(project);
    setFuture((prev) => prev.slice(1));
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), currentSnap]);
    setProject((curr) => ({
      ...curr,
      transform: next.transform,
      pose: next.pose,
      expression: next.expression,
      movement: next.movement,
      cameraView: next.cameraView,
      facing: next.facing,
      props: next.props,
      background: next.background,
      timeline: next.timeline,
      activeCharacterId: next.activeCharacterId,
      actors: next.actors ?? curr.actors,
      activeActorId: next.activeActorId ?? curr.activeActorId,
    }));
  }, [future, project, makeSnapshot]);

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
      const offsetSlots = [-230, 230, -120, 120, -340, 340, 0];
      setProject((curr) => {
        const synced = syncActiveActor(curr);
        const list = synced.actors ?? [];
        const spawnX = offsetSlots[list.length % offsetSlots.length] ?? 180;
        const sameCount = list.filter((a) => a.characterId === characterId).length;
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
          actors: [...list, newActor],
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
  }, []);

  useEffect(() => {
    return () => cancelStoryTimers();
  }, [cancelStoryTimers]);

  const stopAllStorySpeaking = useCallback(() => {
    stopCharacterSpeech();
    setProject((curr) => {
      const synced = syncActiveActor(curr);
      const list = (synced.actors ?? []).map((a) => ({
        ...a,
        showSpeechBubble: false,
        isTalking: false,
        expression: a.expression === 'talking' ? ('neutral' as ExpressionId) : a.expression,
        movement:
          a.movement === 'walk' || a.movement === 'run'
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
          : synced.movement === 'walk' || synced.movement === 'run'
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
      setIsPlaying(false);
      setStudioMode('stage');

      const tweenBox: {
        value: {
          actorInstanceId: string;
          fromX: number;
          toX: number;
          durationMs: number;
        } | null;
      } = { value: null };

      const pickSpawnX = (existing: StageActor[]): number => {
        const candidates = [-320, 320, -210, 210, -100, 100, 0];
        if (existing.length === 0) return -240;
        let best = 220;
        let bestDist = -1;
        for (const cx of candidates) {
          const minDist = Math.min(...existing.map((e) => Math.abs(e.transform.x - cx)));
          if (minDist > bestDist) {
            bestDist = minDist;
            best = cx;
          }
        }
        return best;
      };

      const makeSpawnActor = (charId: string, existing: StageActor[]): StageActor => {
        const char = storyCharactersRef.current.find((c) => c.id === charId);
        const label = char ? getShortCharName(char.name) : 'Karakter';
        const spawnX = pickSpawnX(existing);
        return {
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
        };
      };

      // flushSync: hitung tujuan perpindahan SEKARANG, sebelum tweenBox dicek di bawah
      flushSync(() => setProject((curr) => {
        const synced = syncActiveActor(curr);
        let list = [...(synced.actors ?? [])];
        if (list.length === 0) {
          const char = storyCharactersRef.current.find(
            (c) => c.id === synced.activeCharacterId
          );
          list = [
            {
              instanceId: synced.activeActorId ?? 'actor-main',
              characterId: synced.activeCharacterId,
              label: char ? getShortCharName(char.name) : 'Karakter',
              transform: { ...synced.transform },
              facing: synced.facing,
              pose: clonePose(synced.pose),
              expression: synced.expression,
              movement: synced.movement,
              movementSpeed: synced.movementSpeed,
              speechText: synced.speechText,
              showSpeechBubble: synced.showSpeechBubble,
            },
          ];
        }

        // Stop previous speech bubbles & talking mouths cleanly
        list = list.map((a) => ({
          ...a,
          showSpeechBubble: false,
          isTalking: false,
          expression: a.expression === 'talking' ? ('neutral' as ExpressionId) : a.expression,
          movement:
            a.movement === 'walk' || a.movement === 'run'
              ? ('idle' as MovementId)
              : a.movement,
        }));

        // Auto-spawn acting character if missing
        let actorIdx = list.findIndex((a) => a.characterId === step.actorCharacterId);
        if (actorIdx === -1) {
          const spawned = makeSpawnActor(step.actorCharacterId, list);
          list.push(spawned);
          actorIdx = list.length - 1;
        }

        // Auto-spawn target character if mentioned & missing
        let targetIdx = -1;
        if (step.targetCharacterId && step.targetCharacterId !== step.actorCharacterId) {
          targetIdx = list.findIndex((a) => a.characterId === step.targetCharacterId);
          if (targetIdx === -1) {
            const spawnedTarget = makeSpawnActor(step.targetCharacterId, list);
            list.push(spawnedTarget);
            targetIdx = list.length - 1;
          }
        }

        const actor = { ...list[actorIdx], transform: { ...list[actorIdx].transform } };
        const target = targetIdx >= 0 ? { ...list[targetIdx] } : null;
        const otherActor = target ?? list.find((_, idx) => idx !== actorIdx) ?? null;

        if (step.action === 'approach' && target) {
          const side = actor.transform.x <= target.transform.x ? -1 : 1;
          const desiredX = Math.max(-420, Math.min(420, target.transform.x + side * 165));
          const dir: 1 | -1 = target.transform.x >= actor.transform.x ? 1 : -1;
          actor.facing = dir;
          target.facing = dir === 1 ? -1 : 1;
          actor.movement = step.movement === 'run' ? 'run' : 'walk';
          if (step.expression) actor.expression = step.expression;
          if (Math.abs(desiredX - actor.transform.x) > 8) {
            tweenBox.value = {
              actorInstanceId: actor.instanceId,
              fromX: actor.transform.x,
              toX: desiredX,
              durationMs: Math.max(550, Math.min(1800, step.durationSec * 820)),
            };
          } else {
            actor.movement = 'idle';
          }
          list[targetIdx] = target;
        } else if (step.action === 'away' && target) {
          const awayDir: 1 | -1 = actor.transform.x <= target.transform.x ? -1 : 1;
          const desiredX = Math.max(-420, Math.min(420, actor.transform.x + awayDir * 190));
          actor.facing = awayDir;
          actor.movement = step.movement === 'run' ? 'run' : 'walk';
          if (step.expression) actor.expression = step.expression;
          if (Math.abs(desiredX - actor.transform.x) > 8) {
            tweenBox.value = {
              actorInstanceId: actor.instanceId,
              fromX: actor.transform.x,
              toX: desiredX,
              durationMs: Math.max(550, Math.min(1800, step.durationSec * 820)),
            };
          } else {
            actor.movement = 'idle';
          }
        } else if (step.action === 'face' && target) {
          const dir: 1 | -1 = target.transform.x >= actor.transform.x ? 1 : -1;
          actor.facing = dir;
          target.facing = dir === 1 ? -1 : 1;
          if (step.expression) actor.expression = step.expression;
          actor.movement = 'idle';
          list[targetIdx] = target;
        } else if (step.action === 'move-left') {
          const desiredX = Math.max(-420, actor.transform.x - 190);
          actor.facing = -1;
          actor.movement = step.movement ?? 'walk';
          tweenBox.value = {
            actorInstanceId: actor.instanceId,
            fromX: actor.transform.x,
            toX: desiredX,
            durationMs: Math.max(550, Math.min(1500, step.durationSec * 800)),
          };
        } else if (step.action === 'move-right') {
          const desiredX = Math.min(420, actor.transform.x + 190);
          actor.facing = 1;
          actor.movement = step.movement ?? 'walk';
          tweenBox.value = {
            actorInstanceId: actor.instanceId,
            fromX: actor.transform.x,
            toX: desiredX,
            durationMs: Math.max(550, Math.min(1500, step.durationSec * 800)),
          };
        } else if (step.action === 'center') {
          const desiredX = 0;
          actor.facing = desiredX >= actor.transform.x ? 1 : -1;
          actor.movement = step.movement ?? 'walk';
          if (Math.abs(desiredX - actor.transform.x) > 8) {
            tweenBox.value = {
              actorInstanceId: actor.instanceId,
              fromX: actor.transform.x,
              toX: desiredX,
              durationMs: Math.max(550, Math.min(1500, step.durationSec * 800)),
            };
          } else {
            actor.movement = 'idle';
          }
        } else if (step.action === 'talk') {
          if (otherActor) {
            const dir: 1 | -1 = otherActor.transform.x >= actor.transform.x ? 1 : -1;
            actor.facing = dir;
            if (target && targetIdx >= 0) {
              target.facing = dir === 1 ? -1 : 1;
              list[targetIdx] = target;
            }
          }
          actor.movement = step.movement ?? 'idle';
          actor.expression = step.expression ?? 'talking';
          actor.isTalking = true;
          actor.speechText = step.dialogue ?? 'Halo!';
          actor.showSpeechBubble = true;
          if (step.audioDataUrl) {
            playClip(
              step.audioDataUrl,
              voiceEffectsRef.current[actor.characterId],
              voiceEnabledRef.current
            );
          } else if (!exportRef.current) {
            speakCharacterLine(
              actor.speechText,
              actor.characterId,
              actor.label,
              voiceEnabledRef.current
            );
          }
        } else if (step.action === 'action') {
          actor.movement = step.movement ?? 'idle';
          if (step.expression) actor.expression = step.expression;
          // Jalan/lari tanpa tujuan: melangkah ke arah hadap, kecuali "di tempat"
          const travels = actor.movement === 'walk' || actor.movement === 'run';
          if (travels && !/di ?tempat/i.test(step.rawText ?? '')) {
            const fromX = actor.transform.x;
            const limit = (x: number) => Math.max(-420, Math.min(420, x));
            let toX = limit(fromX + actor.facing * 190);
            if (Math.abs(toX - fromX) < 40) {
              actor.facing = actor.facing === 1 ? -1 : 1;
              toX = limit(fromX + actor.facing * 190);
            }
            tweenBox.value = {
              actorInstanceId: actor.instanceId,
              fromX,
              toX,
              durationMs: Math.max(550, Math.min(1800, step.durationSec * 820)),
            };
          }
        } else if (step.action === 'expression') {
          actor.expression = step.expression ?? 'neutral';
          actor.movement = 'idle';
        }

        list[actorIdx] = actor;

        return {
          ...synced,
          actors: list,
          activeActorId: actor.instanceId,
          activeCharacterId: actor.characterId,
          transform: { ...actor.transform },
          facing: actor.facing,
          pose: clonePose(actor.pose),
          expression: actor.expression,
          movement: actor.movement,
          movementSpeed: actor.movementSpeed,
          speechText: actor.speechText,
          showSpeechBubble: actor.showSpeechBubble,
        };
      }));

      if (tweenBox.value) {
        const meta = tweenBox.value;
        const start = performance.now();
        const tick = (now: number) => {
          const rawT = Math.min(1, (now - start) / meta.durationMs);
          const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          const nx = Number((meta.fromX + (meta.toX - meta.fromX) * eased).toFixed(1));
          const done = rawT >= 1;
          setProject((curr) => {
            const isTargetActive = curr.activeActorId === meta.actorInstanceId;
            const list = (curr.actors ?? []).map((a) =>
              a.instanceId === meta.actorInstanceId
                ? {
                    ...a,
                    transform: { ...a.transform, x: nx },
                    movement: done ? ('idle' as MovementId) : a.movement,
                  }
                : a
            );
            return {
              ...curr,
              actors: list,
              transform: isTargetActive ? { ...curr.transform, x: nx } : curr.transform,
              movement: isTargetActive && done ? 'idle' : curr.movement,
            };
          });
          if (!done) {
            storyMoveRafRef.current = window.requestAnimationFrame(tick);
          } else {
            storyMoveRafRef.current = null;
          }
        };
        storyMoveRafRef.current = window.requestAnimationFrame(tick);
      }
    },
    [cancelStoryTimers, stopAllStorySpeaking]
  );

  // Auto-advance timer when story is playing
  useEffect(() => {
    if (!isStoryPlaying || storyStepIndex < 0) return;
    const steps = storyStepsRef.current;
    const step = steps[storyStepIndex];
    if (!step) {
      setIsStoryPlaying(false);
      setStoryStepIndex(-1);
      stopAllStorySpeaking();
      return;
    }

    const seconds =
      step.audioDataUrl && step.audioDurationSec
        ? step.audioDurationSec /
            effectRate(voiceEffectsRef.current[step.actorCharacterId]) +
          0.35
        : step.durationSec;
    const waitMs = Math.max(600, seconds * 1000);
    storyTimerRef.current = window.setTimeout(() => {
      const nextIdx = storyStepIndex + 1;
      if (nextIdx < storyStepsRef.current.length) {
        setStoryStepIndex(nextIdx);
        executeStoryStep(nextIdx);
      } else {
        setIsStoryPlaying(false);
        setStoryStepIndex(-1);
        stopAllStorySpeaking();
        notify('Cerita selesai diputar!');
      }
    }, waitMs);

    return () => {
      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
        storyTimerRef.current = null;
      }
    };
  }, [isStoryPlaying, storyStepIndex, executeStoryStep, stopAllStorySpeaking, notify]);

  const handleStoryPlayToggle = useCallback(() => {
    unlockAudio();
    const steps = storyStepsRef.current;
    if (steps.length === 0) return;
    if (isStoryPlaying) {
      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
        storyTimerRef.current = null;
      }
      setIsStoryPlaying(false);
      return;
    }
    const startIdx =
      storyStepIndex >= 0 && storyStepIndex < steps.length ? storyStepIndex : 0;
    setStoryStepIndex(startIdx);
    executeStoryStep(startIdx);
    setIsStoryPlaying(true);
  }, [isStoryPlaying, storyStepIndex, executeStoryStep]);

  const handleStoryNextStep = useCallback(() => {
    const steps = storyStepsRef.current;
    if (steps.length === 0) return;
    if (storyTimerRef.current !== null) {
      window.clearTimeout(storyTimerRef.current);
      storyTimerRef.current = null;
    }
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
  }, [storyStepIndex, executeStoryStep, stopAllStorySpeaking, notify]);

  const handleStoryStopReset = useCallback(() => {
    cancelStoryTimers();
    setIsStoryPlaying(false);
    setStoryStepIndex(-1);
    stopAllStorySpeaking();
  }, [cancelStoryTimers, stopAllStorySpeaking]);

  const handleStoryJumpToStep = useCallback(
    (index: number) => {
      const steps = storyStepsRef.current;
      if (index < 0 || index >= steps.length) return;
      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
        storyTimerRef.current = null;
      }
      setStoryStepIndex(index);
      executeStoryStep(index);
    },
    [executeStoryStep]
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
        setProject((curr) => ({
          ...curr,
          activeCharacterId: char.id,
          pose: createZeroPose(),
          transform: { ...DEFAULT_TRANSFORM },
          movement: 'stop',
        }));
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
          const label = view === 'front' ? 'Depan' : view === 'side' ? 'Samping' : 'Wajah';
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
    (id: string, x: number, y: number, commit: boolean) => {
      if (commit) pushHistory(project);
      setProject((curr) => ({
        ...curr,
        props: curr.props.map((p) => (p.id === id ? { ...p, x, y } : p)),
      }));
    },
    [project, pushHistory]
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
    (nextTransform: RootTransform, commit: boolean) => {
      if (commit) pushHistory(project);
      setProject((curr) => {
        let nextTimeline = curr.timeline;
        if (isRecording) {
          const now = performance.now();
          if (commit || now - recordSampleTimeRef.current > 120) {
            recordSampleTimeRef.current = now;
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId: 'root',
              easing: 'smooth',
              value: { root: { ...nextTransform }, pose: { body: curr.pose.body } },
            });
          }
        }
        return { ...curr, transform: nextTransform, timeline: nextTimeline };
      });
    },
    [project, pushHistory, isRecording, playheadTime]
  );

  const handlePoseChange = useCallback(
    (nextPose: PoseMap, changedBone: BoneId, commit: boolean) => {
      if (commit) pushHistory(project);
      if (isPlaying && !isRecording) setIsPlaying(false);
      setProject((curr) => {
        const shouldCalmMovement =
          curr.movement !== 'idle' &&
          curr.movement !== 'stop' &&
          getBoneGroup(changedBone) === 'arms';
        let nextTimeline = curr.timeline;
        if (isRecording) {
          const now = performance.now();
          if (commit || now - recordSampleTimeRef.current > 100) {
            recordSampleTimeRef.current = now;
            const trackId = getBoneGroup(changedBone);
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId,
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
    [project, pushHistory, isRecording, isPlaying, playheadTime]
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
      if (commit) pushHistory(project);
      setProject((curr) => {
        const nextTransform: RootTransform = {
          ...curr.transform,
          x: Math.max(-520, Math.min(520, Number((curr.transform.x + dx).toFixed(1)))),
          y: Math.max(-240, Math.min(180, Number((curr.transform.y + dy).toFixed(1)))),
        };
        const nextFacing: 1 | -1 =
          dx > 0.35 ? 1 : dx < -0.35 ? -1 : curr.facing;
        let nextTimeline = curr.timeline;
        if (isRecording) {
          const now = performance.now();
          if (commit || now - recordSampleTimeRef.current > 100) {
            recordSampleTimeRef.current = now;
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId: 'root',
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
        }
        return {
          ...curr,
          transform: nextTransform,
          facing: nextFacing,
          timeline: nextTimeline,
        };
      });
    },
    [project, pushHistory, isRecording, playheadTime]
  );

  const handleAdjustArm = useCallback(
    (side: 'left' | 'right', deltaLift: number, commit: boolean) => {
      if (activeCharacter.sourceType === 'flat-png') return;
      if (commit) pushHistory(project);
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
        if (isRecording) {
          const now = performance.now();
          if (commit || now - recordSampleTimeRef.current > 90) {
            recordSampleTimeRef.current = now;
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId: 'arms',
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
    [activeCharacter, project, pushHistory, isRecording, isPlaying, playheadTime]
  );

  const handleAdjustHead = useCallback(
    (deltaDeg: number, commit: boolean) => {
      if (activeCharacter.sourceType === 'flat-png') return;
      if (commit) pushHistory(project);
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
        if (isRecording) {
          const now = performance.now();
          if (commit || now - recordSampleTimeRef.current > 90) {
            recordSampleTimeRef.current = now;
            nextTimeline = upsertKeyframe(curr.timeline, {
              time: playheadTime,
              trackId: 'head',
              easing: 'smooth',
              value: { pose: { head: clamped } },
            });
          }
        }
        return { ...curr, pose: nextPose, timeline: nextTimeline };
      });
    },
    [activeCharacter, project, pushHistory, isRecording, playheadTime]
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
      setCharacters((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (project.activeCharacterId === id && remaining.length > 0) {
          setProject((curr) => ({ ...curr, activeCharacterId: remaining[0].id }));
        }
        return remaining;
      });
      void deleteCharacterFromDb(id).catch(() => {});
      notify('Karakter dihapus dari pustaka lokal.');
    },
    [project.activeCharacterId, notify]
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
      setProject((curr) => ({
        ...curr,
        speechText: clean,
        showSpeechBubble: true,
        expression: 'talking',
      }));
      speakCharacterLine(
        clean,
        activeCharacter.id,
        activeActor.label,
        true
      );
    },
    [activeCharacter.id, activeActor.label]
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
        'smooth'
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
        const knownIds = new Set(imported.characters.map((c) => c.id));
        imported.project.actors = imported.project.actors?.map((a) =>
          knownIds.has(a.characterId) ? a : { ...a, characterId: imported.characters[0].id }
        );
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
      const before = syncActiveActor(project);
      try {
        unlockAudio();
        if (source === 'story') {
          // Semua rekaman disiapkan dulu agar tidak terlambat di video
          await Promise.all(
            storyStepsRef.current
              .filter((s) => s.audioDataUrl)
              .map((s) => loadClip(s.audioDataUrl!))
          );
        }
        const portrait = before.aspectRatio === '9:16';
        const canvas = stageRef.current!.startCapture(
          portrait ? 1080 : 1920,
          portrait ? 1920 : 1080
        );
        const hasVoice =
          source === 'story' && storyStepsRef.current.some((s) => s.audioDataUrl);
        const recorder = startVideoRecorder(
          canvas,
          hasVoice ? startAudioCapture() : undefined
        );
        const startTimer = window.setTimeout(() => {
          if (source === 'story') {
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
        notify(err instanceof Error ? err.message : 'Ekspor video gagal.', true);
      } finally {
        exportBusyRef.current = false;
      }
    },
    [project, studioMode, playheadTime, cancelStoryTimers, executeStoryStep, notify]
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
    const tail = window.setTimeout(() => void finishExport(true), 700);
    return () => window.clearTimeout(tail);
  }, [exporting, isStoryPlaying, isPlaying, finishExport]);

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

      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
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
        if (key !== 'shift') {
          e.preventDefault();
          const alreadyMoving = [...movementKeysRef.current].some((k) => k !== 'shift');
          if (!alreadyMoving && !e.repeat) pushHistory(keyboardCtrlRef.current.project);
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

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121418] text-[#E6E9EF] overflow-hidden">
      <TopToolbar
        projectName={project.name}
        onProjectNameChange={(name) => setProject((curr) => ({ ...curr, name }))}
        onImportPng={(file) => void handleImportPng(file)}
        onSave={() => void handleSave()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        isPlaying={isPlaying}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onStop={() => {
          setIsPlaying(false);
          setIsRecording(false);
          setPlayheadTime(0);
        }}
        onExportJson={handleExportJson}
        onImportJson={(file) => void handleImportJson(file)}
        lastSavedText={lastSavedText}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <CharacterLibrary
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
              const list = (synced.actors ?? []).map((a) =>
                a.instanceId === synced.activeActorId
                  ? { ...a, characterId: id, label: char ? getShortCharName(char.name) : a.label }
                  : a
              );
              return { ...synced, activeCharacterId: id, actors: list };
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
          onZoomChange={(z) => {
            setZoom(z);
            stageRef.current?.setZoom(z);
          }}
          onResetCamera={() => stageRef.current?.resetCamera()}
          onBackgroundPresetChange={handleBackgroundPresetChange}
          onUploadBackground={(file) => void handleUploadBackground(file)}
          onAddImageProp={(file) => void handleAddImageProp(file)}
          onAddTextProp={handleAddTextProp}
          onSelectProp={setActivePropId}
          onUpdateProp={handleUpdateProp}
          onDeleteProp={handleDeleteProp}
        />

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
            playheadTime={playheadTime}
            timeline={project.timeline}
            isRecording={isRecording}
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
            onZoomChange={setZoom}
            onTimeTick={(nextTime) => {
              setPlayheadTime(nextTime);
              if (!project.timeline.loop && nextTime >= project.timeline.duration) {
                setIsPlaying(false);
                setIsRecording(false);
              }
            }}
            onOpenPrepareRig={() => setStudioMode('prepare')}
            onCameraViewChange={handleCameraViewChange}
            onFlipFacing={handleFlipFacing}
            onControlModeChange={setControlMode}
          />
        )}

        <VoiceContext.Provider
          value={{
            effects: project.voiceEffects ?? {},
            setEffect: (characterId, effect) =>
              setProject((curr) => ({
                ...curr,
                voiceEffects: { ...curr.voiceEffects, [characterId]: effect },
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
          storyRawText={project.storyRawText ?? ''}
          storySteps={project.storySteps ?? []}
          storyStepIndex={storyStepIndex}
          isStoryPlaying={isStoryPlaying}
          onStoryRawTextChange={(storyRawText) =>
            setProject((curr) => ({ ...curr, storyRawText }))
          }
          onStoryStepsChange={(storySteps) => {
            cancelStoryTimers();
            setIsStoryPlaying(false);
            setStoryStepIndex(-1);
            stopAllStorySpeaking();
            setProject((curr) => ({ ...curr, storySteps }));
          }}
          onStoryPlayToggle={handleStoryPlayToggle}
          onStoryNextStep={handleStoryNextStep}
          onStoryStopReset={handleStoryStopReset}
          onStoryJumpToStep={handleStoryJumpToStep}
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          onSpeakNow={handleSpeakNow}
        />
        </VoiceContext.Provider>
      </div>

      {/* Panel ringkas di atas panggung saat cerita sedang dimainkan */}
      {storyStepIndex >= 0 && (project.storySteps?.length ?? 0) > 0 && (
        <div className="fixed top-11 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#181B21]/95 border border-[#E5A035]/70 shadow-lg backdrop-blur-sm">
          <span className="text-[10px] font-semibold text-[#E5A035] tabular-nums whitespace-nowrap">
            {storyStepIndex + 1}/{project.storySteps!.length}
          </span>
          <span className="text-[10px] text-[#E6E9EF] max-w-[130px] truncate">
            {project.storySteps![storyStepIndex]?.actorLabel}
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
      )}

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
          className={`fixed bottom-[148px] left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md border text-[11px] font-medium shadow-lg ${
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
