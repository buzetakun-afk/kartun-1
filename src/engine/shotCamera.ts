import type { ExpressionId, MovementId, StoryShot, WeatherId } from '../types/puppet';

export interface ShotActor {
  characterId: string;
  x: number;
  headY: number;
}

export interface ShotFrame {
  zoom: number;
  x: number;
  y: number;
  overheadMix: number;
}

export interface AutoCameraActorInput {
  id: string;
  x: number;
  y: number;
  headY: number;
  facing: 1 | -1;
  expression: ExpressionId;
  movement: MovementId;
  isSpeaking: boolean;
  isMain: boolean;
  moveSpeedX?: number;
}

export interface AutoCameraInput {
  actors: AutoCameraActorInput[];
  designW: number;
  weather?: WeatherId;
  userZoomOffset?: number;
  userPanX?: number;
  userPanY?: number;
}

export interface AutoCameraDirective {
  focusKey: string;
  targetZoom: number;
  targetX: number;
  targetY: number;
  overheadMix: number;
  handheldIntensity: number;
  leadX: number;
}

const HIGH_EMOTION_EXPRESSIONS = new Set<ExpressionId>([
  'surprised',
  'afraid',
  'angry',
  'pain',
  'crying',
  'love',
  'proud',
  'laughing',
]);

const HIGH_INTENSITY_MOVEMENTS = new Set<MovementId>([
  'scream_up',
  'recoil',
  'cover_face',
  'hold_belly',
  'tremble',
  'flex',
  'cheer',
]);

const TRAVEL_MOVEMENTS = new Set<MovementId>([
  'walk',
  'run',
  'sneak',
  'ride_moto',
  'row',
  'crawl',
  'fly',
  'float',
  'flee',
  'chase',
  'panic_run',
]);

const FAST_TRAVEL_MOVEMENTS = new Set<MovementId>([
  'run',
  'ride_moto',
  'panic_run',
  'chase',
  'flee',
  'fly',
]);

const HIGH_ANGLE_MOVEMENTS = new Set<MovementId>([
  'panic_run',
  'chase',
  'flee',
]);

const TENSE_EXPRESSIONS = new Set<ExpressionId>([
  'afraid',
  'angry',
  'pain',
]);

const TENSE_MOVEMENTS = new Set<MovementId>([
  'tremble',
  'panic_run',
  'chase',
  'fight',
  'flee',
  'scream_up',
]);

export function calcSoftPanX(worldX: number, zoom: number, deadzone = 120): number {
  const absX = Math.abs(worldX);
  if (absX <= deadzone) return -worldX * zoom * 0.55;
  const t = Math.min(1, (absX - deadzone) / 180);
  const trackWeight = 0.55 + 0.45 * t;
  return -worldX * zoom * trackWeight;
}

/**
 * Hitung posisi kamera untuk satu shot eksplisit dari naskah (`wide`, `medium`, `closeup`, `top`).
 * viewW/viewH = ukuran bingkai dalam satuan desain; titik 0 dunia berada di 58% tinggi layar.
 */
export function frameShot(
  shot: StoryShot,
  actors: ShotActor[],
  viewW: number,
  viewH: number
): ShotFrame | null {
  if (actors.length === 0) return null;
  if (shot.type === 'wide') {
    const xs = actors.map((a) => a.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const centerX = (minX + maxX) * 0.5;
    const halfSpan = (maxX - minX) * 0.5;
    const zoom = Math.max(0.6, Math.min(1, viewW / 2 / (halfSpan + 140)));
    return { zoom, x: -centerX * zoom, y: 0, overheadMix: 0 };
  }
  if (shot.type === 'top') {
    const named = actors.filter((a) => shot.characterIds.includes(a.characterId));
    const picked = named.length > 0 ? named : actors;
    const xs = picked.map((a) => a.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const centerX = (minX + maxX) * 0.5;
    const halfSpan = (maxX - minX) * 0.5;
    const zoom = Math.max(0.56, Math.min(0.9, viewW / 2 / (halfSpan + 165)));
    return { zoom, x: -centerX * zoom, y: -viewH * 0.068, overheadMix: 1 };
  }
  const named = actors.filter((a) => shot.characterIds.includes(a.characterId));
  // Tanpa nama: pakai karakter pertama di daftar (yang sedang aktif)
  const picked = named.length > 0 ? named : actors.slice(0, 1);
  const xs = picked.map((a) => a.x);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const headY = picked.reduce((sum, a) => sum + a.headY, 0) / picked.length + 12;
  const close = shot.type === 'closeup';
  const fitZoom = viewW / (Math.max(...xs) - Math.min(...xs) + (close ? 200 : 260));
  const zoom = Math.max(0.8, Math.min(close ? 2.1 : 1.45, fitZoom));
  const headAt = close ? 0.45 : 0.36;
  return { zoom, x: -centerX * zoom, y: (headAt - 0.58) * viewH - headY * zoom, overheadMix: 0 };
}

/**
 * Kamera otomatis sinematik 2.5D:
 * - Emotional medium close-up saat emosi kuat / lampu sorot
 * - Look-ahead lead room saat karakter berjalan/berkendara di latar panjang
 * - High-angle otomatis saat kejar-kejaran, panik, atau keramaian (>= 3 karakter tersebar)
 * - Two-shot tenang saat dialog akrab berdekatan
 * - Handheld drift ringan untuk adegan tegang/horor
 */
export function computeAutoCameraDirective(input: AutoCameraInput): AutoCameraDirective {
  const {
    actors,
    designW,
    weather = 'cerah',
    userZoomOffset = 1,
    userPanX = 0,
    userPanY = 0,
  } = input;

  if (actors.length === 0) {
    return {
      focusKey: 'empty',
      targetZoom: userZoomOffset,
      targetX: userPanX,
      targetY: userPanY,
      overheadMix: 0,
      handheldIntensity: 0,
      leadX: 0,
    };
  }

  const xs = actors.map((a) => a.x);
  const minActorX = Math.min(...xs);
  const maxActorX = Math.max(...xs);
  const groupCenterX = (minActorX + maxActorX) * 0.5;
  const halfSpan = (maxActorX - minActorX) * 0.5;
  const fit = Math.max(0.55, Math.min(1, designW / 2 / (halfSpan + 140)));

  const mainActor = actors.find((a) => a.isMain) ?? actors[0];
  const speakingActor = actors.find((a) => a.isSpeaking);
  const actingActor = actors.find(
    (a) => a.movement !== 'idle' && a.movement !== 'stop' && a.movement !== 'listen'
  );
  const intenseActor = actors.find(
    (a) =>
      HIGH_EMOTION_EXPRESSIONS.has(a.expression) ||
      HIGH_INTENSITY_MOVEMENTS.has(a.movement)
  );

  const hasChaosAction = actors.some((a) => HIGH_ANGLE_MOVEMENTS.has(a.movement));
  const isWideCrowd = actors.length >= 3 && halfSpan >= 205;
  const overheadMix = hasChaosAction ? 0.92 : isWideCrowd ? 0.85 : 0;

  let handheldIntensity = 0;
  if (actors.some((a) => TENSE_MOVEMENTS.has(a.movement))) {
    handheldIntensity = 0.85;
  } else if (weather === 'petir') {
    handheldIntensity = 0.72;
  } else if (
    weather === 'malam' ||
    actors.some((a) => TENSE_EXPRESSIONS.has(a.expression))
  ) {
    handheldIntensity = 0.45;
  }

  const isCloseDialogueGroup = actors.length > 1 && halfSpan <= 185;
  const groupFocusKey = `talk-group:${Math.round(groupCenterX / 70)}`;

  // Lead room calculation for moving actors
  const travelActor =
    speakingActor && (TRAVEL_MOVEMENTS.has(speakingActor.movement) || Math.abs(speakingActor.moveSpeedX ?? 0) > 18)
      ? speakingActor
      : actingActor && (TRAVEL_MOVEMENTS.has(actingActor.movement) || Math.abs(actingActor.moveSpeedX ?? 0) > 18)
      ? actingActor
      : null;

  let leadX = 0;
  if (travelActor) {
    const speedHint = travelActor.moveSpeedX ?? 0;
    const dir = Math.abs(speedHint) > 18 ? (speedHint > 0 ? 1 : -1) : travelActor.facing;
    const isFast = FAST_TRAVEL_MOVEMENTS.has(travelActor.movement) || Math.abs(speedHint) > 140;
    leadX = dir * (isFast ? 96 : 64);
  }

  let focusX = mainActor.x;
  let focusY = mainActor.headY + 55;
  let focusZoom = 1;
  let focusFound = false;
  let focusKey = 'front:overview';
  let isEmotionalCloseUp = false;

  if (overheadMix > 0.5) {
    // Bird's-eye crowd or chase framing keeps full arena + lead direction in view
    focusX = groupCenterX + leadX * 0.65;
    focusY = -30;
    focusZoom = 0.9;
    focusFound = true;
    focusKey = hasChaosAction ? `top:chaos:${Math.round(groupCenterX / 90)}` : 'top:crowd';
  } else if (speakingActor) {
    const speakerEmotional =
      weather === 'sorot' ||
      HIGH_EMOTION_EXPRESSIONS.has(speakingActor.expression) ||
      HIGH_INTENSITY_MOVEMENTS.has(speakingActor.movement);

    if (speakerEmotional) {
      isEmotionalCloseUp = true;
      focusX = isCloseDialogueGroup
        ? speakingActor.x * 0.78 + groupCenterX * 0.22
        : speakingActor.x;
      focusY = speakingActor.headY + 38;
      focusZoom = weather === 'sorot' ? 1.32 : isCloseDialogueGroup ? 1.2 : 1.26;
      focusKey = `emo-close:${speakingActor.id}:${weather === 'sorot' ? 'sorot' : speakingActor.expression}`;
    } else if (travelActor && travelActor.id === speakingActor.id) {
      focusX = speakingActor.x + leadX * 0.75;
      focusY = speakingActor.headY + 58;
      focusZoom = 1.06;
      focusKey = `travel:${speakingActor.id}:${Math.sign(leadX)}`;
    } else {
      focusX = isCloseDialogueGroup
        ? groupCenterX + (speakingActor.x - groupCenterX) * 0.2
        : speakingActor.x;
      focusY = speakingActor.headY + 60;
      focusZoom = isCloseDialogueGroup ? 1.07 : 1.12;
      focusKey = isCloseDialogueGroup ? groupFocusKey : `talk:${speakingActor.id}`;
    }
    focusFound = true;
  } else if (intenseActor) {
    isEmotionalCloseUp = true;
    focusX = isCloseDialogueGroup
      ? intenseActor.x * 0.75 + groupCenterX * 0.25
      : intenseActor.x;
    focusY = intenseActor.headY + 42;
    focusZoom = isCloseDialogueGroup ? 1.18 : 1.24;
    focusFound = true;
    focusKey = `emo-react:${intenseActor.id}:${intenseActor.expression}`;
  } else if (actingActor) {
    focusX = actingActor.x + leadX * 0.75;
    focusY = actingActor.y - 40;
    focusZoom = travelActor ? 1.02 : 1.06;
    focusFound = true;
    focusKey = travelActor
      ? `travel:${actingActor.id}:${Math.sign(leadX)}`
      : `act:${actingActor.id}:${actingActor.movement}`;
  }

  let targetZoom = fit * userZoomOffset;
  let targetX = calcSoftPanX(groupCenterX + leadX * 0.5, targetZoom, 140) + userPanX;
  let targetY = (-16 * overheadMix) + userPanY;

  if (focusFound) {
    targetZoom = focusZoom * fit * userZoomOffset;
    const maxFocusOffset = Math.max(
      45,
      (designW * (isEmotionalCloseUp || leadX !== 0 ? 0.42 : 0.34)) /
        Math.max(0.6, targetZoom) -
        42
    );
    const framedFocusX =
      groupCenterX +
      Math.max(-maxFocusOffset, Math.min(maxFocusOffset, focusX - groupCenterX));
    targetX = calcSoftPanX(framedFocusX, targetZoom, 110) + userPanX;

    if (overheadMix > 0.5) {
      targetY = -42 * overheadMix + userPanY;
    } else if (isEmotionalCloseUp) {
      // Frame comfortably from waist/chest up so facial emotion is front & center
      targetY =
        Math.max(
          -72,
          Math.min(54, -Math.max(0, targetZoom - 1) * 105 - (focusY - 12) * 0.14)
        ) + userPanY;
    } else {
      const feetSafeShiftY = -Math.max(0, targetZoom - 1) * 145;
      targetY = Math.max(-68, Math.min(40, feetSafeShiftY - focusY * 0.08)) + userPanY;
    }
  }

  return {
    focusKey,
    targetZoom,
    targetX,
    targetY,
    overheadMix,
    handheldIntensity,
    leadX,
  };
}
