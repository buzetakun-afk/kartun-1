import type { MovementId } from '../types/puppet';

export type GhostLocomotionMode = 'hop' | 'float' | null;

export type TransformEffectKind =
  | 'ghost_mist_lightning'
  | 'animal_poof'
  | 'cartoon_poof';

export interface TransformEffectSpec {
  kind: TransformEffectKind;
  popText: string;
  popColor: number;
  smokeColor: number;
  accentColor: number;
  shakePower: number;
  flashAlpha: number;
  durationSec: number;
}

export interface GhostMotionDelta {
  offsetY: number;
  squashX: number;
  squashY: number;
  tiltDeg: number;
  shadowScale: number;
  shadowAlphaMul: number;
}

const MOVING_LOCOMOTIONS = new Set<MovementId>([
  'walk',
  'run',
  'sneak',
  'flee',
  'chase',
  'panic_run',
  'back_up',
]);

const FAST_LOCOMOTIONS = new Set<MovementId>([
  'run',
  'flee',
  'chase',
  'panic_run',
]);

/**
 * Returns the authentic locomotion style for Indonesian ghost characters:
 * - Pocong hops with tied legs ('hop')
 * - Kuntilanak glides/floats smoothly above the ground ('float')
 */
export function getGhostLocomotionMode(
  styleOrId?: string | null
): GhostLocomotionMode {
  if (!styleOrId) return null;
  const s = styleOrId.toLowerCase();
  if (s === 'pocong' || s.includes('pocong')) return 'hop';
  if (s === 'kuntilanak' || s.includes('kuntilanak')) return 'float';
  return null;
}

export function isGhostMoving(
  movement: MovementId,
  autoWalkEnergy: number
): boolean {
  return MOVING_LOCOMOTIONS.has(movement) || autoWalkEnergy > 0.08;
}

/**
 * Pure kinematic curve for Pocong hopping (lompat-lompat) with squash & stretch.
 * Returns vertical offset (negative = up in air), scale multipliers, tilt, and shadow scaling.
 */
export function evaluatePocongHop(
  phase: number,
  movement: MovementId,
  autoWalkEnergy: number
): GhostMotionDelta {
  const moving = isGhostMoving(movement, autoWalkEnergy);
  if (!moving) {
    // Subtle eerie standing bob/sway while idle
    const sway = Math.sin(phase * 2.1);
    return {
      offsetY: -Math.abs(sway) * 2.5,
      squashX: 1,
      squashY: 1,
      tiltDeg: sway * 2.2,
      shadowScale: 1,
      shadowAlphaMul: 1,
    };
  }

  const fast = FAST_LOCOMOTIONS.has(movement);
  const hopFreq = fast ? 6.4 : 4.6;
  const hopHeight = fast ? 58 : 42;
  const s = Math.sin(phase * hopFreq);
  const arc = Math.abs(s); // 0 on ground, 1 at peak
  const prevAir = Math.abs(Math.sin(phase * hopFreq - 0.12));
  const nearGround = arc < 0.22;

  // Squash briefly when landing/launching, stretch at mid-hop
  let squashY = 1;
  if (nearGround) {
    const landFactor = 1 - arc / 0.22;
    squashY = 1 - landFactor * (fast ? 0.16 : 0.12);
  } else {
    const stretchFactor = Math.max(0, (arc - prevAir) * 6 + arc * 0.45);
    squashY = 1 + Math.min(0.14, stretchFactor * 0.11);
  }
  const squashX = 1 / Math.sqrt(Math.max(0.65, squashY));
  const tiltDeg = s * (fast ? 9 : 6) + (fast ? 5 : 2.5);

  return {
    offsetY: -arc * hopHeight,
    squashX,
    squashY,
    tiltDeg,
    shadowScale: 1 - arc * 0.26,
    shadowAlphaMul: 1 - arc * 0.4,
  };
}

/**
 * Pure kinematic curve for Kuntilanak smooth floating/gliding (melayang halus).
 */
export function evaluateKuntilanakFloat(
  phase: number,
  movement: MovementId,
  autoWalkEnergy: number
): GhostMotionDelta {
  const moving = isGhostMoving(movement, autoWalkEnergy);
  const fast = FAST_LOCOMOTIONS.has(movement);

  const baseHover = moving ? (fast ? 34 : 26) : 16;
  const bobAmp = moving ? (fast ? 11 : 8) : 6.5;
  const freq = moving ? (fast ? 3.8 : 2.9) : 1.9;
  const bob = Math.sin(phase * freq);
  const offsetY = -(baseHover + bob * bobAmp);

  const tiltDeg = moving
    ? (fast ? 11 : 7) + Math.cos(phase * freq * 0.5) * 2.5
    : Math.sin(phase * 1.4) * 2.2;

  const hoverNorm = Math.min(1, Math.abs(offsetY) / 52);
  return {
    offsetY,
    squashX: 1 - bob * 0.018,
    squashY: 1 + bob * 0.018,
    tiltDeg,
    shadowScale: 1 - hoverNorm * 0.24,
    shadowAlphaMul: 0.72 - hoverNorm * 0.26,
  };
}

/**
 * Picks the automatic transformation VFX based on target character category/species:
 * - Ghost target -> eerie mist & lightning ('ghost_mist_lightning')
 * - Animal target -> warm fluffy cartoon smoke ('animal_poof')
 * - Human/default target -> sparkling magic poof ('cartoon_poof')
 */
export function resolveTransformEffect(target: {
  category?: string;
  species?: string;
  style?: string;
  id?: string;
}): TransformEffectSpec {
  const style = (target.style ?? target.id ?? '').toLowerCase();
  const isGhost =
    target.category === 'hantu' ||
    style.includes('pocong') ||
    style.includes('kuntilanak') ||
    style.includes('tuyul');

  if (isGhost) {
    return {
      kind: 'ghost_mist_lightning',
      popText: style.includes('kuntilanak')
        ? 'HIHII!'
        : style.includes('pocong')
        ? 'WUUUSH!'
        : 'SYUT!',
      popColor: 0xa5f3fc,
      smokeColor: 0xdbeafe,
      accentColor: 0x38bdf8,
      shakePower: 18,
      flashAlpha: 0.48,
      durationSec: 1.05,
    };
  }

  const isAnimal =
    target.category === 'hewan' ||
    target.species === 'cow' ||
    target.species === 'bird' ||
    target.species === 'fish' ||
    target.species === 'cat';

  if (isAnimal) {
    return {
      kind: 'animal_poof',
      popText: 'POOF!',
      popColor: 0xfde047,
      smokeColor: 0xfff7ed,
      accentColor: 0xfb923c,
      shakePower: 11,
      flashAlpha: 0.16,
      durationSec: 0.88,
    };
  }

  return {
    kind: 'cartoon_poof',
    popText: 'TRING!',
    popColor: 0xfef08a,
    smokeColor: 0xf8fafc,
    accentColor: 0xf472b6,
    shakePower: 10,
    flashAlpha: 0.22,
    durationSec: 0.85,
  };
}
