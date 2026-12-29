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
  { id: 'crouch', label: 'Jongkok' },
  { id: 'cross_leg', label: 'Bersila' },
  { id: 'crawl', label: 'Merangkak' },
  { id: 'lie_down', label: 'Rebahan' },
  { id: 'dead', label: 'Mati / Pingsan' },
  { id: 'slip', label: 'Terpeleset' },
  { id: 'fly', label: 'Terbang' },
  { id: 'float', label: 'Melayang' },
  { id: 'swim', label: 'Berenang' },
  { id: 'flip', label: 'Salto' },
  { id: 'roll', label: 'Berguling' },
  { id: 'prostrate', label: 'Sujud' },
  { id: 'meditate', label: 'Bertapa' },
  { id: 'salute', label: 'Hormat' },
  { id: 'stance', label: 'Kuda-kuda' },
  { id: 'row', label: 'Mendayung' },
  { id: 'back_up', label: 'Mundur' },
  { id: 'flee', label: 'Ngacir' },
  { id: 'push', label: 'Dorong' },
  { id: 'pull', label: 'Tarik' },
  { id: 'scratch_head', label: 'Garuk kepala' },
  { id: 'cover_face', label: 'Tutup muka' },
  { id: 'hold_belly', label: 'Pegang perut' },
  { id: 'flex', label: 'Pamer otot' },
  { id: 'raise_hand', label: 'Angkat tangan' },
  { id: 'hands_hips', label: 'Tangan pinggang' },
  { id: 'hip_sway', label: 'Goyang pinggul' },
  { id: 'sad_sit', label: 'Duduk sedih' },
  { id: 'panic_run', label: 'Lari panik' },
  { id: 'scream_up', label: 'Teriak ke atas' },
  { id: 'yawn', label: 'Menguap' },
  { id: 'peek', label: 'Mengintip' },
  { id: 'listen', label: 'Mendengarkan' },
  { id: 'explain', label: 'Menjelaskan' },
  { id: 'lean_in', label: 'Condong mendekat' },
  { id: 'recoil', label: 'Refleks kaget' },
  { id: 'fidget', label: 'Gelisah kecil' },
  { id: 'soft_sway', label: 'Goyang santai' },
  { id: 'dangdut', label: 'Joget Dangdut' },
  { id: 'eat', label: 'Makan' },
  { id: 'phone', label: 'Main HP' },
  { id: 'chase', label: 'Kejar-kejaran' },
  { id: 'ride_moto', label: 'Naik Motor' },
  { id: 'carry', label: 'Bawa Barang' },
  { id: 'fight', label: 'Berkelahi' },
];

/** Soft positive ramp without hard velocity kink (C1 smooth replacing Math.max(0, x)). */
function softPos(x: number, sharpness = 0.22): number {
  return 0.5 * (x + Math.sqrt(x * x + sharpness * sharpness)) - sharpness * 0.5;
}

/** Smooth absolute value without bounce kink at zero crossings. */
function softAbs(x: number, sharpness = 0.18): number {
  return Math.sqrt(x * x + sharpness * sharpness) - sharpness;
}

/** Smooth Hermite interpolation in [0, 1]. */
function smoothStep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Samples a looping keyframe table with smooth Hermite easing (stickman-fluid feel). */
function sampleLoopKeys(
  t01: number,
  keys: ReadonlyArray<{ t: number; v: number }>
): number {
  const u = ((t01 % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (u >= a.t && u <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      const local = smoothStep01((u - a.t) / span);
      return a.v + (b.v - a.v) * local;
    }
  }
  return keys[0]?.v ?? 0;
}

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

  // Micro-acting presets: subtle loops designed for conversational scenes.
  if (movement === 'listen') {
    const beat = Math.sin(phaseTime * 1.7);
    pose.head = beat * 3.2 - 3;
    pose.body = Math.sin(phaseTime * 1.1) * 1.2;
    pose.leftUpperArm = 8; pose.rightUpperArm = -8;
    pose.leftForearm = -12 + beat * 2; pose.rightForearm = 12 - beat * 2;
    rootOffsetY = -Math.sin(phaseTime * 2.0) * 1.5;
  } else if (movement === 'explain') {
    const beat = Math.sin(phaseTime * 2.8);
    pose.body = -2 + beat * 1.8; pose.head = beat * 2.4;
    pose.rightUpperArm = -48 + Math.sin(phaseTime * 3.2) * 10;
    pose.rightForearm = -34 + Math.sin(phaseTime * 3.2 - 0.7) * 12;
    pose.rightHand = 8 + beat * 8;
    pose.leftUpperArm = 12 + beat * 3; pose.leftForearm = -10;
  } else if (movement === 'lean_in') {
    const ease = (1 - Math.cos((phaseTime % 2.8) / 2.8 * Math.PI * 2)) / 2;
    pose.body = -8 - ease * 5; pose.head = -10 - ease * 4;
    pose.leftUpperArm = 10; pose.rightUpperArm = -12;
    rootOffsetY = -ease * 2;
  } else if (movement === 'recoil') {
    const pulse = Math.max(0, Math.sin(phaseTime * 3.1));
    pose.body = pulse * 7; pose.head = pulse * 12;
    pose.leftUpperArm = 20 + pulse * 25; pose.rightUpperArm = -20 - pulse * 25;
    pose.leftForearm = -18 - pulse * 12; pose.rightForearm = 18 + pulse * 12;
    rootOffsetY = pulse * 4; rootOffsetX = -pulse * 3;
  } else if (movement === 'fidget') {
    const a = Math.sin(phaseTime * 5.1); const b = Math.sin(phaseTime * 3.7 + 1.2);
    pose.head = a * 2.5; pose.body = b * 1.6;
    pose.leftUpperArm = 4 + a * 5; pose.rightUpperArm = -4 - b * 5;
    pose.leftForearm = -12 + b * 7; pose.rightForearm = 12 - a * 7;
    pose.leftHand = a * 9; pose.rightHand = b * 9;
  } else if (movement === 'soft_sway') {
    const sway = Math.sin(phaseTime * 1.35);
    pose.body = sway * 2.4; pose.head = -sway * 2.8;
    pose.leftUpperArm = 5 + sway * 3; pose.rightUpperArm = -5 + sway * 3;
    pose.leftForearm = -8 - sway * 2; pose.rightForearm = 8 + sway * 2;
    rootOffsetY = -Math.sin(phaseTime * 2.1) * 1.8;
  }

  if (movement === 'idle') {
    const breath = Math.sin(phaseTime * 1.95);
    const breathLag = Math.sin(phaseTime * 1.95 - 0.55);
    const sway = Math.sin(phaseTime * 0.92);
    const swayLag = Math.sin(phaseTime * 0.92 - 0.65);
    pose.body = sway * 1.9 + breath * 0.7;
    pose.head = -swayLag * 2.1 + breathLag * 1.2;
    pose.leftUpperArm = 4.5 + breath * 2.8 + sway * 1.1;
    pose.leftForearm = -8 - breathLag * 2.2;
    pose.rightUpperArm = -4.5 - breath * 2.8 + sway * 1.1;
    pose.rightForearm = 8 + breathLag * 2.2;
    pose.leftHand = breathLag * 3.2;
    pose.rightHand = -breathLag * 3.2;
    pose.leftThigh = 0;
    pose.rightThigh = 0;
    rootOffsetY = 0;
    squashX = 1 + breath * 0.011;
    squashY = 1 - breath * 0.011;
  } else if (movement === 'walk') {
    // Fluid 4-pose gait cycle (Contact → Down → Passing → High) with phase-delayed arms
    const cycle = (phaseTime * 0.92) % 1;
    const w = cycle * Math.PI * 2;
    const s = Math.sin(w);
    const sLag = Math.sin(w - 0.42);
    const doubleWave = Math.sin(w * 2 - 0.3);

    pose.body = 3.2 + Math.sin(w - 0.2) * 2.8;
    pose.head = -2.8 - sLag * 2.0 + doubleWave * 1.4;

    // Legs: smooth knee fold during swing phase, subtle shock bend on stance
    pose.leftThigh = sampleLoopKeys(cycle, [
      { t: 0, v: 26 },
      { t: 0.25, v: 3 },
      { t: 0.5, v: -25 },
      { t: 0.75, v: -6 },
      { t: 1, v: 26 },
    ]);
    pose.leftShin = sampleLoopKeys(cycle, [
      { t: 0, v: 6 },
      { t: 0.25, v: 12 },
      { t: 0.5, v: 18 },
      { t: 0.75, v: 38 },
      { t: 1, v: 6 },
    ]);
    pose.leftFoot = sampleLoopKeys(cycle, [
      { t: 0, v: -12 },
      { t: 0.25, v: 2 },
      { t: 0.5, v: 10 },
      { t: 0.75, v: -16 },
      { t: 1, v: -12 },
    ]);

    const cycleR = (cycle + 0.5) % 1;
    pose.rightThigh = sampleLoopKeys(cycleR, [
      { t: 0, v: 26 },
      { t: 0.25, v: 3 },
      { t: 0.5, v: -25 },
      { t: 0.75, v: -6 },
      { t: 1, v: 26 },
    ]);
    pose.rightShin = sampleLoopKeys(cycleR, [
      { t: 0, v: 6 },
      { t: 0.25, v: 12 },
      { t: 0.5, v: 18 },
      { t: 0.75, v: 38 },
      { t: 1, v: 6 },
    ]);
    pose.rightFoot = sampleLoopKeys(cycleR, [
      { t: 0, v: -12 },
      { t: 0.25, v: 2 },
      { t: 0.5, v: 10 },
      { t: 0.75, v: -16 },
      { t: 1, v: -12 },
    ]);

    // Relaxed counter-swing arms with wrist follow-through
    pose.leftUpperArm = -s * 24;
    pose.leftForearm = -18 - softPos(sLag, 0.28) * 18;
    pose.leftHand = -Math.sin(w - 0.75) * 9;

    pose.rightUpperArm = s * 24;
    pose.rightForearm = 18 + softPos(-sLag, 0.28) * 18;
    pose.rightHand = Math.sin(w - 0.75) * 9;

    // Classic stickman walk bob: lowest on Down (0.12/0.62), highest on Passing (0.37/0.87)
    rootOffsetY = doubleWave * 7.5 + 3;
    rootTiltDeg = s * 1.4;
    squashY = 1 - doubleWave * 0.015;
    squashX = 1 + doubleWave * 0.015;
  } else if (movement === 'run') {
    const cycle = (phaseTime * 1.48) % 1;
    const w = cycle * Math.PI * 2;
    const s = Math.sin(w);
    const sLag = Math.sin(w - 0.35);
    const stride = Math.sin(w * 2 - 0.4);

    pose.body = 10 + s * 4.2;
    pose.head = -8 + stride * 2.5;

    pose.leftThigh = sampleLoopKeys(cycle, [
      { t: 0, v: 46 },
      { t: 0.25, v: 6 },
      { t: 0.5, v: -42 },
      { t: 0.75, v: -12 },
      { t: 1, v: 46 },
    ]);
    pose.leftShin = sampleLoopKeys(cycle, [
      { t: 0, v: 12 },
      { t: 0.25, v: 26 },
      { t: 0.5, v: 32 },
      { t: 0.75, v: 74 },
      { t: 1, v: 12 },
    ]);
    pose.leftFoot = -s * 16;

    const cycleR = (cycle + 0.5) % 1;
    pose.rightThigh = sampleLoopKeys(cycleR, [
      { t: 0, v: 46 },
      { t: 0.25, v: 6 },
      { t: 0.5, v: -42 },
      { t: 0.75, v: -12 },
      { t: 1, v: 46 },
    ]);
    pose.rightShin = sampleLoopKeys(cycleR, [
      { t: 0, v: 12 },
      { t: 0.25, v: 26 },
      { t: 0.5, v: 32 },
      { t: 0.75, v: 74 },
      { t: 1, v: 12 },
    ]);
    pose.rightFoot = s * 16;

    pose.leftUpperArm = -s * 44;
    pose.leftForearm = -54 - softPos(sLag, 0.24) * 20;
    pose.leftHand = -10;

    pose.rightUpperArm = s * 44;
    pose.rightForearm = 54 + softPos(-sLag, 0.24) * 20;
    pose.rightHand = 10;

    rootOffsetY = -softPos(stride, 0.24) * 20 + 2;
    rootTiltDeg = 4.5;
    squashX = 1 - stride * 0.025;
    squashY = 1 + stride * 0.025;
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
    const w = phaseTime * 5.8;
    const settle = smoothStep01(Math.min(1, phaseTime / 0.28));
    const sway = Math.sin(phaseTime * 2.0);
    pose.body = sway * 3.2;
    pose.head = 7 * settle + sway * 3.6;
    pose.leftUpperArm = 7 + sway * 3.5;
    pose.leftForearm = -14;
    pose.rightUpperArm = (-132 + Math.sin(w) * 7) * settle;
    pose.rightForearm = (-34 + Math.sin(w - 0.55) * 26) * settle;
    pose.rightHand = Math.sin(w - 0.95) * 26 * settle;
    rootOffsetY = -softAbs(sway, 0.24) * 3.2;
  } else if (movement === 'dance') {
    const beat = phaseTime * 6.4;
    const bounce = softAbs(Math.sin(beat), 0.2);
    const groove = Math.sin(beat * 0.5);
    const step = Math.sin(beat);

    rootOffsetX = groove * 16;
    rootOffsetY = -bounce * 15;
    rootTiltDeg = groove * 5.0;
    pose.body = groove * 11;
    pose.head = -groove * 12 + Math.sin(beat * 2 - 0.4) * 4.5;

    pose.leftUpperArm = 52 + Math.sin(beat) * 52;
    pose.leftForearm = -42 + Math.cos(beat - 0.35) * 36;
    pose.leftHand = Math.sin(beat * 2 - 0.6) * 22;

    pose.rightUpperArm = -52 + Math.sin(beat) * 52;
    pose.rightForearm = 42 - Math.cos(beat - 0.35) * 36;
    pose.rightHand = -Math.sin(beat * 2 - 0.6) * 22;

    pose.leftThigh = -10 + step * 16;
    pose.leftShin = bounce * 22;
    pose.leftFoot = -step * 9;

    pose.rightThigh = 10 + step * 16;
    pose.rightShin = bounce * 22;
    pose.rightFoot = step * 9;

    squashX = 1 + (1 - bounce) * 0.038;
    squashY = 1 - (1 - bounce) * 0.038;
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
    pose.leftUpperArm = 125; pose.rightUpperArm = -125;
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
    pose.leftUpperArm = 145 - Math.sin(phaseTime * 7) * 8;
    pose.rightUpperArm = -145 + Math.sin(phaseTime * 7) * 8;
    pose.leftForearm = 22; pose.rightForearm = -22;
    rootOffsetY = -bounce * 18; pose.body = -bounce * 5;
  } else if (movement === 'sneak') {
    const step = Math.sin(phaseTime * 3.8);
    pose.body = 22; pose.head = -18 + step * 3;
    pose.leftThigh = step * 18; pose.rightThigh = -step * 18;
    pose.leftUpperArm = -25; pose.rightUpperArm = 25;
    pose.leftForearm = -55; pose.rightForearm = 55;
    rootOffsetY = -Math.abs(step) * 3;
  } else if (movement === 'punch') {
    // Wind-up anticipation → snappy extension → follow-through settle
    const c = (phaseTime * 1.15) % 1;
    const ext = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.28, v: -0.35 },
      { t: 0.44, v: 1.0 },
      { t: 0.58, v: 0.85 },
      { t: 0.88, v: 0 },
      { t: 1, v: 0 },
    ]);
    pose.body = -ext * 14;
    pose.head = ext * 6;
    pose.rightUpperArm = -62 - ext * 92;
    pose.rightForearm = -45 + ext * 38;
    pose.leftUpperArm = -42 + ext * 18;
    pose.leftForearm = -66;
    pose.leftThigh = -14; pose.rightThigh = 16;
    pose.leftShin = 14; pose.rightShin = 8;
    rootOffsetX = ext * 12;
  } else if (movement === 'kick') {
    // Chamber knee → snap kick → controlled land
    const c = (phaseTime * 1.05) % 1;
    const ext = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.26, v: -0.3 },
      { t: 0.46, v: 1.0 },
      { t: 0.62, v: 0.78 },
      { t: 0.9, v: 0 },
      { t: 1, v: 0 },
    ]);
    pose.body = -ext * 13;
    pose.head = ext * 7;
    pose.rightThigh = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.24, v: -38 },
      { t: 0.46, v: -82 },
      { t: 0.64, v: -62 },
      { t: 0.9, v: 0 },
      { t: 1, v: 0 },
    ]);
    pose.rightShin = sampleLoopKeys(c, [
      { t: 0, v: 4 },
      { t: 0.24, v: 64 },
      { t: 0.46, v: 6 },
      { t: 0.64, v: 26 },
      { t: 0.9, v: 4 },
      { t: 1, v: 4 },
    ]);
    pose.leftUpperArm = 26 + ext * 14; pose.rightUpperArm = -26 - ext * 18;
    pose.leftForearm = -44; pose.rightForearm = 44;
    rootOffsetX = -ext * 5;
  } else if (movement === 'crouch') {
    const bob = Math.sin(phaseTime * 2.4) * 2.5;
    pose.body = 18;
    pose.head = -14 + bob * 0.6;
    pose.leftThigh = -64; pose.rightThigh = -64;
    pose.leftShin = 108; pose.rightShin = 108;
    pose.leftFoot = -36; pose.rightFoot = -36;
    pose.leftUpperArm = -22; pose.rightUpperArm = 22;
    pose.leftForearm = -42; pose.rightForearm = 42;
    rootOffsetY = 48 + bob;
    squashX = 1.07; squashY = 0.94;
  } else if (movement === 'cross_leg') {
    const breath = Math.sin(phaseTime * 2) * 2;
    pose.body = breath * 0.6;
    pose.head = -breath * 0.8;
    pose.leftThigh = -88; pose.rightThigh = 88;
    pose.leftShin = 122; pose.rightShin = -122;
    pose.leftUpperArm = 28; pose.rightUpperArm = -28;
    pose.leftForearm = -48; pose.rightForearm = 48;
    rootOffsetY = 58 + breath * 0.6;
  } else if (movement === 'crawl') {
    const w = phaseTime * 4.2;
    const s = Math.sin(w);
    pose.body = 68;
    pose.head = -48 + Math.sin(w * 2) * 5;
    pose.leftUpperArm = -70 + s * 28; pose.leftForearm = -30;
    pose.rightUpperArm = -70 - s * 28; pose.rightForearm = -30;
    pose.leftThigh = -68 - s * 24; pose.leftShin = 98;
    pose.rightThigh = -68 + s * 24; pose.rightShin = 98;
    rootOffsetY = 64 + Math.abs(s) * 4;
    rootTiltDeg = 12;
  } else if (movement === 'lie_down') {
    const breath = Math.sin(phaseTime * 1.8) * 2;
    rootTiltDeg = -84;
    rootOffsetY = 104 + breath;
    pose.head = 8 + breath;
    pose.leftUpperArm = 18; pose.rightUpperArm = -18;
    pose.leftForearm = -16; pose.rightForearm = 16;
    pose.leftThigh = -8; pose.rightThigh = 8;
    pose.leftShin = 18; pose.rightShin = -6;
  } else if (movement === 'dead') {
    // Terbaring kaku komedi (mati / pingsan total)
    rootTiltDeg = 90;
    rootOffsetY = 112;
    pose.body = 0;
    pose.head = 14;
    pose.leftUpperArm = 35; pose.rightUpperArm = -35;
    pose.leftForearm = 12; pose.rightForearm = -12;
    pose.leftThigh = -6; pose.rightThigh = 12;
    pose.leftShin = 0; pose.rightShin = 0;
  } else if (movement === 'slip') {
    const t = (phaseTime * 0.9) % 1;
    const arc = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5);
    rootTiltDeg = -arc * 86;
    rootOffsetY = -Math.sin(Math.min(1, t * 2) * Math.PI) * 58 + arc * 102;
    pose.leftUpperArm = 135 * arc; pose.rightUpperArm = -135 * arc;
    pose.leftThigh = -68 * arc; pose.rightThigh = -42 * arc;
    pose.leftShin = 20; pose.rightShin = 35;
  } else if (movement === 'fly') {
    const flap = Math.sin(phaseTime * 3.8);
    rootTiltDeg = 18;
    rootOffsetY = -92 + Math.sin(phaseTime * 2.8) * 22;
    pose.body = 8;
    pose.head = -18;
    pose.leftUpperArm = -148 + flap * 10; pose.leftForearm = -8;
    pose.rightUpperArm = 14; pose.rightForearm = 24;
    pose.leftThigh = 18; pose.rightThigh = 28;
    pose.leftShin = 16; pose.rightShin = 24;
    squashX = 0.96; squashY = 1.04;
  } else if (movement === 'float') {
    const bob = Math.sin(phaseTime * 2.2);
    rootOffsetY = -66 + bob * 18;
    rootTiltDeg = Math.sin(phaseTime * 1.4) * 5;
    pose.body = Math.sin(phaseTime * 1.5) * 4;
    pose.head = -6 + bob * 4;
    pose.leftUpperArm = 36 + bob * 10; pose.rightUpperArm = -36 - bob * 10;
    pose.leftForearm = -18; pose.rightForearm = 18;
    pose.leftThigh = -12 + bob * 6; pose.rightThigh = 12 - bob * 6;
    pose.leftShin = 22; pose.rightShin = 22;
  } else if (movement === 'swim') {
    const s = phaseTime * 4.6;
    rootTiltDeg = 68;
    rootOffsetY = -12 + Math.sin(s * 0.5) * 14;
    pose.head = -44;
    pose.leftUpperArm = -110 + Math.sin(s) * 58;
    pose.rightUpperArm = -110 - Math.sin(s) * 58;
    pose.leftForearm = -24 + Math.cos(s) * 28;
    pose.rightForearm = 24 - Math.cos(s) * 28;
    pose.leftThigh = Math.sin(s * 2) * 18;
    pose.rightThigh = -Math.sin(s * 2) * 18;
    pose.leftShin = 16; pose.rightShin = 16;
  } else if (movement === 'flip') {
    const cycle = (phaseTime * 0.95) % 1;
    const air = Math.sin(cycle * Math.PI);
    rootOffsetY = -air * 135;
    rootTiltDeg = cycle * 360;
    pose.leftUpperArm = 110; pose.rightUpperArm = -110;
    pose.leftThigh = -58 * air; pose.rightThigh = -58 * air;
    pose.leftShin = 88 * air; pose.rightShin = 88 * air;
  } else if (movement === 'roll') {
    const cycle = (phaseTime * 1.1) % 1;
    rootOffsetX = Math.sin(phaseTime * 1.8) * 54;
    rootOffsetY = 58 - Math.abs(Math.sin(cycle * Math.PI * 2)) * 18;
    rootTiltDeg = cycle * 360;
    pose.body = 24; pose.head = 20;
    pose.leftThigh = -75; pose.rightThigh = -75;
    pose.leftShin = 105; pose.rightShin = 105;
    pose.leftUpperArm = -45; pose.rightUpperArm = 45;
  } else if (movement === 'prostrate') {
    const breath = Math.sin(phaseTime * 1.8) * 1.8;
    pose.body = 76;
    pose.head = 32 + breath;
    pose.leftThigh = -78; pose.rightThigh = -78;
    pose.leftShin = 122; pose.rightShin = 122;
    pose.leftUpperArm = -78; pose.rightUpperArm = 78;
    pose.leftForearm = -36; pose.rightForearm = 36;
    rootOffsetY = 66 + breath * 0.4;
  } else if (movement === 'meditate') {
    const lev = Math.sin(phaseTime * 1.8);
    pose.body = 0; pose.head = -2 + lev * 1.5;
    pose.leftThigh = -90; pose.rightThigh = 90;
    pose.leftShin = 124; pose.rightShin = -124;
    pose.leftUpperArm = 36; pose.rightUpperArm = -36;
    pose.leftForearm = -56; pose.rightForearm = 56;
    pose.leftHand = -22; pose.rightHand = 22;
    rootOffsetY = 44 - Math.max(0, lev) * 18;
  } else if (movement === 'salute') {
    const steady = Math.sin(phaseTime * 2) * 1.5;
    pose.body = -2;
    pose.head = -3 + steady;
    pose.rightUpperArm = -108;
    pose.rightForearm = -108;
    pose.rightHand = -16;
    pose.leftUpperArm = 6; pose.leftForearm = -4;
  } else if (movement === 'stance') {
    const pulse = Math.sin(phaseTime * 3.5);
    pose.body = 10 + pulse * 2;
    pose.head = -8;
    pose.leftThigh = -34; pose.leftShin = 42;
    pose.rightThigh = 28; pose.rightShin = 18;
    pose.leftUpperArm = -62; pose.leftForearm = -78 + pulse * 6;
    pose.rightUpperArm = -42; pose.rightForearm = -86 - pulse * 6;
    rootOffsetY = 18 + Math.abs(pulse) * 3;
  } else if (movement === 'row') {
    const r = Math.sin(phaseTime * 3.8);
    pose.body = r * 18;
    pose.head = -r * 8;
    pose.leftUpperArm = -65 + r * 35; pose.leftForearm = -30 - r * 20;
    pose.rightUpperArm = -65 + r * 35; pose.rightForearm = -30 - r * 20;
    pose.leftThigh = -72; pose.rightThigh = -72;
    pose.leftShin = 88; pose.rightShin = 88;
    rootOffsetY = 26;
  } else if (movement === 'back_up') {
    const s = Math.sin(phaseTime * 4.5);
    pose.body = -8;
    pose.head = 4;
    pose.leftThigh = -s * 22; pose.rightThigh = s * 22;
    pose.leftShin = Math.max(0, s) * 24; pose.rightShin = Math.max(0, -s) * 24;
    pose.leftUpperArm = -42 + s * 8; pose.rightUpperArm = 42 - s * 8;
    pose.leftForearm = -42; pose.rightForearm = 42;
    rootOffsetX = -Math.abs(s) * 6;
    rootOffsetY = -Math.abs(s) * 4;
  } else if (movement === 'flee') {
    const w = phaseTime * 13.5;
    const s = Math.sin(w);
    pose.body = 16;
    pose.head = -12 + Math.sin(w * 2) * 5;
    pose.leftThigh = s * 56; pose.rightThigh = -s * 56;
    pose.leftShin = Math.max(0, -Math.cos(w)) * 68; pose.rightShin = Math.max(0, Math.cos(w)) * 68;
    pose.leftUpperArm = 132 - Math.sin(w * 1.4) * 22;
    pose.rightUpperArm = -132 + Math.sin(w * 1.4) * 22;
    pose.leftForearm = 24; pose.rightForearm = -24;
    rootOffsetY = -Math.abs(s) * 26 - 8;
    rootTiltDeg = 8;
  } else if (movement === 'push') {
    const p = Math.sin(phaseTime * 3.8);
    pose.body = 24 + p * 6;
    pose.head = -14;
    pose.leftUpperArm = -88 - p * 14; pose.rightUpperArm = -88 - p * 14;
    pose.leftForearm = -18 + p * 12; pose.rightForearm = -18 + p * 12;
    pose.leftThigh = -26; pose.rightThigh = 28;
    pose.leftShin = 24; pose.rightShin = 8;
    rootOffsetX = p * 10;
  } else if (movement === 'pull') {
    const p = Math.sin(phaseTime * 3.8);
    pose.body = -20 + p * 8;
    pose.head = 10;
    pose.leftUpperArm = -78 + p * 24; pose.rightUpperArm = -78 + p * 24;
    pose.leftForearm = -42 - p * 22; pose.rightForearm = -42 - p * 22;
    pose.leftThigh = -24; pose.rightThigh = 30;
    pose.leftShin = 26; pose.rightShin = 16;
    rootOffsetX = -p * 10;
  } else if (movement === 'scratch_head') {
    const s = Math.sin(phaseTime * 9.5);
    pose.head = -10 + s * 3;
    pose.body = 4;
    pose.rightUpperArm = -118;
    pose.rightForearm = -92 + s * 14;
    pose.rightHand = s * 18;
    pose.leftUpperArm = 16; pose.leftForearm = -18;
  } else if (movement === 'cover_face') {
    const sob = Math.sin(phaseTime * 6.5);
    pose.body = 10 + sob * 2;
    pose.head = 14 + sob * 3;
    pose.leftUpperArm = -108; pose.leftForearm = -82 + sob * 4;
    pose.rightUpperArm = 108; pose.rightForearm = 82 - sob * 4;
  } else if (movement === 'hold_belly') {
    const throb = Math.sin(phaseTime * 4.2);
    pose.body = 16 + throb * 4;
    pose.head = 12 + throb * 3;
    pose.leftUpperArm = -42; pose.leftForearm = -74;
    pose.rightUpperArm = 42; pose.rightForearm = 74;
    rootOffsetY = 8 + Math.abs(throb) * 3;
  } else if (movement === 'flex') {
    const pump = Math.sin(phaseTime * 4.2);
    pose.body = -6 - pump * 2;
    pose.head = -4;
    pose.leftUpperArm = 96 - pump * 6; pose.leftForearm = 92 - pump * 8;
    pose.rightUpperArm = -96 + pump * 6; pose.rightForearm = -92 + pump * 8;
    pose.leftThigh = -10; pose.rightThigh = 10;
    squashX = 1.04 + pump * 0.025; squashY = 0.98;
  } else if (movement === 'raise_hand') {
    const sway = Math.sin(phaseTime * 3.2);
    pose.body = -3;
    pose.head = -4 + sway * 2;
    pose.rightUpperArm = -152 + sway * 5;
    pose.rightForearm = -10 + sway * 4;
    pose.rightHand = sway * 8;
    pose.leftUpperArm = 8; pose.leftForearm = -12;
  } else if (movement === 'hands_hips') {
    const sway = Math.sin(phaseTime * 2.2);
    pose.body = sway * 3;
    pose.head = -sway * 3;
    pose.leftUpperArm = 46; pose.leftForearm = -98;
    pose.rightUpperArm = -46; pose.rightForearm = 98;
    pose.leftThigh = -8; pose.rightThigh = 8;
  } else if (movement === 'hip_sway') {
    const w = phaseTime * 5.6;
    const s = Math.sin(w);
    rootOffsetX = s * 16;
    rootTiltDeg = s * 6;
    pose.body = -s * 10;
    pose.head = s * 12;
    pose.leftUpperArm = 42; pose.leftForearm = -82;
    pose.rightUpperArm = -42; pose.rightForearm = 82;
    pose.leftThigh = -s * 12; pose.rightThigh = -s * 12;
    rootOffsetY = -Math.abs(Math.cos(w)) * 6;
  } else if (movement === 'sad_sit') {
    const sigh = Math.sin(phaseTime * 1.8);
    pose.body = 28 + sigh * 3;
    pose.head = 32 + sigh * 4;
    pose.leftThigh = -82; pose.rightThigh = -82;
    pose.leftShin = 112; pose.rightShin = 112;
    pose.leftUpperArm = -22; pose.leftForearm = -66;
    pose.rightUpperArm = 22; pose.rightForearm = 66;
    rootOffsetY = 48 + sigh * 2;
  } else if (movement === 'panic_run') {
    const w = phaseTime * 14.5;
    const s = Math.sin(w);
    pose.body = -8 + s * 6;
    pose.head = s * 12;
    pose.leftThigh = s * 54; pose.rightThigh = -s * 54;
    pose.leftShin = Math.max(0, -Math.cos(w)) * 64; pose.rightShin = Math.max(0, Math.cos(w)) * 64;
    pose.leftUpperArm = 144 - Math.cos(w * 1.3) * 26;
    pose.rightUpperArm = -144 + Math.cos(w * 1.3) * 26;
    pose.leftForearm = 18; pose.rightForearm = -18;
    rootOffsetX = Math.sin(phaseTime * 3.5) * 14;
    rootOffsetY = -Math.abs(s) * 24 - 6;
  } else if (movement === 'scream_up') {
    const shake = Math.sin(phaseTime * 16);
    pose.body = -16 + shake * 2;
    pose.head = -34 + shake * 4;
    pose.leftUpperArm = 142 - shake * 6;
    pose.rightUpperArm = -142 + shake * 6;
    pose.leftForearm = 18; pose.rightForearm = -18;
    rootOffsetY = -6 + Math.abs(shake) * 2;
  } else if (movement === 'yawn') {
    const y = (1 - Math.cos(phaseTime * 1.9)) / 2;
    pose.body = -10 * y;
    pose.head = -18 * y;
    pose.leftUpperArm = 132 * y; pose.leftForearm = 22 * y;
    pose.rightUpperArm = -132 * y; pose.rightForearm = -22 * y;
    squashY = 1 + y * 0.045; squashX = 1 - y * 0.03;
  } else if (movement === 'peek') {
    const s = Math.sin(phaseTime * 2.3);
    rootOffsetX = s * 22;
    rootTiltDeg = s * 10;
    pose.body = 14;
    pose.head = -12 + s * 8;
    pose.leftUpperArm = -24; pose.leftForearm = -64;
    pose.rightUpperArm = 24; pose.rightForearm = 64;
    pose.leftThigh = -26; pose.rightThigh = -26;
    pose.leftShin = 42; pose.rightShin = 42;
    rootOffsetY = 16;
  } else if (movement === 'dangdut') {
    // Goyang dangdut koplo santai: pinggul mengalir, bahu & jempol bergantian
    const beat = phaseTime * 5.4;
    const hip = Math.sin(beat);
    const hipLag = Math.sin(beat - 0.55);
    const bounce = softAbs(Math.cos(beat), 0.22);
    rootOffsetX = hip * 18;
    rootOffsetY = -bounce * 10 + 4;
    rootTiltDeg = -hip * 4.5;
    pose.body = hip * 11;
    pose.head = -hipLag * 9 + Math.sin(beat * 2) * 3.5;
    pose.leftUpperArm = 36 + Math.sin(beat) * 38;
    pose.leftForearm = -72 + Math.sin(beat - 0.4) * 28;
    pose.leftHand = Math.sin(beat * 2 - 0.5) * 24;
    pose.rightUpperArm = -36 + Math.sin(beat) * 38;
    pose.rightForearm = 72 - Math.sin(beat - 0.4) * 28;
    pose.rightHand = -Math.sin(beat * 2 - 0.5) * 24;
    pose.leftThigh = -12 - hip * 10;
    pose.leftShin = 16 + bounce * 18;
    pose.rightThigh = 12 - hip * 10;
    pose.rightShin = 16 + bounce * 18;
    squashX = 1 + (1 - bounce) * 0.032;
    squashY = 1 - (1 - bounce) * 0.032;
  } else if (movement === 'eat') {
    // Angkat sendok/makanan ke mulut → jeda mengunyah → ulangi santai
    const c = (phaseTime * 0.65) % 1;
    const lift = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.28, v: 1 },
      { t: 0.45, v: 0.92 },
      { t: 0.68, v: 0 },
      { t: 1, v: 0 },
    ]);
    const chew = c > 0.42 ? Math.sin(phaseTime * 14) * 3.5 : 0;
    pose.body = 3 + lift * 3;
    pose.head = 8 - lift * 6 + chew;
    pose.rightUpperArm = -28 - lift * 62;
    pose.rightForearm = -48 - lift * 46;
    pose.rightHand = -14 + lift * 18;
    pose.leftUpperArm = -26;
    pose.leftForearm = -56;
    rootOffsetY = chew * 0.3;
  } else if (movement === 'phone') {
    // Main HP: menunduk santai, jempol scroll, sesekali mengangguk kecil
    const scroll = Math.sin(phaseTime * 4.8);
    const nod = Math.sin(phaseTime * 1.4);
    pose.body = 8 + nod * 1.5;
    pose.head = 20 + nod * 2.5;
    pose.leftUpperArm = -38;
    pose.leftForearm = -74;
    pose.leftHand = -12;
    pose.rightUpperArm = -42;
    pose.rightForearm = -78 + scroll * 3;
    pose.rightHand = scroll * 10;
    rootOffsetY = 2 + nod * 1.2;
  } else if (movement === 'chase') {
    // Kejar-kejaran seru: badan condong depan, satu/dua tangan menjulur meraih
    const cycle = (phaseTime * 1.65) % 1;
    const w = cycle * Math.PI * 2;
    const s = Math.sin(w);
    const stride = Math.sin(w * 2 - 0.3);
    pose.body = 20 + s * 4;
    pose.head = -16 + stride * 3;
    pose.leftThigh = s * 50;
    pose.leftShin = 16 + softPos(-Math.cos(w), 0.2) * 58;
    pose.rightThigh = -s * 50;
    pose.rightShin = 16 + softPos(Math.cos(w), 0.2) * 58;
    pose.leftUpperArm = -88 + s * 22;
    pose.leftForearm = -22;
    pose.rightUpperArm = -102 - s * 26;
    pose.rightForearm = -12;
    rootOffsetY = -softPos(stride, 0.22) * 20;
    rootTiltDeg = 7;
  } else if (movement === 'ride_moto') {
    // Naik motor: duduk sigap, dua tangan pegang setang, getaran mesin halus
    const vib = Math.sin(phaseTime * 28) * 1.2;
    const lean = Math.sin(phaseTime * 1.5) * 1.5;
    pose.body = 14 + lean;
    pose.head = -10 + vib * 0.4;
    pose.leftUpperArm = -62;
    pose.leftForearm = -38;
    pose.rightUpperArm = -62;
    pose.rightForearm = -38;
    pose.leftThigh = -64;
    pose.rightThigh = -64;
    pose.leftShin = 78;
    pose.rightShin = 78;
    rootOffsetY = 20 + vib;
  } else if (movement === 'carry') {
    // Membawa/memegang properti besar di depan dada sambil jalan santai
    const s = Math.sin(phaseTime * 4.4);
    pose.body = -5 + s * 1.5;
    pose.head = 4 - s * 1.2;
    pose.leftUpperArm = -52;
    pose.leftForearm = -56;
    pose.rightUpperArm = -52;
    pose.rightForearm = -56;
    pose.leftThigh = s * 18;
    pose.leftShin = 8 + softPos(-Math.cos(phaseTime * 4.4), 0.24) * 20;
    pose.rightThigh = -s * 18;
    pose.rightShin = 8 + softPos(Math.cos(phaseTime * 4.4), 0.24) * 20;
    rootOffsetY = -softAbs(s, 0.22) * 5;
  } else if (movement === 'fight') {
    // Kombo berkelahi kanan-kiri berirama halus (jab → cross → guard)
    const c = (phaseTime * 1.1) % 1;
    const rPunch = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.16, v: -0.25 },
      { t: 0.28, v: 1 },
      { t: 0.44, v: 0 },
      { t: 1, v: 0 },
    ]);
    const lPunch = sampleLoopKeys(c, [
      { t: 0, v: 0 },
      { t: 0.48, v: 0 },
      { t: 0.62, v: -0.25 },
      { t: 0.74, v: 1 },
      { t: 0.92, v: 0 },
      { t: 1, v: 0 },
    ]);
    const bounce = Math.sin(phaseTime * 7) * 2.5;
    pose.body = 8 + (lPunch - rPunch) * 14;
    pose.head = -6 + (rPunch - lPunch) * 5;
    pose.rightUpperArm = -58 - rPunch * 86;
    pose.rightForearm = -78 + rPunch * 64;
    pose.leftUpperArm = -52 - lPunch * 84;
    pose.leftForearm = -82 + lPunch * 68;
    pose.leftThigh = -26; pose.leftShin = 34;
    pose.rightThigh = 24; pose.rightShin = 14;
    rootOffsetX = (rPunch + lPunch) * 11;
    rootOffsetY = 12 + bounce;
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

export interface BlinkState {
  nextBlinkAt: number;
  blinkStartAt: number;
  blinkDuration: number;
}

export function createBlinkState(initialTime = 0): BlinkState {
  return {
    nextBlinkAt: initialTime + 2 + Math.random() * 3,
    blinkStartAt: -1,
    blinkDuration: 0.14,
  };
}

/**
 * Per-actor randomized blink timer (2–5 seconds interval).
 */
export function updateBlinkState(state: BlinkState, elapsedTime: number): number {
  if (state.blinkStartAt < 0 && elapsedTime >= state.nextBlinkAt) {
    state.blinkStartAt = elapsedTime;
    state.blinkDuration = 0.12 + Math.random() * 0.06;
  }
  if (state.blinkStartAt >= 0) {
    const progress =
      (elapsedTime - state.blinkStartAt) / Math.max(0.05, state.blinkDuration);
    if (progress >= 1) {
      state.blinkStartAt = -1;
      state.nextBlinkAt = elapsedTime + 2 + Math.random() * 3;
      return 1;
    }
    return Math.max(0.06, Math.abs(progress * 2 - 1));
  }
  return 1;
}

export interface TalkMicroMotion {
  bounceY: number;
  headTiltDeg: number;
  mouthLevel: number;
  armPose: Partial<
    Pick<
      PoseMap,
      | 'body'
      | 'leftUpperArm'
      | 'leftForearm'
      | 'leftHand'
      | 'rightUpperArm'
      | 'rightForearm'
      | 'rightHand'
    >
  >;
}

/**
 * Soft vertical talk-bounce, alternating 3–5° head tilt, and natural asymmetric
 * conversational hand gestures synced to voice energy & facial expression.
 */
export function evaluateTalkMicroMotion(
  elapsedTime: number,
  voiceLevel?: number | null,
  expression: ExpressionId = 'talking',
  actorSeed = 0,
  view: 'front' | 'side' = 'front'
): TalkMicroMotion {
  const t = elapsedTime + actorSeed * 1.73;
  const level =
    voiceLevel ??
    getVoiceLevel() ??
    Math.abs(Math.sin(t * 11.5)) * 0.58 + Math.abs(Math.sin(t * 17.3)) * 0.42;
  const clampedLevel = Math.max(0, Math.min(1, level));
  const bounceWave = Math.abs(Math.sin(t * 7.8));
  const bounceY = -(bounceWave * (2.4 + clampedLevel * 4.0));
  const tiltAmp = 3.2 + clampedLevel * 1.8; // 3.2° – 5.0°
  const headTiltDeg = Math.sin(t * 2.7) * tiltAmp;

  // In front view, right arm uses negative (outward right) and left arm uses positive (outward left).
  // In side view (facing right), both arms use negative so both gesture forward toward the listener.
  const leftDir = view === 'side' ? -1 : 1;

  // Phrase envelope (alternating hand emphasis + brief rest pauses so gestures don't look robotic)
  const tempoScale =
    expression === 'angry' || expression === 'afraid' || expression === 'surprised'
      ? 1.25
      : expression === 'sad' || expression === 'crying' || expression === 'shy' || expression === 'sleepy'
      ? 0.68
      : 1.0;
  const pt = t * tempoScale;
  const phraseCycle = (pt * 0.42) % 1;
  const phraseEnvelope = sampleLoopKeys(phraseCycle, [
    { t: 0, v: 0.25 },
    { t: 0.22, v: 1.0 },
    { t: 0.56, v: 0.85 },
    { t: 0.78, v: 0.3 },
    { t: 1, v: 0.25 },
  ]);

  // Asymmetric hand dominance: shifts smoothly between right, both, and left hands
  const dominance = Math.sin(t * 0.82);
  const rightWeight = smoothStep01((dominance + 0.55) / 1.1) * 0.78 + 0.22;
  const leftWeight = smoothStep01((-dominance + 0.55) / 1.1) * 0.76 + 0.2;

  const beatR = Math.sin(pt * 5.2);
  const beatL = Math.sin(pt * 4.6 - 0.65);
  const emphasis = (0.48 + clampedLevel * 0.52) * phraseEnvelope;

  let armPose: TalkMicroMotion['armPose'];

  if (expression === 'angry' || expression === 'disgusted' || expression === 'proud') {
    // Emphatic assertive gestures (pointing / chopping emphasis on beat)
    const intensity = expression === 'angry' ? 1.12 : 0.9;
    armPose = {
      body: -2.0 * emphasis + beatR * 1.4,
      rightUpperArm: (-30 - emphasis * 26 * intensity - beatR * 10) * rightWeight,
      rightForearm: (-36 - emphasis * 24 - beatR * 12) * rightWeight,
      rightHand: (-10 + beatR * 12) * rightWeight,
      leftUpperArm: leftDir * (18 + emphasis * 18 * intensity + beatL * 8) * leftWeight,
      leftForearm: leftDir * (26 + emphasis * 18 + beatL * 10) * leftWeight,
      leftHand: leftDir * (8 - beatL * 10) * leftWeight,
    };
  } else if (expression === 'afraid' || expression === 'surprised' || expression === 'pain') {
    // Raised defensive hands near chest with slight startled tremor
    const jitter = expression === 'afraid' || expression === 'pain' ? Math.sin(t * 21) * 3.0 : 0;
    armPose = {
      body: 3.0 + Math.sin(pt * 4) * 1.6,
      rightUpperArm: -40 - emphasis * 18 + jitter,
      rightForearm: -56 - emphasis * 16 - beatR * 6,
      rightHand: 12 + beatR * 8,
      leftUpperArm: leftDir * (38 + emphasis * 16 - jitter),
      leftForearm: leftDir * (54 + emphasis * 15 - beatL * 6),
      leftHand: leftDir * (-12 + beatL * 8),
    };
  } else if (expression === 'confused' || expression === 'thinking') {
    // Questioning open palm on one hand, balanced gesture on the other
    armPose = {
      body: dominance * 1.8,
      rightUpperArm: (-24 - emphasis * 18 - beatR * 8) * rightWeight,
      rightForearm: (-38 - emphasis * 20 - beatR * 9) * rightWeight,
      rightHand: (16 + beatR * 10) * rightWeight,
      leftUpperArm: leftDir * (18 + emphasis * 14 + beatL * 6) * leftWeight,
      leftForearm: leftDir * (34 + emphasis * 18 + beatL * 7) * leftWeight,
      leftHand: leftDir * (-12 + beatL * 8) * leftWeight,
    };
  } else if (expression === 'sad' || expression === 'crying' || expression === 'shy' || expression === 'sleepy') {
    // Gentle low closed gestures in front of torso
    armPose = {
      body: 2.2 + Math.sin(pt * 2.2) * 1.1,
      rightUpperArm: (-14 - emphasis * 10 * rightWeight - beatR * 4),
      rightForearm: (view === 'side' ? -1 : 1) * (24 + emphasis * 14 * rightWeight + beatR * 4),
      rightHand: -6 + beatR * 5,
      leftUpperArm: leftDir * (14 + emphasis * 10 * leftWeight + beatL * 4),
      leftForearm: -24 - emphasis * 14 * leftWeight - beatL * 4,
      leftHand: 6 - beatL * 5,
    };
  } else {
    // Friendly, expressive everyday Indonesian storytelling gestures (happy, smile, talking, neutral, laughing, love)
    const cheerLift = expression === 'happy' || expression === 'laughing' ? 1.14 : 1.0;
    armPose = {
      body: -1.0 + beatR * 1.2,
      rightUpperArm: (-20 - emphasis * 22 * cheerLift - beatR * 8) * rightWeight,
      rightForearm: (-28 - emphasis * 24 - beatR * 10) * rightWeight,
      rightHand: (8 + beatR * 10) * rightWeight,
      leftUpperArm: leftDir * (16 + emphasis * 18 * cheerLift + beatL * 7) * leftWeight,
      leftForearm: leftDir * (24 + emphasis * 22 + beatL * 9) * leftWeight,
      leftHand: leftDir * (-8 + beatL * 10) * leftWeight,
    };
  }

  return { bounceY, headTiltDeg, mouthLevel: clampedLevel, armPose };
}

/**
 * Computes animated facial expression parameters for any expression mode.
 */
export function evaluateFaceExpression(
  expression: ExpressionId,
  elapsedTime: number,
  isTalking = false,
  blinkOpenOverride?: number
): FaceExpressionState {
  if (isTalking && expression !== 'talking') {
    const mood = evaluateFaceExpression(
      expression,
      elapsedTime,
      false,
      blinkOpenOverride
    );
    const speech = evaluateFaceExpression(
      'talking',
      elapsedTime,
      false,
      blinkOpenOverride
    );
    return { ...mood, mouthOpen: getVoiceLevel() ?? speech.mouthOpen };
  }
  // Natural randomized blink every 2–5 seconds (when per-actor override supplied), else fallback modulo
  let autoBlink = 1;
  if (blinkOpenOverride !== undefined) {
    autoBlink = blinkOpenOverride;
  } else {
    const blinkPhase = elapsedTime % 3.6;
    autoBlink =
      blinkPhase > 3.44 && blinkPhase < 3.58
        ? Math.max(0.08, Math.abs((blinkPhase - 3.51) / 0.07))
        : 1;
  }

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
