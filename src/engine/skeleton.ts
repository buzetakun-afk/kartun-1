import {
  BoneDefinition,
  BoneId,
  CharacterAsset,
  PoseMap,
  RootTransform,
} from '../types/puppet';

export const BONE_IDS: BoneId[] = [
  'body',
  'head',
  'leftUpperArm',
  'leftForearm',
  'leftHand',
  'rightUpperArm',
  'rightForearm',
  'rightHand',
  'leftThigh',
  'leftShin',
  'leftFoot',
  'rightThigh',
  'rightShin',
  'rightFoot',
];

export const DEFAULT_TRANSFORM: RootTransform = {
  x: 0,
  y: 24,
  scale: 1,
  rotation: 0,
};

export function createZeroPose(): PoseMap {
  return {
    body: 0,
    head: 0,
    leftUpperArm: 0,
    leftForearm: 0,
    leftHand: 0,
    rightUpperArm: 0,
    rightForearm: 0,
    rightHand: 0,
    leftThigh: 0,
    leftShin: 0,
    leftFoot: 0,
    rightThigh: 0,
    rightShin: 0,
    rightFoot: 0,
  };
}

export function clonePose(pose: PoseMap): PoseMap {
  return { ...pose };
}

export function createStarterBones(): BoneDefinition[] {
  return [
    {
      id: 'body',
      label: 'Tubuh / Badan',
      shortLabel: 'Tubuh',
      parentId: null,
      group: 'torso',
      restX: 0,
      restY: 0,
      restRotation: 0,
      minDeg: -45,
      maxDeg: 45,
      zIndex: 40,
      visible: true,
      length: 112,
    },
    {
      id: 'head',
      label: 'Kepala',
      shortLabel: 'Kepala',
      parentId: 'body',
      group: 'head',
      restX: 0,
      restY: -116,
      restRotation: 0,
      minDeg: -48,
      maxDeg: 48,
      zIndex: 60,
      visible: true,
      length: 84,
    },
    {
      id: 'leftUpperArm',
      label: 'Bahu / Lengan Kiri',
      shortLabel: 'Lengan Kr',
      parentId: 'body',
      group: 'arms',
      restX: -48,
      restY: -94,
      restRotation: 0,
      minDeg: -175,
      maxDeg: 175,
      zIndex: 25,
      visible: true,
      length: 62,
    },
    {
      id: 'leftForearm',
      label: 'Siku Kiri',
      shortLabel: 'Siku Kr',
      parentId: 'leftUpperArm',
      group: 'arms',
      restX: -12,
      restY: 58,
      restRotation: 0,
      minDeg: -135,
      maxDeg: 135,
      zIndex: 26,
      visible: true,
      length: 54,
    },
    {
      id: 'leftHand',
      label: 'Pergelangan / Tangan Kiri',
      shortLabel: 'Tangan Kr',
      parentId: 'leftForearm',
      group: 'arms',
      restX: -6,
      restY: 50,
      restRotation: 0,
      minDeg: -75,
      maxDeg: 75,
      zIndex: 27,
      visible: true,
      length: 28,
    },
    {
      id: 'rightUpperArm',
      label: 'Bahu / Lengan Kanan',
      shortLabel: 'Lengan Kn',
      parentId: 'body',
      group: 'arms',
      restX: 48,
      restY: -94,
      restRotation: 0,
      minDeg: -175,
      maxDeg: 175,
      zIndex: 55,
      visible: true,
      length: 62,
    },
    {
      id: 'rightForearm',
      label: 'Siku Kanan',
      shortLabel: 'Siku Kn',
      parentId: 'rightUpperArm',
      group: 'arms',
      restX: 12,
      restY: 58,
      restRotation: 0,
      minDeg: -135,
      maxDeg: 135,
      zIndex: 56,
      visible: true,
      length: 54,
    },
    {
      id: 'rightHand',
      label: 'Pergelangan / Tangan Kanan',
      shortLabel: 'Tangan Kn',
      parentId: 'rightForearm',
      group: 'arms',
      restX: 6,
      restY: 50,
      restRotation: 0,
      minDeg: -75,
      maxDeg: 75,
      zIndex: 57,
      visible: true,
      length: 28,
    },
    {
      id: 'leftThigh',
      label: 'Paha / Kaki Kiri',
      shortLabel: 'Kaki Kr',
      parentId: 'body',
      group: 'legs',
      restX: -24,
      restY: 6,
      restRotation: 0,
      minDeg: -105,
      maxDeg: 95,
      zIndex: 20,
      visible: true,
      length: 68,
    },
    {
      id: 'leftShin',
      label: 'Lutut Kiri',
      shortLabel: 'Lutut Kr',
      parentId: 'leftThigh',
      group: 'legs',
      restX: -2,
      restY: 64,
      restRotation: 0,
      minDeg: -120,
      maxDeg: 120,
      zIndex: 21,
      visible: true,
      length: 64,
    },
    {
      id: 'leftFoot',
      label: 'Telapak Kaki Kiri',
      shortLabel: 'Telapak Kr',
      parentId: 'leftShin',
      group: 'legs',
      restX: 0,
      restY: 62,
      restRotation: 0,
      minDeg: -60,
      maxDeg: 60,
      zIndex: 22,
      visible: true,
      length: 34,
    },
    {
      id: 'rightThigh',
      label: 'Paha / Kaki Kanan',
      shortLabel: 'Kaki Kn',
      parentId: 'body',
      group: 'legs',
      restX: 24,
      restY: 6,
      restRotation: 0,
      minDeg: -95,
      maxDeg: 105,
      zIndex: 30,
      visible: true,
      length: 68,
    },
    {
      id: 'rightShin',
      label: 'Lutut Kanan',
      shortLabel: 'Lutut Kn',
      parentId: 'rightThigh',
      group: 'legs',
      restX: 2,
      restY: 64,
      restRotation: 0,
      minDeg: -120,
      maxDeg: 120,
      zIndex: 31,
      visible: true,
      length: 64,
    },
    {
      id: 'rightFoot',
      label: 'Telapak Kaki Kanan',
      shortLabel: 'Telapak Kn',
      parentId: 'rightShin',
      group: 'legs',
      restX: 0,
      restY: 62,
      restRotation: 0,
      minDeg: -60,
      maxDeg: 60,
      zIndex: 32,
      visible: true,
      length: 34,
    },
  ];
}

export const STARTER_CHARACTER_ID = 'starter-sunny-puppet';

export function createStarterCharacter(): CharacterAsset {
  const now = Date.now();
  return {
    id: STARTER_CHARACTER_ID,
    name: 'Sunny (Boneka Awal)',
    sourceType: 'starter-vector-rig',
    sourceImageDataUrl: null,
    naturalWidth: 280,
    naturalHeight: 420,
    rig: {
      id: 'rig-starter-sunny',
      name: 'Rig Biped Standar 14 Tulang',
      bones: createStarterBones(),
      faceOverlay: {
        enabled: true,
        offsetX: 0,
        offsetY: -50,
        scale: 1,
      },
      referenceHeight: 380,
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function clampBoneAngle(
  bones: BoneDefinition[],
  boneId: BoneId,
  deg: number
): number {
  const safeDeg = Number.isFinite(deg) ? deg : 0;
  const bone = bones.find((b) => b.id === boneId);
  if (!bone) return safeDeg;
  return Math.max(bone.minDeg, Math.min(bone.maxDeg, safeDeg));
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Exponential smoothing independent of frame rate.
 * lambda ~ 14 gives snappy yet silky puppet damping.
 */
export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  const safeTarget = Number.isFinite(target) ? target : 0;
  if (!Number.isFinite(current)) return safeTarget;
  return current + (safeTarget - current) * (1 - Math.exp(-lambda * Math.min(Math.max(dt, 0), 0.1)));
}

export function dampPose(
  current: PoseMap,
  target: PoseMap,
  lambda: number,
  dt: number
): PoseMap {
  const next = { ...current };
  for (const id of BONE_IDS) {
    next[id] = dampValue(current[id], target[id], lambda, dt);
  }
  return next;
}

export function getBoneById(
  bones: BoneDefinition[],
  id: BoneId
): BoneDefinition | undefined {
  return bones.find((b) => b.id === id);
}

export function getBoneGroup(boneId: BoneId): 'root' | 'head' | 'arms' | 'legs' {
  if (boneId === 'head') return 'head';
  if (boneId === 'body') return 'root';
  if (
    boneId === 'leftUpperArm' ||
    boneId === 'leftForearm' ||
    boneId === 'leftHand' ||
    boneId === 'rightUpperArm' ||
    boneId === 'rightForearm' ||
    boneId === 'rightHand'
  ) {
    return 'arms';
  }
  return 'legs';
}

export function getRigStatusLabel(char: CharacterAsset): string {
  if (char.sourceType === 'starter-vector-rig') {
    return `Artikulasi · ${char.rig.bones.length} tulang`;
  }
  if (char.sourceType === 'cutout-rig') {
    const slicedCount = char.rig.bones.filter((b) => Boolean(b.slice && b.visible)).length;
    return `Rig Potongan · ${slicedCount} bagian`;
  }
  return 'PNG Datar · Belum Di-rig';
}
