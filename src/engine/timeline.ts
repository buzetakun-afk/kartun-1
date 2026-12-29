import {
  BoneId,
  CameraViewId,
  EasingType,
  ExpressionId,
  MovementId,
  PoseMap,
  RootTransform,
  StoryActionType,
  StoryStep,
  TimelineClip,
  TimelineKeyframe,
  TrackGroupId,
} from '../types/puppet';
import { BONE_IDS, getBoneGroup } from './skeleton';

export const TRACK_GROUPS: Array<{ id: TrackGroupId; label: string; color: string }> = [
  { id: 'root', label: 'Badan & Posisi', color: '#4A90D9' },
  { id: 'head', label: 'Kepala', color: '#E5A035' },
  { id: 'arms', label: 'Tangan', color: '#6CC4A1' },
  { id: 'legs', label: 'Kaki', color: '#B892E0' },
  { id: 'expression', label: 'Ekspresi & Aksi', color: '#E27A66' },
  { id: 'camera', label: 'Kamera & Arah', color: '#7BB6F0' },
];

export function createDefaultTimeline(): TimelineClip {
  return {
    id: 'clip-default',
    name: 'Adegan 1',
    duration: 8,
    fps: 60,
    loop: true,
    keyframes: [],
  };
}

export function applyEasing(t: number, easing: EasingType): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (easing === 'linear') return clamped;
  if (easing === 'easeInOut') {
    return clamped < 0.5
      ? 2 * clamped * clamped
      : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
  }
  if (easing === 'power2.out') {
    return 1 - (1 - clamped) * (1 - clamped);
  }
  if (easing === 'back.out') {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
  }
  if (easing === 'elastic.out') {
    if (clamped === 0) return 0;
    if (clamped === 1) return 1;
    const c4 = (2 * Math.PI) / 3;
    return (
      Math.pow(2, -10 * clamped) * Math.sin((clamped * 10 - 0.75) * c4) + 1
    );
  }
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Picks a natural easing curve (power2.out, back.out, elastic.out) based on action/movement/expression.
 */
export function getEasingForAction(
  action?: StoryActionType,
  movement?: MovementId,
  expression?: ExpressionId
): EasingType {
  if (
    movement === 'jump' ||
    movement === 'dance' ||
    movement === 'cheer' ||
    movement === 'punch' ||
    movement === 'kick' ||
    movement === 'fall' ||
    expression === 'laughing' ||
    expression === 'surprised' ||
    expression === 'afraid'
  ) {
    return 'elastic.out';
  }
  if (
    movement === 'wave' ||
    movement === 'clap' ||
    movement === 'shrug' ||
    movement === 'nod' ||
    movement === 'bow' ||
    action === 'prop-use' ||
    expression === 'happy' ||
    expression === 'smile' ||
    expression === 'proud' ||
    expression === 'wink' ||
    expression === 'love'
  ) {
    return 'back.out';
  }
  return 'power2.out';
}

export function getTransitionDurationForStep(
  step: Pick<StoryStep, 'action' | 'movement' | 'propAction' | 'durationSec'>
): number {
  const maxAllowed = Math.max(0.25, Math.min(1.2, (step.durationSec || 1.2) * 0.55));
  let base = 0.45;
  if (
    step.action === 'approach' ||
    step.action === 'away' ||
    step.action === 'move-left' ||
    step.action === 'move-right' ||
    step.action === 'center'
  ) {
    base = 0.65;
  } else if (step.action === 'prop-use') {
    base = step.propAction === 'ride' ? 0.75 : 0.45;
  } else if (step.action === 'action') {
    base =
      step.movement === 'jump' ||
      step.movement === 'dance' ||
      step.movement === 'fall'
        ? 0.55
        : 0.42;
  } else if (step.action === 'talk') {
    base = 0.4;
  } else if (step.action === 'face' || step.action === 'background' || step.action === 'expression' || step.action === 'music') {
    base = step.action === 'music' ? 0.25 : 0.38;
  }
  return Number(Math.min(maxAllowed, base).toFixed(2));
}

export function buildTimelineFromStorySteps(
  steps: StoryStep[],
  existingClip?: TimelineClip,
  actorInstanceByCharId?: Record<string, string>
): TimelineClip {
  if (steps.length === 0) {
    return existingClip ? { ...existingClip, keyframes: [] } : createDefaultTimeline();
  }

  let cursor = 0;
  const keyframes: TimelineKeyframe[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const startTime = Number(cursor.toFixed(2));
    const stepDur = Math.max(0.3, Number(step.durationSec) || 1.0);
    const easing: EasingType =
      step.transitionEasing ??
      getEasingForAction(step.action, step.movement, step.expression);
    const transDur =
      step.transitionDurationSec ?? getTransitionDurationForStep(step);
    const mappedActorId = actorInstanceByCharId?.[step.actorCharacterId];

    if (step.action === 'music') {
      cursor += stepDur;
      continue;
    }

    const exprLabel = `${step.actorLabel}: ${step.action} (${transDur.toFixed(1)}d ${easing})`;
    keyframes.push({
      id: `kf-story-expr-${i}-${step.id}`,
      time: startTime,
      trackId: 'expression',
      actorId: mappedActorId,
      easing,
      label: exprLabel,
      value: {
        expression: step.expression ?? (step.action === 'talk' ? 'talking' : undefined),
        movement: step.movement ?? (step.action === 'talk' ? 'idle' : undefined),
      },
    });

    if (step.action === 'face' || step.action === 'background' || step.action === 'talk') {
      keyframes.push({
        id: `kf-story-cam-${i}-${step.id}`,
        time: startTime,
        trackId: 'camera',
        easing,
        label:
          step.action === 'talk'
            ? `Fokus ${step.actorLabel}`
            : step.action === 'background'
            ? `Latar ${step.backgroundPreset ?? ''}`.trim()
            : `Hadap ${step.targetLabel ?? step.actorLabel}`,
        value: {
          cameraView: 'front',
        },
      });
    }

    cursor += stepDur;
  }

  const totalDuration = Math.max(4, Math.ceil(cursor));
  return {
    id: existingClip?.id ?? 'clip-story',
    name: existingClip?.name ?? 'Alur Naskah',
    duration: totalDuration,
    fps: existingClip?.fps ?? 60,
    loop: existingClip?.loop ?? false,
    keyframes: keyframes.sort((a, b) => a.time - b.time),
  };
}

export interface SampledTimelineState {
  root?: RootTransform;
  pose: Partial<PoseMap>;
  expression?: ExpressionId;
  movement?: MovementId;
  cameraView?: CameraViewId;
  facing?: 1 | -1;
}

function getBonesForTrack(trackId: TrackGroupId): BoneId[] {
  if (trackId === 'root') return ['body'];
  if (trackId === 'head') return ['head'];
  if (trackId === 'arms') {
    return [
      'leftUpperArm',
      'leftForearm',
      'leftHand',
      'rightUpperArm',
      'rightForearm',
      'rightHand',
    ];
  }
  if (trackId === 'legs') {
    return [
      'leftThigh',
      'leftShin',
      'leftFoot',
      'rightThigh',
      'rightShin',
      'rightFoot',
    ];
  }
  return [];
}

export function evaluateTimeline(
  clip: TimelineClip,
  time: number,
  actorId?: string,
  allowLegacyUntagged = true
): SampledTimelineState {
  const pose: Partial<PoseMap> = {};
  let root: RootTransform | undefined;
  let expression: ExpressionId | undefined;
  let movement: MovementId | undefined;
  let cameraView: CameraViewId | undefined;
  let facing: 1 | -1 | undefined;

  if (clip.keyframes.length === 0) {
    return { pose, root, expression, movement, cameraView, facing };
  }

  for (const track of TRACK_GROUPS) {
    const kfs = clip.keyframes
      .filter((k) => {
        if (k.trackId !== track.id) return false;
        if (track.id === 'camera' || !actorId) return true;
        if (k.actorId) return k.actorId === actorId;
        return allowLegacyUntagged;
      })
      .sort((a, b) => a.time - b.time);

    if (kfs.length === 0) continue;

    if (track.id === 'expression' || track.id === 'camera') {
      let active = kfs[0];
      for (const kf of kfs) {
        if (kf.time <= time) active = kf;
      }
      if (track.id === 'expression') {
        if (active.value.expression) expression = active.value.expression;
        if (active.value.movement) movement = active.value.movement;
      } else {
        if (active.value.cameraView) cameraView = active.value.cameraView;
        if (active.value.facing) facing = active.value.facing;
      }
      continue;
    }

    let prev = kfs[0];
    let next = kfs[kfs.length - 1];

    if (time <= prev.time) {
      next = prev;
    } else if (time >= next.time) {
      prev = next;
    } else {
      for (let i = 0; i < kfs.length - 1; i++) {
        if (time >= kfs[i].time && time <= kfs[i + 1].time) {
          prev = kfs[i];
          next = kfs[i + 1];
          break;
        }
      }
    }

    const span = Math.max(0.0001, next.time - prev.time);
    const rawT = prev === next ? 0 : (time - prev.time) / span;
    const t = applyEasing(rawT, next.easing);

    if (track.id === 'root' && (prev.value.root || next.value.root)) {
      const r0 = prev.value.root ?? next.value.root!;
      const r1 = next.value.root ?? r0;
      root = {
        x: r0.x + (r1.x - r0.x) * t,
        y: r0.y + (r1.y - r0.y) * t,
        scale: r0.scale + (r1.scale - r0.scale) * t,
        rotation: r0.rotation + (r1.rotation - r0.rotation) * t,
      };
    }

    const bones = getBonesForTrack(track.id);
    for (const boneId of bones) {
      const v0 = prev.value.pose?.[boneId];
      const v1 = next.value.pose?.[boneId];
      if (v0 === undefined && v1 === undefined) continue;
      const a = v0 ?? v1 ?? 0;
      const b = v1 ?? a;
      pose[boneId] = a + (b - a) * t;
    }
  }

  return { root, pose, expression, movement, cameraView, facing };
}

export function upsertKeyframe(
  clip: TimelineClip,
  kf: Omit<TimelineKeyframe, 'id'>
): TimelineClip {
  const time = Number(Math.max(0, Math.min(clip.duration, kf.time)).toFixed(2));
  const threshold = 0.04;
  const existingIndex = clip.keyframes.findIndex((item) => {
    if (item.trackId !== kf.trackId) return false;
    if (Math.abs(item.time - time) > threshold) return false;
    if (kf.trackId === 'camera') return true;
    return (item.actorId ?? '') === (kf.actorId ?? '');
  });

  if (existingIndex >= 0) {
    const nextKfs = [...clip.keyframes];
    nextKfs[existingIndex] = {
      ...nextKfs[existingIndex],
      time,
      easing: kf.easing,
      label: kf.label ?? nextKfs[existingIndex].label,
      value: {
        ...nextKfs[existingIndex].value,
        ...kf.value,
        pose: {
          ...nextKfs[existingIndex].value.pose,
          ...kf.value.pose,
        },
      },
    };
    return { ...clip, keyframes: nextKfs };
  }

  const newKf: TimelineKeyframe = {
    ...kf,
    time,
    id: `kf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };

  return {
    ...clip,
    keyframes: [...clip.keyframes, newKf].sort((a, b) => a.time - b.time),
  };
}

export function createPoseKeyframes(
  clip: TimelineClip,
  time: number,
  transform: RootTransform,
  pose: PoseMap,
  expression: ExpressionId,
  movement: MovementId,
  cameraView: CameraViewId,
  facing: 1 | -1,
  easing: EasingType = 'smooth',
  actorId?: string
): TimelineClip {
  let next = clip;

  next = upsertKeyframe(next, {
    time,
    trackId: 'root',
    actorId,
    easing,
    value: { root: { ...transform }, pose: { body: pose.body } },
  });

  next = upsertKeyframe(next, {
    time,
    trackId: 'head',
    actorId,
    easing,
    value: { pose: { head: pose.head } },
  });

  const armsPose: Partial<PoseMap> = {};
  for (const b of BONE_IDS) {
    if (getBoneGroup(b) === 'arms') armsPose[b] = pose[b];
  }
  next = upsertKeyframe(next, {
    time,
    trackId: 'arms',
    actorId,
    easing,
    value: { pose: armsPose },
  });

  const legsPose: Partial<PoseMap> = {};
  for (const b of BONE_IDS) {
    if (getBoneGroup(b) === 'legs') legsPose[b] = pose[b];
  }
  next = upsertKeyframe(next, {
    time,
    trackId: 'legs',
    actorId,
    easing,
    value: { pose: legsPose },
  });

  next = upsertKeyframe(next, {
    time,
    trackId: 'expression',
    actorId,
    easing: 'linear',
    label: expression,
    value: { expression, movement },
  });

  const camLabel =
    cameraView === 'front'
      ? 'Depan'
      : cameraView === 'side'
      ? 'Samping'
      : cameraView === 'top'
      ? 'Atas'
      : 'Wajah';
  next = upsertKeyframe(next, {
    time,
    trackId: 'camera',
    easing: 'linear',
    label: `${camLabel} · ${facing === 1 ? 'Kanan' : 'Kiri'}`,
    value: { cameraView, facing },
  });

  return next;
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const hundredths = Math.floor((s - Math.floor(s)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}
