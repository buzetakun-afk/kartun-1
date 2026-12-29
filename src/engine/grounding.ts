import type { BoneDefinition, BoneId, MovementId, PoseMap } from '../types/puppet';
import { clampBoneAngle, DEFAULT_TRANSFORM, degToRad } from './skeleton';

export const STAGE_FLOOR_Y = 192;

/**
 * Movements where the character stands planted on the floor with upper-body acting/emotion
 * (feet should remain symmetrical, level, and flat on the floor).
 */
export const STANDING_PLANTED_MOVEMENTS: ReadonlySet<MovementId> = new Set<MovementId>([
  'idle',
  'stop',
  'wave',
  'nod',
  'shake',
  'point',
  'clap',
  'shrug',
  'ponder',
  'bow',
  'tremble',
  'cheer',
  'salute',
  'scratch_head',
  'cover_face',
  'hold_belly',
  'flex',
  'raise_hand',
  'hands_hips',
  'yawn',
  'listen',
  'explain',
  'lean_in',
  'recoil',
  'fidget',
  'soft_sway',
  'eat',
  'phone',
]);

export interface FootGroundingSpec {
  /** Local distance from ankle bone origin (0,0) down to sole bottom at scale 1. */
  footSoleOffsetY: number;
  /** Default total local Y from body root (0,0) down to rest ground contact at scale 1. */
  restGroundLocalY: number;
  /** True for characters rendered strictly on body bone without separate articulated foot bones. */
  isSingleBodyBottom: boolean;
}

export function getFootGroundingSpec(
  species?: string,
  style?: string
): FootGroundingSpec {
  if (style === 'pocong') {
    return {
      footSoleOffsetY: 0,
      restGroundLocalY: 148,
      isSingleBodyBottom: true,
    };
  }
  if (style === 'kuntilanak') {
    return {
      footSoleOffsetY: 0,
      restGroundLocalY: 154,
      isSingleBodyBottom: true,
    };
  }
  if (species === 'cat' || species === 'bird') {
    return {
      footSoleOffsetY: 20,
      restGroundLocalY: 144,
      isSingleBodyBottom: false,
    };
  }
  if (species === 'fish') {
    return {
      footSoleOffsetY: 18,
      restGroundLocalY: 142,
      isSingleBodyBottom: false,
    };
  }
  return {
    footSoleOffsetY: 22,
    restGroundLocalY: 146,
    isSingleBodyBottom: false,
  };
}

export function hasManualLegPose(manualPose: PoseMap): boolean {
  return (
    Math.abs(manualPose.leftThigh) > 2.5 ||
    Math.abs(manualPose.leftShin) > 2.5 ||
    Math.abs(manualPose.leftFoot) > 2.5 ||
    Math.abs(manualPose.rightThigh) > 2.5 ||
    Math.abs(manualPose.rightShin) > 2.5 ||
    Math.abs(manualPose.rightFoot) > 2.5
  );
}

/**
 * Keeps both standing legs vertical and both foot soles level & flat on the floor
 * even when the torso (`body`) leans/sways for breathing, bowing, or talking.
 * Returns optional small local hip Y offsets so left & right ankles hit the exact same floor height.
 */
export function stabilizeStandingFeetPose(
  pose: PoseMap,
  movement: MovementId,
  manualPose: PoseMap,
  bones: BoneDefinition[],
  baseBoneOffsets?: Partial<Record<BoneId, { x: number; y: number }>>,
  skip = false
): Partial<Record<BoneId, { x: number; y: number }>> | undefined {
  if (
    skip ||
    !STANDING_PLANTED_MOVEMENTS.has(movement) ||
    hasManualLegPose(manualPose)
  ) {
    return baseBoneOffsets;
  }

  const byId = new Map<BoneId, BoneDefinition>();
  for (const b of bones) byId.set(b.id, b);

  const bodyBone = byId.get('body');
  const lThighBone = byId.get('leftThigh');
  const lShinBone = byId.get('leftShin');
  const lFootBone = byId.get('leftFoot');
  const rThighBone = byId.get('rightThigh');
  const rShinBone = byId.get('rightShin');
  const rFootBone = byId.get('rightFoot');

  if (
    !bodyBone ||
    !lThighBone ||
    !lShinBone ||
    !lFootBone ||
    !rThighBone ||
    !rShinBone ||
    !rFootBone
  ) {
    return baseBoneOffsets;
  }

  // Counter-rotate thighs against torso tilt so legs stay upright under the hips
  const bodyDeg = Number.isFinite(pose.body) ? pose.body : 0;
  pose.leftThigh = clampBoneAngle(bones, 'leftThigh', pose.leftThigh - bodyDeg);
  pose.rightThigh = clampBoneAngle(bones, 'rightThigh', pose.rightThigh - bodyDeg);

  // Level both feet parallel to the horizontal floor (world rotation = 0)
  const lWorldShinDeg = bodyDeg + pose.leftThigh + pose.leftShin;
  const rWorldShinDeg = bodyDeg + pose.rightThigh + pose.rightShin;
  pose.leftFoot = clampBoneAngle(bones, 'leftFoot', -lWorldShinDeg);
  pose.rightFoot = clampBoneAngle(bones, 'rightFoot', -rWorldShinDeg);

  // Compensate vertical hip seesaw caused by torso rotation over horizontal hip spacing
  const bodyRad = (bodyBone.restRotation || 0) + degToRad(bodyDeg);
  const cosB = Math.cos(bodyRad);
  const sinB = Math.sin(bodyRad);

  const lBaseOff = baseBoneOffsets?.leftThigh;
  const rBaseOff = baseBoneOffsets?.rightThigh;
  const lHipLocalX = lThighBone.restX + (lBaseOff?.x ?? 0);
  const lHipLocalY = lThighBone.restY + (lBaseOff?.y ?? 0);
  const rHipLocalX = rThighBone.restX + (rBaseOff?.x ?? 0);
  const rHipLocalY = rThighBone.restY + (rBaseOff?.y ?? 0);

  const lHipWorldY = lHipLocalX * sinB + lHipLocalY * cosB;
  const rHipWorldY = rHipLocalX * sinB + rHipLocalY * cosB;

  const lThighRad = bodyRad + (lThighBone.restRotation || 0) + degToRad(pose.leftThigh);
  const rThighRad = bodyRad + (rThighBone.restRotation || 0) + degToRad(pose.rightThigh);
  const lShinRad = lThighRad + (lShinBone.restRotation || 0) + degToRad(pose.leftShin);
  const rShinRad = rThighRad + (rShinBone.restRotation || 0) + degToRad(pose.rightShin);

  const lLegDrop =
    lShinBone.restY * Math.cos(lThighRad) + lFootBone.restY * Math.cos(lShinRad);
  const rLegDrop =
    rShinBone.restY * Math.cos(rThighRad) + rFootBone.restY * Math.cos(rShinRad);

  const lAnkleY = lHipWorldY + lLegDrop;
  const rAnkleY = rHipWorldY + rLegDrop;
  const targetAnkleY = (lAnkleY + rAnkleY) * 0.5;

  const lShiftWorldY = Math.max(-12, Math.min(12, targetAnkleY - lAnkleY));
  const rShiftWorldY = Math.max(-12, Math.min(12, targetAnkleY - rAnkleY));

  if (Math.abs(lShiftWorldY) < 0.01 && Math.abs(rShiftWorldY) < 0.01) {
    return baseBoneOffsets;
  }

  // Convert vertical world shift into body-local offset so feet move purely vertically on screen
  const nextOffsets: Partial<Record<BoneId, { x: number; y: number }>> = baseBoneOffsets
    ? { ...baseBoneOffsets }
    : {};
  nextOffsets.leftThigh = {
    x: (lBaseOff?.x ?? 0) + lShiftWorldY * sinB,
    y: (lBaseOff?.y ?? 0) + lShiftWorldY * cosB,
  };
  nextOffsets.rightThigh = {
    x: (rBaseOff?.x ?? 0) + rShiftWorldY * sinB,
    y: (rBaseOff?.y ?? 0) + rShiftWorldY * cosB,
  };
  return nextOffsets;
}

export interface GroundRootYInput {
  baseTransformY: number;
  baseScale: number;
  heightScale: number;
  totalScaleY: number;
  movement: MovementId;
  rootOffsetY: number;
  ghostOffsetY: number;
  facingTurnBounceY: number;
  swapBounceY: number;
  talkBounceY: number;
  isFlatPng: boolean;
  isAirborneOrFloor: boolean;
  hasRideOrSitProp: boolean;
  footSpec: FootGroundingSpec;
  leftFootWb?: { y: number; rotation: number };
  rightFootWb?: { y: number; rotation: number };
  floorY?: number;
}

/**
 * Computes the exact vertical root Y for an actor so that feet rest squarely on STAGE_FLOOR_Y (192)
 * across all character scales, postures (bocil/jangkung), animals, ghosts, and standing animations,
 * while preserving prop seating, manual drags, jumps, and Kuntilanak hover.
 */
export function computeGroundedRootY(input: GroundRootYInput): number {
  const {
    baseTransformY,
    totalScaleY,
    movement,
    rootOffsetY,
    ghostOffsetY,
    facingTurnBounceY,
    swapBounceY,
    talkBounceY,
    isFlatPng,
    isAirborneOrFloor,
    hasRideOrSitProp,
    footSpec,
    leftFootWb,
    rightFootWb,
    floorY = STAGE_FLOOR_Y,
  } = input;

  if (isFlatPng || hasRideOrSitProp) {
    return (
      baseTransformY +
      rootOffsetY +
      talkBounceY +
      ghostOffsetY +
      facingTurnBounceY +
      swapBounceY
    );
  }

  const manualDeltaY = baseTransformY - DEFAULT_TRANSFORM.y;
  const isDefaultGroundTransform = Math.abs(manualDeltaY) <= 1.5;

  // Standing / idle / talking on the floor: pin the live foot sole right onto the floor line
  if (
    STANDING_PLANTED_MOVEMENTS.has(movement) &&
    !footSpec.isSingleBodyBottom &&
    isDefaultGroundTransform &&
    leftFootWb &&
    rightFootWb
  ) {
    const lSoleY =
      leftFootWb.y + footSpec.footSoleOffsetY * Math.cos(leftFootWb.rotation);
    const rSoleY =
      rightFootWb.y + footSpec.footSoleOffsetY * Math.cos(rightFootWb.rotation);
    const lowestSoleLocalY = Math.max(lSoleY, rSoleY);
    const pinnedRootY = floorY - lowestSoleLocalY * totalScaleY;
    // Allow subtle jump-bounce only for cheer while staying grounded on floor poses
    const bounceAllowance = movement === 'cheer' ? rootOffsetY : 0;
    return pinnedRootY + bounceAllowance + facingTurnBounceY + swapBounceY;
  }

  // Locomotion, ghosts, jumps, and floor poses: anchor rest sole height cleanly to floorY
  const restGroundY = floorY - footSpec.restGroundLocalY * totalScaleY;
  const rawAnchorDelta = restGroundY - DEFAULT_TRANSFORM.y;

  // Purely airborne/sky modes (fly, float, swim) shouldn't snap down to ground
  const isPureAirborne =
    movement === 'fly' || movement === 'float' || movement === 'swim';
  const anchorDelta = isPureAirborne || isAirborneOrFloor
    ? isAirborneOrFloor && !isPureAirborne && isDefaultGroundTransform
      ? rawAnchorDelta
      : 0
    : rawAnchorDelta;

  return (
    DEFAULT_TRANSFORM.y +
    manualDeltaY +
    anchorDelta +
    rootOffsetY +
    talkBounceY +
    ghostOffsetY +
    facingTurnBounceY +
    swapBounceY
  );
}
