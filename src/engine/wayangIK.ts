import { BoneId } from '../types/puppet';

/**
 * Pure analytical 2-bone Inverse Kinematics solver for the Wayang "Tuding" hand rods.
 * Given a shoulder world position, desired target hand position, and upper/lower segment lengths,
 * returns upper arm and forearm local rotation angles in degrees relative to the torso's rest downward axis.
 */
export function solveTwoBoneArmIK(
  shoulderX: number,
  shoulderY: number,
  targetX: number,
  targetY: number,
  len1: number,
  len2: number,
  torsoRotationRad: number,
  bendSign: 1 | -1,
  upperRestAngleRad = 0,
  foreRestAngleRad = 0
): { upperDeg: number; lowerDeg: number } {
  const safeL1 = Number.isFinite(len1) && len1 > 4 ? len1 : 60;
  const safeL2 = Number.isFinite(len2) && len2 > 4 ? len2 : 52;
  const safeTorso = Number.isFinite(torsoRotationRad) ? torsoRotationRad : 0;

  // Vector from shoulder to target in character local (unflipped) space
  const dx =
    (Number.isFinite(targetX) ? targetX : shoulderX) -
    (Number.isFinite(shoulderX) ? shoulderX : 0);
  const dy =
    (Number.isFinite(targetY) ? targetY : shoulderY) -
    (Number.isFinite(shoulderY) ? shoulderY : 0);
  const distRaw = Math.hypot(dx, dy);
  const maxReach = Math.max(10, safeL1 + safeL2 - 0.5);
  const minReach = Math.max(6, Math.abs(safeL1 - safeL2) + 6);
  const dist = Math.max(minReach, Math.min(maxReach, distRaw));

  const clampUnit = (v: number) =>
    Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;

  // Law of cosines for elbow bend angle (0 = straight arm, +/-PI = folded)
  const cosElbow = clampUnit(
    (dist * dist - safeL1 * safeL1 - safeL2 * safeL2) / (2 * safeL1 * safeL2)
  );
  const elbowAngleRad = bendSign * Math.acos(cosElbow);

  // Law of cosines for shoulder offset relative to target vector
  const cosShoulder = clampUnit(
    (dist * dist + safeL1 * safeL1 - safeL2 * safeL2) / (2 * safeL1 * dist)
  );
  const shoulderOffsetRad = bendSign * Math.acos(cosShoulder);

  // In FK: wx = rx*cos - ry*sin, wy = rx*sin + ry*cos.
  // A bone vector pointing straight down (0, L) rotates by atan2(-dx, dy).
  const targetDirFromDown = Math.atan2(-dx, dy);
  const upperWorldRad = targetDirFromDown - shoulderOffsetRad;

  // Subtract torso rotation AND each bone's own diagonal rest angle
  const upperLocalRad = upperWorldRad - safeTorso - upperRestAngleRad;
  const lowerLocalRad = elbowAngleRad - (foreRestAngleRad - upperRestAngleRad);

  const radToDeg = 180 / Math.PI;
  let upperDeg = upperLocalRad * radToDeg;
  let lowerDeg = lowerLocalRad * radToDeg;

  if (!Number.isFinite(upperDeg)) upperDeg = 0;
  if (!Number.isFinite(lowerDeg)) lowerDeg = 0;

  // Normalize to [-180, 180]
  while (upperDeg > 180) upperDeg -= 360;
  while (upperDeg < -180) upperDeg += 360;
  while (lowerDeg > 180) lowerDeg -= 360;
  while (lowerDeg < -180) lowerDeg += 360;

  return {
    upperDeg: Number(upperDeg.toFixed(1)),
    lowerDeg: Number(lowerDeg.toFixed(1)),
  };
}

export {
  BACKGROUND_PRESETS,
  type BackgroundPresetMeta,
} from './backgrounds';

export function isArmBone(id: BoneId): boolean {
  return (
    id === 'leftUpperArm' ||
    id === 'leftForearm' ||
    id === 'leftHand' ||
    id === 'rightUpperArm' ||
    id === 'rightForearm' ||
    id === 'rightHand'
  );
}
