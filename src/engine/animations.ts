import { getVoiceLevel } from './voiceAudio';
import { ExpressionId, MovementId, PoseMap } from '../types/puppet';
import { BONE_IDS, createZeroPose } from './skeleton';

export interface ProceduralMotionFrame {
  poseOffset: PoseMap;
  rootOffsetX: number;
  rootOffsetY: number;
  rootTiltDeg: number;
  squashX: number;
  squashY: number;
}

export const EXPRESSION_META: Array<{ id: ExpressionId; label: string }> = [
  { id: 'neutral', label: 'Normal' },
  { id: 'happy', label: 'Senang' },
  { id: 'smile', label: 'Senyum' },
  { id: 'angry', label: 'Marah' },
  { id: 'sad', label: 'Sedih' },
  { id: 'surprised', label: 'Terkejut' },
  { id: 'blink', label: 'Berkedip' },
  { id: 'talking', label: 'Berbicara' },
  { id: 'laughing', label: 'Tertawa' },
  { id: 'crying', label: 'Menangis' },
  { id: 'afraid', label: 'Takut' },
  { id: 'confused', label: 'Bingung' },
  { id: 'thinking', label: 'Berpikir' },
  { id: 'shy', label: 'Malu' },
  { id: 'love', label: 'Jatuh cinta' },
  { id: 'sleepy', label: 'Mengantuk' },
  { id: 'disgusted', label: 'Jijik' },
  { id: 'proud', label: 'Bangga' },
  { id: 'pain', label: 'Kesakitan' },
  { id: 'wink', label: 'Kedip sebelah' },
];

export const MOVEMENT_META: Array<{ id: MovementId; label: string }> = [
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'jump', label: 'Lompat' },
  { id: 'wave', label: 'Melambai' },
  { id: 'idle', label: 'Diam' },
  { id: 'dance', label: 'Menari' },
  { id: 'stop', label: 'Berhenti' },
  { id: 'nod', label: 'Mengangguk' },
  { id: 'shake', label: 'Menggeleng' },
  { id: 'point', label: 'Menunjuk' },
  { id: 'sit', label: 'Duduk' },
  { id: 'clap', label: 'Tepuk tangan' },
  { id: 'shrug', label: 'Mengangkat bahu' },
  { id: 'ponder', label: 'Tangan di dagu' },
  { id: 'fall', label: 'Jatuh' },
  { id: 'bow', label: 'Membungkuk' },
  { id: 'sleep', label: 'Tidur' },
  { id: 'tremble', label: 'Gemetar' },
  { id: 'stomp', label: 'Hentak kaki' },
  { id: 'cheer', label: 'Sorak' },
  { id: 'sneak', label: 'Mengendap' },
  { id: 'punch', label: 'Memukul' },
  { id: 'kick', label: 'Menendang' },
];

/**
 * Generates smooth procedural skeletal offsets for any active movement preset.
 * Pure math — works identically on the starter puppet and any custom cutout rig.
 */
export function evaluateMovement(
  movement: MovementId,
  phaseTime: number
): ProceduralMotionFrame {
  const pose = createZeroPose();
  let rootOffsetX = 0;
  let rootOffsetY = 0;
  let rootTiltDeg = 0;
  let squashX = 1;
  let squashY = 1;

  if (movement === 'stop') {
    return { poseOffset: pose, rootOffsetX, rootOffsetY, rootTiltDeg, squashX, squashY };
  }

  if (movement === 'idle') {
    const breath = Math.sin(phaseTime * 2.1);
    const sway = Math.sin(phaseTime * 1.15);
    pose.body = sway * 1.8;
    pose.head = -sway * 2.4 + breath * 1.5;
    pose.leftUpperArm = 4 + breath * 3.5;
    pose.leftForearm = -6 - breath * 2.5;
    pose.rightUpperArm = -4 - breath * 3.5;
    pose.rightForearm = 6 + breath * 2.5;
    pose.leftHand = breath * 4;
    pose.rightHand = -breath * 4;
    rootOffsetY = -breath * 3.2;
    squashX = 1 + breath * 0.014;
    squashY = 1 - breath * 0.014;
  } else if (movement === 'walk') {
    const w = phaseTime * 5.2;
    const s = Math.sin(w);
    const c = Math.cos(w);
    const bounce = Math.abs(s);

    pose.body = s * 3.2;
    pose.head = -s * 2.6 + Math.sin(w * 2) * 1.8;

    // Legs alternate
    pose.leftThigh = s * 28;
    pose.leftShin = Math.max(0, -c) * 28 + 4;
    pose.leftFoot = -s * 12;

    pose.rightThigh = -s * 28;
    pose.rightShin = Math.max(0, c) * 28 + 4;
    pose.rightFoot = s * 12;

    // Arms counter-swing
    pose.leftUpperArm = -s * 26;
    pose.leftForearm = -18 - Math.max(0, s) * 14;
    pose.leftHand = -s * 8;

    pose.rightUpperArm = s * 26;
    pose.rightForearm = 18 + Math.max(0, -s) * 14;
    pose.rightHand = s * 8;

    rootOffsetY = -bounce * 9;
    rootTiltDeg = s * 1.5;
  } else if (movement === 'run') {
    const w = phaseTime * 9.4;
    const s = Math.sin(w);
    const c = Math.cos(w);
    const strideBounce = Math.sin(w * 2);

    pose.body = 8 + s * 4.5;
    pose.head = -7 + Math.sin(w * 2) * 3;

    pose.leftThigh = s * 48;
    pose.leftShin = Math.max(0, -c) * 58 + 10;
    pose.leftFoot = -s * 18;

    pose.rightThigh = -s * 48;
    pose.rightShin = Math.max(0, c) * 58 + 10;
    pose.rightFoot = s * 18;

    pose.leftUpperArm = -s * 46;
    pose.leftForearm = -52 - Math.max(0, s) * 18;
    pose.leftHand = -10;

    pose.rightUpperArm = s * 46;
    pose.rightForearm = 52 + Math.max(0, -s) * 18;
    pose.rightHand = 10;

    rootOffsetY = -Math.max(0, strideBounce) * 22 - 4;
    rootTiltDeg = 4;
    squashX = 1 + (strideBounce < 0 ? 0.035 : -0.02);
    squashY = 1 + (strideBounce < 0 ? -0.035 : 0.02);
  } else if (movement === 'jump') {
    const cycle = (phaseTime * 1.35) % 1;
    if (cycle < 0.22) {
      // Anticipation crouch
      const t = Math.sin((cycle / 0.22) * (Math.PI / 2));
      rootOffsetY = t * 28;
      pose.body = t * 10;
      pose.head = -t * 10;
      pose.leftThigh = -t * 36;
      pose.leftShin = t * 62;
      pose.rightThigh = -t * 36;
      pose.rightShin = t * 62;
      pose.leftUpperArm = t * 28;
      pose.leftForearm = -t * 25;
      pose.rightUpperArm = -t * 28;
      pose.rightForearm = t * 25;
      squashX = 1 + t * 0.1;
      squashY = 1 - t * 0.1;
    } else if (cycle < 0.72) {
      // Airborne arc
      const airT = (cycle - 0.22) / 0.5;
      const arc = Math.sin(airT * Math.PI);
      rootOffsetY = -arc * 108;
      pose.body = (airT - 0.5) * -8;
      pose.head = -arc * 8;
      pose.leftUpperArm = 118 * arc;
      pose.leftForearm = 18 * arc;
      pose.rightUpperArm = -118 * arc;
      pose.rightForearm = -18 * arc;
      pose.leftThigh = -18 * arc;
      pose.leftShin = 26 * arc;
      pose.rightThigh = 14 * arc;
      pose.rightShin = 16 * arc;
      squashX = 1 - arc * 0.055;
      squashY = 1 + arc * 0.065;
    } else {
      // Soft landing recovery
      const t = Math.sin(((cycle - 0.72) / 0.28) * Math.PI);
      rootOffsetY = t * 20;
      pose.body = t * 6;
      pose.leftThigh = -t * 24;
      pose.leftShin = t * 40;
      pose.rightThigh = -t * 24;
      pose.rightShin = t * 40;
      pose.leftUpperArm = t * 20;
      pose.rightUpperArm = -t * 20;
      squashX = 1 + t * 0.08;
      squashY = 1 - t * 0.08;
    }
  } else if (movement === 'wave') {
    const w = phaseTime * 6.5;
    const sway = Math.sin(phaseTime * 2.2);
    pose.body = sway * 3.5;
    pose.head = 8 + sway * 4;
    // Left arm relaxes softly
    pose.leftUpperArm = 8 + sway * 4;
    pose.leftForearm = -12;
    // Right arm lifts high and waves cheerfully
    pose.rightUpperArm = -132 + Math.sin(w) * 8;
    pose.rightForearm = -36 + Math.sin(w - 0.5) * 28;
    pose.rightHand = Math.sin(w - 0.9) * 28;
    rootOffsetY = -Math.abs(sway) * 4;
  } else if (movement === 'dance') {
    const beat = phaseTime * 6.8;
    const bounce = Math.abs(Math.sin(beat));
    const groove = Math.sin(beat * 0.5);
    const step = Math.sin(beat);

    rootOffsetX = groove * 18;
    rootOffsetY = -bounce * 18;
    rootTiltDeg = groove * 5.5;
    pose.body = groove * 12;
    pose.head = -groove * 14 + Math.sin(beat * 2) * 5;

    pose.leftUpperArm = 55 + Math.sin(beat) * 58;
    pose.leftForearm = -42 + Math.cos(beat) * 38;
    pose.leftHand = Math.sin(beat * 2) * 26;

    pose.rightUpperArm = -55 + Math.sin(beat) * 58;
    pose.rightForearm = 42 - Math.cos(beat) * 38;
    pose.rightHand = -Math.sin(beat * 2) * 26;

    pose.leftThigh = -12 + step * 18;
    pose.leftShin = bounce * 24;
    pose.leftFoot = -step * 10;

    pose.rightThigh = 12 + step * 18;
    pose.rightShin = bounce * 24;
    pose.rightFoot = step * 10;

    squashX = 1 + (1 - bounce) * 0.045;
    squashY = 1 - (1 - bounce) * 0.045;
  } else if (movement === 'nod') {
    const beat = Math.sin(phaseTime * 5.5);
    pose.head = beat * 16;
    pose.body = Math.abs(beat) * 2;
  } else if (movement === 'shake') {
    pose.head = Math.sin(phaseTime * 8) * 18;
    pose.body = Math.sin(phaseTime * 8) * 3;
  } else if (movement === 'point') {
    pose.rightUpperArm = -105 + Math.sin(phaseTime * 2) * 3;
    pose.rightForearm = -12;
    pose.rightHand = -8;
    pose.body = -3;
  } else if (movement === 'sit' || movement === 'sleep') {
    pose.body = movement === 'sleep' ? 18 : 12;
    pose.head = movement === 'sleep' ? 28 : 8;
    pose.leftThigh = -78; pose.rightThigh = -78;
    pose.leftShin = 92; pose.rightShin = 92;
    pose.leftUpperArm = 24; pose.rightUpperArm = -24;
    if (movement === 'sleep') {
      pose.leftForearm = -28 + Math.sin(phaseTime * 2) * 2;
      pose.rightForearm = 28 - Math.sin(phaseTime * 2) * 2;
      rootOffsetY = 10 + Math.sin(phaseTime * 1.8) * 2;
    }
  } else if (movement === 'clap') {
    const clap = Math.sin(phaseTime * 9);
    pose.leftUpperArm = -105; pose.rightUpperArm = 105;
    pose.leftForearm = 48 + clap * 22; pose.rightForearm = -48 - clap * 22;
    pose.leftHand = clap * 12; pose.rightHand = -clap * 12;
  } else if (movement === 'shrug') {
    const shrug = Math.sin(phaseTime * 2.8);
    pose.leftUpperArm = 48 + shrug * 5; pose.rightUpperArm = -48 - shrug * 5;
    pose.leftForearm = -35; pose.rightForearm = 35;
    pose.head = Math.sin(phaseTime * 2.8) * 5;
  } else if (movement === 'ponder') {
    pose.rightUpperArm = -72; pose.rightForearm = -78; pose.rightHand = -18;
    pose.head = -12 + Math.sin(phaseTime * 2) * 3;
    pose.leftUpperArm = 12; pose.leftForearm = -10;
  } else if (movement === 'fall') {
    const t = Math.min(1, (phaseTime % 2.2) / 0.7);
    rootTiltDeg = t * 78;
    rootOffsetY = t * 34;
    pose.leftUpperArm = -125; pose.rightUpperArm = 125;
    pose.leftThigh = -35; pose.rightThigh = 35;
    pose.leftShin = 45; pose.rightShin = 45;
  } else if (movement === 'bow') {
    const bow = (1 - Math.cos(phaseTime * 2.2)) / 2;
    pose.body = bow * 32; pose.head = bow * 24;
    pose.leftUpperArm = 18; pose.rightUpperArm = -18;
  } else if (movement === 'tremble') {
    const shake = Math.sin(phaseTime * 28);
    pose.body = shake * 4; pose.head = shake * 7;
    pose.leftUpperArm = 18 + shake * 12; pose.rightUpperArm = -18 - shake * 12;
    pose.leftForearm = -18 + shake * 9; pose.rightForearm = 18 - shake * 9;
    rootOffsetX = shake * 2; rootOffsetY = Math.abs(shake) * 2;
  } else if (movement === 'stomp') {
    const beat = Math.sin(phaseTime * 5);
    pose.body = Math.abs(beat) * 5; pose.head = -Math.abs(beat) * 4;
    pose.leftThigh = beat > 0 ? -42 : 4; pose.leftShin = beat > 0 ? 55 : 0;
    pose.rightThigh = beat > 0 ? 4 : -42; pose.rightShin = beat > 0 ? 0 : 55;
    pose.leftUpperArm = 35; pose.rightUpperArm = -35;
  } else if (movement === 'cheer') {
    const bounce = Math.abs(Math.sin(phaseTime * 6));
    pose.leftUpperArm = -145 + Math.sin(phaseTime * 7) * 8;
    pose.rightUpperArm = 145 - Math.sin(phaseTime * 7) * 8;
    pose.leftForearm = -25; pose.rightForearm = 25;
    rootOffsetY = -bounce * 18; pose.body = -bounce * 5;
  } else if (movement === 'sneak') {
    const step = Math.sin(phaseTime * 3.8);
    pose.body = 22; pose.head = -18 + step * 3;
    pose.leftThigh = step * 18; pose.rightThigh = -step * 18;
    pose.leftUpperArm = -25; pose.rightUpperArm = 25;
    pose.leftForearm = -55; pose.rightForearm = 55;
    rootOffsetY = -Math.abs(step) * 3;
  } else if (movement === 'punch') {
    const strike = Math.max(0, Math.sin(phaseTime * 4));
    pose.body = -strike * 12;
    pose.rightUpperArm = -90 - strike * 65;
    pose.rightForearm = -strike * 28;
    rootOffsetX = strike * 8;
  } else if (movement === 'kick') {
    const strike = Math.max(0, Math.sin(phaseTime * 4));
    pose.body = -strike * 10;
    pose.rightThigh = -strike * 75;
    pose.rightShin = strike * 32;
    pose.leftUpperArm = 35; pose.rightUpperArm = -35;
    rootOffsetX = -strike * 4;
  }

  return {
    poseOffset: pose,
    rootOffsetX,
    rootOffsetY,
    rootTiltDeg,
    squashX,
    squashY,
  };
}

export function combinePoses(manual: PoseMap, procedural: PoseMap): PoseMap {
  const result = createZeroPose();
  for (const id of BONE_IDS) {
    result[id] = manual[id] + procedural[id];
  }
  return result;
}

export interface FaceExpressionState {
  leftEyeOpen: number;
  rightEyeOpen: number;
  pupilScale: number;
  browLeftTilt: number;
  browRightTilt: number;
  browOffsetY: number;
  mouthOpen: number;
  mouthCurve: number; // -1 frown, 0 neutral, +1 big smile
  mouthWidth: number;
  showBlush: boolean;
}

/**
 * Computes animated facial expression parameters for any expression mode.
 */
export function evaluateFaceExpression(
  expression: ExpressionId,
  elapsedTime: number,
  isTalking = false
): FaceExpressionState {
  if (isTalking && expression !== 'talking') {
    const mood = evaluateFaceExpression(expression, elapsedTime);
    const speech = evaluateFaceExpression('talking', elapsedTime);
    return { ...mood, mouthOpen: getVoiceLevel() ?? speech.mouthOpen };
  }
  // Subtle natural blink every ~3.6 seconds when eyes are otherwise open
  const blinkPhase = elapsedTime % 3.6;
  const autoBlink =
    blinkPhase > 3.44 && blinkPhase < 3.58
      ? Math.max(0.08, Math.abs((blinkPhase - 3.51) / 0.07))
      : 1;

  switch (expression) {
    case 'neutral':
      return {
        leftEyeOpen: 0.96 * autoBlink,
        rightEyeOpen: 0.96 * autoBlink,
        pupilScale: 1.0,
        browLeftTilt: 0,
        browRightTilt: 0,
        browOffsetY: 0,
        mouthOpen: 0,
        mouthCurve: 0.06,
        mouthWidth: 0.85,
        showBlush: false,
      };
    case 'happy':
      return {
        leftEyeOpen: 0.9 * autoBlink,
        rightEyeOpen: 0.9 * autoBlink,
        pupilScale: 1.08,
        browLeftTilt: -0.14,
        browRightTilt: 0.14,
        browOffsetY: -4,
        mouthOpen: 0.72,
        mouthCurve: 1.0,
        mouthWidth: 1.15,
        showBlush: true,
      };
    case 'smile':
      return {
        leftEyeOpen: 0.95 * autoBlink,
        rightEyeOpen: 0.95 * autoBlink,
        pupilScale: 1.0,
        browLeftTilt: -0.05,
        browRightTilt: 0.05,
        browOffsetY: -2,
        mouthOpen: 0.12,
        mouthCurve: 0.85,
        mouthWidth: 1.0,
        showBlush: true,
      };
    case 'angry':
      return {
        leftEyeOpen: 0.78 * autoBlink,
        rightEyeOpen: 0.78 * autoBlink,
        pupilScale: 0.86,
        browLeftTilt: 0.42,
        browRightTilt: -0.42,
        browOffsetY: 6,
        mouthOpen: 0.35,
        mouthCurve: -0.85,
        mouthWidth: 0.9,
        showBlush: false,
      };
    case 'sad':
      return {
        leftEyeOpen: 0.68 * autoBlink,
        rightEyeOpen: 0.68 * autoBlink,
        pupilScale: 1.02,
        browLeftTilt: -0.34,
        browRightTilt: 0.34,
        browOffsetY: 4,
        mouthOpen: 0.1,
        mouthCurve: -0.92,
        mouthWidth: 0.82,
        showBlush: false,
      };
    case 'surprised':
      return {
        leftEyeOpen: 1.32,
        rightEyeOpen: 1.32,
        pupilScale: 0.72,
        browLeftTilt: -0.1,
        browRightTilt: 0.1,
        browOffsetY: -10,
        mouthOpen: 0.95,
        mouthCurve: 0.0,
        mouthWidth: 0.62,
        showBlush: false,
      };
    case 'blink':
      return {
        leftEyeOpen: 0.06,
        rightEyeOpen: 0.06,
        pupilScale: 1.0,
        browLeftTilt: 0,
        browRightTilt: 0,
        browOffsetY: 2,
        mouthOpen: 0.08,
        mouthCurve: 0.4,
        mouthWidth: 0.9,
        showBlush: false,
      };
    case 'laughing':
      return { leftEyeOpen: 0.18, rightEyeOpen: 0.18, pupilScale: 1, browLeftTilt: -0.12, browRightTilt: 0.12, browOffsetY: -3, mouthOpen: 0.85, mouthCurve: 1, mouthWidth: 1.2, showBlush: true };
    case 'crying':
      return { leftEyeOpen: 0.42, rightEyeOpen: 0.42, pupilScale: 1.08, browLeftTilt: -0.48, browRightTilt: 0.48, browOffsetY: 5, mouthOpen: 0.24, mouthCurve: -1, mouthWidth: 0.9, showBlush: false };
    case 'afraid':
      return { leftEyeOpen: 1.3, rightEyeOpen: 1.3, pupilScale: 0.65, browLeftTilt: -0.32, browRightTilt: 0.32, browOffsetY: -8, mouthOpen: 0.72, mouthCurve: -0.35, mouthWidth: 0.72, showBlush: false };
    case 'confused':
      return { leftEyeOpen: 0.95, rightEyeOpen: 1.15, pupilScale: 0.9, browLeftTilt: -0.3, browRightTilt: 0.12, browOffsetY: -2, mouthOpen: 0.12, mouthCurve: -0.12, mouthWidth: 0.8, showBlush: false };
    case 'thinking':
      return { leftEyeOpen: 0.88, rightEyeOpen: 0.88, pupilScale: 0.82, browLeftTilt: -0.12, browRightTilt: 0.28, browOffsetY: -4, mouthOpen: 0.04, mouthCurve: 0.12, mouthWidth: 0.7, showBlush: false };
    case 'shy':
      return { leftEyeOpen: 0.58, rightEyeOpen: 0.58, pupilScale: 0.9, browLeftTilt: -0.18, browRightTilt: 0.18, browOffsetY: 1, mouthOpen: 0.08, mouthCurve: 0.55, mouthWidth: 0.72, showBlush: true };
    case 'love':
      return { leftEyeOpen: 0.72, rightEyeOpen: 0.72, pupilScale: 1.25, browLeftTilt: -0.18, browRightTilt: 0.18, browOffsetY: -5, mouthOpen: 0.16, mouthCurve: 0.9, mouthWidth: 1.05, showBlush: true };
    case 'sleepy':
      return { leftEyeOpen: 0.22, rightEyeOpen: 0.22, pupilScale: 0.8, browLeftTilt: 0.08, browRightTilt: -0.08, browOffsetY: 4, mouthOpen: 0.08, mouthCurve: -0.08, mouthWidth: 0.85, showBlush: false };
    case 'disgusted':
      return { leftEyeOpen: 0.62, rightEyeOpen: 0.72, pupilScale: 0.82, browLeftTilt: 0.32, browRightTilt: -0.18, browOffsetY: 3, mouthOpen: 0.12, mouthCurve: -0.62, mouthWidth: 0.72, showBlush: false };
    case 'proud':
      return { leftEyeOpen: 0.88, rightEyeOpen: 0.88, pupilScale: 1.05, browLeftTilt: -0.2, browRightTilt: 0.2, browOffsetY: -5, mouthOpen: 0.08, mouthCurve: 0.8, mouthWidth: 1.05, showBlush: false };
    case 'pain':
      return { leftEyeOpen: 0.34, rightEyeOpen: 0.34, pupilScale: 0.75, browLeftTilt: 0.5, browRightTilt: -0.5, browOffsetY: 6, mouthOpen: 0.62, mouthCurve: -0.8, mouthWidth: 0.9, showBlush: false };
    case 'wink':
      return { leftEyeOpen: 0.06, rightEyeOpen: 0.96, pupilScale: 1, browLeftTilt: -0.12, browRightTilt: 0.08, browOffsetY: -2, mouthOpen: 0.08, mouthCurve: 0.72, mouthWidth: 0.95, showBlush: true };
    case 'talking': {
      const talk =
        Math.abs(Math.sin(elapsedTime * 11.5)) * 0.6 +
        Math.abs(Math.sin(elapsedTime * 17.3)) * 0.4;
      const widthWave = 0.78 + Math.abs(Math.cos(elapsedTime * 8.2)) * 0.36;
      return {
        leftEyeOpen: 0.98 * autoBlink,
        rightEyeOpen: 0.98 * autoBlink,
        pupilScale: 1.02,
        browLeftTilt: -0.06 + Math.sin(elapsedTime * 5) * 0.06,
        browRightTilt: 0.06 - Math.sin(elapsedTime * 5) * 0.06,
        browOffsetY: -2 - Math.sin(elapsedTime * 5.2) * 2.5,
        mouthOpen: getVoiceLevel() ?? 0.18 + talk * 0.75,
        mouthCurve: 0.35,
        mouthWidth: widthWave,
        showBlush: false,
      };
    }
  }
}
