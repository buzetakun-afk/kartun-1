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
      restX: -43,
      restY: -92,
      restRotation: 0,
      minDeg: -175,
      maxDeg: 175,
      zIndex: 25,
      visible: true,
      length: 58,
    },
    {
      id: 'leftForearm',
      label: 'Siku Kiri',
      shortLabel: 'Siku Kr',
      parentId: 'leftUpperArm',
      group: 'arms',
      restX: 0,
      restY: 56,
      restRotation: 0,
      minDeg: -135,
      maxDeg: 135,
      zIndex: 26,
      visible: true,
      length: 50,
    },
    {
      id: 'leftHand',
      label: 'Pergelangan / Tangan Kiri',
      shortLabel: 'Tangan Kr',
      parentId: 'leftForearm',
      group: 'arms',
      restX: 0,
      restY: 48,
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
      restX: 43,
      restY: -92,
      restRotation: 0,
      minDeg: -175,
      maxDeg: 175,
      zIndex: 55,
      visible: true,
      length: 58,
    },
    {
      id: 'rightForearm',
      label: 'Siku Kanan',
      shortLabel: 'Siku Kn',
      parentId: 'rightUpperArm',
      group: 'arms',
      restX: 0,
      restY: 56,
      restRotation: 0,
      minDeg: -135,
      maxDeg: 135,
      zIndex: 56,
      visible: true,
      length: 50,
    },
    {
      id: 'rightHand',
      label: 'Pergelangan / Tangan Kanan',
      shortLabel: 'Tangan Kn',
      parentId: 'rightForearm',
      group: 'arms',
      restX: 0,
      restY: 48,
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
      restX: -20,
      restY: 4,
      restRotation: 0,
      minDeg: -105,
      maxDeg: 95,
      zIndex: 20,
      visible: true,
      length: 64,
    },
    {
      id: 'leftShin',
      label: 'Lutut Kiri',
      shortLabel: 'Lutut Kr',
      parentId: 'leftThigh',
      group: 'legs',
      restX: 0,
      restY: 62,
      restRotation: 0,
      minDeg: -120,
      maxDeg: 120,
      zIndex: 21,
      visible: true,
      length: 60,
    },
    {
      id: 'leftFoot',
      label: 'Telapak Kaki Kiri',
      shortLabel: 'Telapak Kr',
      parentId: 'leftShin',
      group: 'legs',
      restX: 0,
      restY: 58,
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
      restX: 20,
      restY: 4,
      restRotation: 0,
      minDeg: -95,
      maxDeg: 105,
      zIndex: 30,
      visible: true,
      length: 64,
    },
    {
      id: 'rightShin',
      label: 'Lutut Kanan',
      shortLabel: 'Lutut Kn',
      parentId: 'rightThigh',
      group: 'legs',
      restX: 0,
      restY: 62,
      restRotation: 0,
      minDeg: -120,
      maxDeg: 120,
      zIndex: 31,
      visible: true,
      length: 60,
    },
    {
      id: 'rightFoot',
      label: 'Telapak Kaki Kanan',
      shortLabel: 'Telapak Kn',
      parentId: 'rightShin',
      group: 'legs',
      restX: 0,
      restY: 58,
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

export interface BoneSpringConfig {
  stiffness: number;
  damping: number;
  maxSpeed: number;
}

/**
 * Per-bone spring-damper profiles tuned for natural weight & overlapping action:
 * - Torso is grounded and weighty
 * - Upper limbs are responsive yet slightly buoyant
 * - Forearms/shins trail softly behind upper limbs
 * - Hands/feet have light, flexible whip follow-through
 */
export const BONE_SPRING_PROFILES: Record<BoneId, BoneSpringConfig> = {
  body: { stiffness: 155, damping: 19, maxSpeed: 540 },
  head: { stiffness: 205, damping: 18, maxSpeed: 680 },
  leftUpperArm: { stiffness: 215, damping: 19, maxSpeed: 760 },
  leftForearm: { stiffness: 175, damping: 15.5, maxSpeed: 840 },
  leftHand: { stiffness: 145, damping: 13, maxSpeed: 960 },
  rightUpperArm: { stiffness: 215, damping: 19, maxSpeed: 760 },
  rightForearm: { stiffness: 175, damping: 15.5, maxSpeed: 840 },
  rightHand: { stiffness: 145, damping: 13, maxSpeed: 960 },
  leftThigh: { stiffness: 210, damping: 20, maxSpeed: 660 },
  leftShin: { stiffness: 175, damping: 16, maxSpeed: 780 },
  leftFoot: { stiffness: 150, damping: 14, maxSpeed: 860 },
  rightThigh: { stiffness: 210, damping: 20, maxSpeed: 660 },
  rightShin: { stiffness: 175, damping: 16, maxSpeed: 780 },
  rightFoot: { stiffness: 150, damping: 14, maxSpeed: 860 },
};

/**
 * Sub-stepped semi-implicit Euler spring-damper for a single scalar value.
 * Never explodes on frame drops and settles crisply to target.
 */
export function stepSpringScalar(
  current: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
  maxSpeed = 900
): { value: number; velocity: number } {
  const safeTarget = Number.isFinite(target) ? target : 0;
  let val = Number.isFinite(current) ? current : safeTarget;
  let vel = Number.isFinite(velocity) ? velocity : 0;

  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt <= 0) {
    return { value: val, velocity: vel };
  }

  const maxSubDt = 1 / 120;
  const steps = Math.max(1, Math.ceil(clampedDt / maxSubDt));
  const h = clampedDt / steps;

  for (let i = 0; i < steps; i++) {
    const accel = (safeTarget - val) * stiffness - vel * damping;
    vel += accel * h;
    if (vel > maxSpeed) vel = maxSpeed;
    else if (vel < -maxSpeed) vel = -maxSpeed;
    val += vel * h;
  }

  if (Math.abs(safeTarget - val) < 0.008 && Math.abs(vel) < 0.02) {
    return { value: safeTarget, velocity: 0 };
  }
  return { value: val, velocity: vel };
}

/**
 * Advances all 14 puppet bones through their individual spring-damper physics.
 * Mutates `velocity` in place to avoid per-frame allocations.
 */
export function stepPoseSpring(
  current: PoseMap,
  velocity: PoseMap,
  target: PoseMap,
  dt: number,
  stiffnessScale = 1,
  dampingScale = 1
): PoseMap {
  const next = { ...current };
  for (const id of BONE_IDS) {
    const cfg = BONE_SPRING_PROFILES[id];
    const stepped = stepSpringScalar(
      current[id],
      velocity[id],
      target[id],
      cfg.stiffness * stiffnessScale,
      cfg.damping * dampingScale,
      dt,
      cfg.maxSpeed * Math.max(1, stiffnessScale * 0.75)
    );
    next[id] = stepped.value;
    velocity[id] = stepped.velocity;
  }
  return next;
}

/**
 * Adds subtle secondary weight-shift and counter-balance so posing one limb
 * naturally engages the torso and opposite resting arm instead of looking stiff.
 */
export function applyOrganicCounterBalance(
  combinedTarget: PoseMap,
  basePose: PoseMap,
  weight = 1
): void {
  if (weight <= 0) return;

  const armDiff = basePose.leftUpperArm - basePose.rightUpperArm;
  const armSum = basePose.leftUpperArm + basePose.rightUpperArm;

  // Lifting/extending arms gently leans the torso for believable balance
  const torsoFromArms = Math.max(-6.5, Math.min(6.5, -armSum * 0.042 - armDiff * 0.018));
  const torsoFromHead = Math.max(-4.2, Math.min(4.2, basePose.head * 0.095));
  combinedTarget.body += (torsoFromArms + torsoFromHead) * weight;

  // Head subtly stabilizes against large torso lean
  combinedTarget.head += Math.max(-5, Math.min(5, -basePose.body * 0.16)) * weight;

  // When one arm is raised significantly while the other rests, counter-balance the resting arm
  if (Math.abs(basePose.leftUpperArm) > 22 && Math.abs(basePose.rightUpperArm) < 20) {
    const cb = Math.max(-9, Math.min(9, -basePose.leftUpperArm * 0.085));
    combinedTarget.rightUpperArm += cb * weight;
    combinedTarget.rightForearm += cb * 0.5 * weight;
  } else if (Math.abs(basePose.rightUpperArm) > 22 && Math.abs(basePose.leftUpperArm) < 20) {
    const cb = Math.max(-9, Math.min(9, -basePose.rightUpperArm * 0.085));
    combinedTarget.leftUpperArm += cb * weight;
    combinedTarget.leftForearm += cb * 0.5 * weight;
  }

  // Slight organic knee ease when torso bends meaningfully
  const kneeEase = Math.max(0, Math.min(5, Math.abs(basePose.body) * 0.14));
  combinedTarget.leftShin += kneeEase * weight;
  combinedTarget.rightShin += kneeEase * weight;
}

/**
 * Very delicate continuous breathing/float micro-motion so characters always
 * feel alive instead of freezing rigidly between poses.
 */
export function applyLivingMicroSway(
  combinedTarget: PoseMap,
  elapsedTime: number,
  phaseOffset = 0,
  weight = 1
): void {
  if (weight <= 0) return;
  const t = elapsedTime + phaseOffset;
  const slow = Math.sin(t * 1.45);
  const drift = Math.sin(t * 0.85 + 1.1);
  const wrist = Math.cos(t * 1.9 + 0.5);

  combinedTarget.body += (slow * 0.75 + drift * 0.45) * weight;
  combinedTarget.head += (-slow * 0.95 + Math.sin(t * 1.15 + 0.7) * 0.65) * weight;
  combinedTarget.leftForearm += wrist * 0.95 * weight;
  combinedTarget.rightForearm -= wrist * 0.85 * weight;
  combinedTarget.leftHand += Math.sin(t * 2.15 + 0.9) * 1.2 * weight;
  combinedTarget.rightHand -= Math.sin(t * 2.05 + 1.4) * 1.15 * weight;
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
