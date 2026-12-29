import assert from 'node:assert/strict';
import test from 'node:test';
import type { BoneDefinition, BoneId, MovementId, PoseMap } from '../../types/puppet';
import { evaluateMovement } from '../animations';
import {
  computeGroundedRootY,
  getFootGroundingSpec,
  stabilizeStandingFeetPose,
  STAGE_FLOOR_Y,
} from '../grounding';
import {
  applyLivingMicroSway,
  BONE_IDS,
  createStarterBones,
  createZeroPose,
  DEFAULT_TRANSFORM,
  degToRad,
} from '../skeleton';

const SIDE_OFFSETS: Partial<Record<BoneId, { x: number; y: number }>> = {
  head: { x: 3, y: 0 },
  leftUpperArm: { x: 39, y: 2 },
  rightUpperArm: { x: -40, y: 2 },
  leftThigh: { x: 16, y: 0 },
  rightThigh: { x: -17, y: 0 },
};

function solveTestFk(
  bones: BoneDefinition[],
  poseDeg: PoseMap,
  boneOffsets?: Partial<Record<BoneId, { x: number; y: number }>>
): Record<BoneId, { x: number; y: number; rotation: number }> {
  const byId = new Map<BoneId, BoneDefinition>();
  for (const b of bones) byId.set(b.id, b);
  const solved: Partial<Record<BoneId, { x: number; y: number; rotation: number }>> = {};
  const solveOne = (id: BoneId): { x: number; y: number; rotation: number } => {
    const existing = solved[id];
    if (existing) return existing;
    const bone = byId.get(id);
    if (!bone) return { x: 0, y: 0, rotation: 0 };
    const localRot = (bone.restRotation || 0) + degToRad(poseDeg[id] ?? 0);
    const off = boneOffsets?.[id];
    const rx = bone.restX + (off?.x ?? 0);
    const ry = bone.restY + (off?.y ?? 0);
    if (!bone.parentId || !byId.has(bone.parentId)) {
      const res = { x: rx, y: ry, rotation: localRot };
      solved[id] = res;
      return res;
    }
    const p = solveOne(bone.parentId);
    const cos = Math.cos(p.rotation);
    const sin = Math.sin(p.rotation);
    const res = {
      x: p.x + rx * cos - ry * sin,
      y: p.y + rx * sin + ry * cos,
      rotation: p.rotation + localRot,
    };
    solved[id] = res;
    return res;
  };
  for (const id of BONE_IDS) solved[id] = solveOne(id);
  return solved as Record<BoneId, { x: number; y: number; rotation: number }>;
}

test('idle movement keeps legs upright and avoids vertical breathing levitation', () => {
  for (const phase of [0, 0.7, 1.4, 2.3, 3.8]) {
    const motion = evaluateMovement('idle', phase);
    assert.equal(motion.rootOffsetY, 0);
    assert.equal(motion.poseOffset.leftThigh, 0);
    assert.equal(motion.poseOffset.rightThigh, 0);
  }
});

test('stabilizeStandingFeetPose keeps left and right feet symmetrical, level, and horizontal during torso sway/bow', () => {
  const bones = createStarterBones();
  const movements: MovementId[] = ['idle', 'bow', 'hands_hips', 'explain', 'flex'];

  for (const viewOffsets of [undefined, SIDE_OFFSETS]) {
    for (const movement of movements) {
      for (const phase of [0.2, 0.9, 1.7, 2.5]) {
        const motion = evaluateMovement(movement, phase);
        const pose: PoseMap = { ...createZeroPose(), ...motion.poseOffset };
        applyLivingMicroSway(pose, phase, 0, 1);
        const fkOffsets = stabilizeStandingFeetPose(
          pose,
          movement,
          createZeroPose(),
          bones,
          viewOffsets,
          false
        );
        const wb = solveTestFk(bones, pose, fkOffsets);

        assert.ok(
          Math.abs(wb.leftFoot.rotation) < 1e-4,
          `${movement} leftFoot rotation expected 0, got ${wb.leftFoot.rotation}`
        );
        assert.ok(
          Math.abs(wb.rightFoot.rotation) < 1e-4,
          `${movement} rightFoot rotation expected 0, got ${wb.rightFoot.rotation}`
        );
        assert.ok(
          Math.abs(wb.leftFoot.y - wb.rightFoot.y) < 0.05,
          `${movement} ankle Y mismatch: L=${wb.leftFoot.y}, R=${wb.rightFoot.y}`
        );
      }
    }
  }
});

test('stabilizeStandingFeetPose preserves manual leg poses and locomotion/sit presets', () => {
  const bones = createStarterBones();
  const manual = createZeroPose();
  manual.leftThigh = 28;
  const poseFromManual: PoseMap = { ...manual, body: 10 };
  stabilizeStandingFeetPose(poseFromManual, 'idle', manual, bones);
  assert.equal(poseFromManual.leftThigh, 28);
  assert.equal(poseFromManual.leftFoot, 0);

  for (const dynamicMove of ['walk', 'run', 'sit'] as MovementId[]) {
    const p: PoseMap = { ...createZeroPose(), body: 12, leftThigh: 24, rightThigh: -20 };
    stabilizeStandingFeetPose(p, dynamicMove, createZeroPose(), bones);
    assert.equal(p.leftThigh, 24);
    assert.equal(p.rightThigh, -20);
  }
});

test('computeGroundedRootY pins soles cleanly to STAGE_FLOOR_Y across scales, heights, and camera overhead', () => {
  const bones = createStarterBones();
  const pose = createZeroPose();
  pose.body = 8;
  const fkOffsets = stabilizeStandingFeetPose(pose, 'idle', createZeroPose(), bones);
  const wb = solveTestFk(bones, pose, fkOffsets);
  const footSpec = getFootGroundingSpec('human', 'sunny');

  const cases = [
    { label: 'adult scale 1', scale: 1, heightScale: 1, totalScaleY: 1 },
    { label: 'bocil/tuyul 0.64', scale: 1, heightScale: 0.64, totalScaleY: 0.64 },
    { label: 'jangkung 1.09', scale: 1, heightScale: 1.09, totalScaleY: 1.09 },
    { label: 'crowded scale 0.8', scale: 0.8, heightScale: 1, totalScaleY: 0.8 },
    { label: 'top camera 0.62', scale: 1, heightScale: 1, totalScaleY: 0.62 },
  ];

  for (const c of cases) {
    const rootY = computeGroundedRootY({
      baseTransformY: DEFAULT_TRANSFORM.y,
      baseScale: c.scale,
      heightScale: c.heightScale,
      totalScaleY: c.totalScaleY,
      movement: 'idle',
      rootOffsetY: 0,
      ghostOffsetY: 0,
      facingTurnBounceY: 0,
      swapBounceY: 0,
      talkBounceY: 0,
      isFlatPng: false,
      isAirborneOrFloor: false,
      hasRideOrSitProp: false,
      footSpec,
      leftFootWb: wb.leftFoot,
      rightFootWb: wb.rightFoot,
    });
    const soleY =
      rootY +
      Math.max(
        wb.leftFoot.y + footSpec.footSoleOffsetY * Math.cos(wb.leftFoot.rotation),
        wb.rightFoot.y + footSpec.footSoleOffsetY * Math.cos(wb.rightFoot.rotation)
      ) *
        c.totalScaleY;
    assert.ok(
      Math.abs(soleY - STAGE_FLOOR_Y) < 1e-4,
      `${c.label}: expected sole at ${STAGE_FLOOR_Y}, got ${soleY}`
    );
  }
});

test('computeGroundedRootY handles pocong ground/hop, kuntilanak float, and ride/sit props', () => {
  const pocongSpec = getFootGroundingSpec('human', 'pocong');
  const pocongIdleY = computeGroundedRootY({
    baseTransformY: DEFAULT_TRANSFORM.y,
    baseScale: 1,
    heightScale: 1,
    totalScaleY: 1,
    movement: 'idle',
    rootOffsetY: 0,
    ghostOffsetY: 0,
    facingTurnBounceY: 0,
    swapBounceY: 0,
    talkBounceY: 0,
    isFlatPng: false,
    isAirborneOrFloor: false,
    hasRideOrSitProp: false,
    footSpec: pocongSpec,
  });
  assert.equal(pocongIdleY + pocongSpec.restGroundLocalY, STAGE_FLOOR_Y);

  const kuntiSpec = getFootGroundingSpec('human', 'kuntilanak');
  const kuntiFloatY = computeGroundedRootY({
    baseTransformY: DEFAULT_TRANSFORM.y,
    baseScale: 1,
    heightScale: 1,
    totalScaleY: 1,
    movement: 'idle',
    rootOffsetY: 0,
    ghostOffsetY: -28,
    facingTurnBounceY: 0,
    swapBounceY: 0,
    talkBounceY: 0,
    isFlatPng: false,
    isAirborneOrFloor: false,
    hasRideOrSitProp: false,
    footSpec: kuntiSpec,
  });
  assert.equal(kuntiFloatY + kuntiSpec.restGroundLocalY, STAGE_FLOOR_Y - 28);

  const riderY = computeGroundedRootY({
    baseTransformY: 10,
    baseScale: 1,
    heightScale: 1,
    totalScaleY: 1,
    movement: 'idle',
    rootOffsetY: 0,
    ghostOffsetY: 0,
    facingTurnBounceY: 0,
    swapBounceY: 0,
    talkBounceY: 0,
    isFlatPng: false,
    isAirborneOrFloor: false,
    hasRideOrSitProp: true,
    footSpec: getFootGroundingSpec('human', 'sunny'),
  });
  assert.equal(riderY, 10);
});
