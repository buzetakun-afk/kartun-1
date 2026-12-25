import {
  BoneId,
  CameraViewId,
  EasingType,
  ExpressionId,
  MovementId,
  PoseMap,
  RootTransform,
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
  return clamped * clamped * (3 - 2 * clamped);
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
  time: number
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
      .filter((k) => k.trackId === track.id)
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
  const existingIndex = clip.keyframes.findIndex(
    (item) => item.trackId === kf.trackId && Math.abs(item.time - time) <= threshold
  );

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
  easing: EasingType = 'smooth'
): TimelineClip {
  let next = clip;

  next = upsertKeyframe(next, {
    time,
    trackId: 'root',
    easing,
    value: { root: { ...transform }, pose: { body: pose.body } },
  });

  next = upsertKeyframe(next, {
    time,
    trackId: 'head',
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
    easing,
    value: { pose: legsPose },
  });

  next = upsertKeyframe(next, {
    time,
    trackId: 'expression',
    easing: 'linear',
    label: expression,
    value: { expression, movement },
  });

  const camLabel =
    cameraView === 'front'
      ? 'Depan'
      : cameraView === 'side'
      ? 'Samping'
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
