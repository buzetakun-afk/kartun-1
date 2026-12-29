import {
  calcSoftPanX,
  computeAutoCameraDirective,
  frameShot,
} from './shotCamera';
import {
  Application,
  UPDATE_PRIORITY,
  Container,
  Graphics,
  ImageSource,
  Sprite,
  Text,
  TextStyle,
  Texture,
} from 'pixi.js';
import {
  BoneDefinition,
  BoneId,
  CameraViewId,
  StoryShot,
  CharacterAsset,
  ControlMode,
  EasingType,
  ExpressionId,
  MovementId,
  PoseMap,
  RootTransform,
  SceneBackground,
  StageActor,
  StageOptions,
  StageProp,
  TimelineClip,
} from '../types/puppet';
import {
  BONE_IDS,
  DEFAULT_TRANSFORM,
  applyLivingMicroSway,
  applyOrganicCounterBalance,
  clampBoneAngle,
  createZeroPose,
  dampValue,
  degToRad,
  stepPoseSpring,
  stepSpringScalar,
} from './skeleton';
import {
  computeGroundedRootY,
  getFootGroundingSpec,
  stabilizeStandingFeetPose,
} from './grounding';
import {
  BlinkState,
  combinePoses,
  createBlinkState,
  evaluateMovement,
  evaluateTalkMicroMotion,
  updateBlinkState,
} from './animations';
import {
  buildBuiltinPartGraphics,
  CharacterViewProfile,
  drawBuiltinFaceLayers,
  drawSeamlessBuiltinLimbs,
  getBuiltinMeta,
  getPostureMetrics,
  SeamlessLimbLayers,
} from './characterCatalog';
import { applyEasing, evaluateTimeline, getEasingForAction } from './timeline';
import { solveTwoBoneArmIK } from './wayangIK';
import { evaluateFacingTurn, evaluateProfileSwapScale } from './turnaround';
import {
  BACKGROUND_BASE_COLORS,
  drawBackgroundScene,
  isLightBackground,
} from './backgrounds';
import { BackgroundAmbientController } from './ambientLayer';
import { drawActorCartoonFx } from './cartoonFx';
import { CartoonSfxId, playCartoonSfx } from './cartoonSfx';
import {
  evaluateKuntilanakFloat,
  evaluatePocongHop,
  getGhostLocomotionMode,
  type GhostMotionDelta,
  type TransformEffectSpec,
} from './transformFx';
import {
  type ComicBubbleStyle,
  type ComicBubbleTailSide,
  detectComicBubbleStyle,
  drawComicSpeechBubble,
  WeatherOverlayController,
} from './weatherLayer';
import {
  buildBuiltinPropContainer,
  getBuiltinPropMeta,
} from './propsCatalog';

export interface StageStateInput {
  character: CharacterAsset;
  characters: CharacterAsset[];
  extraActors: StageActor[];
  activeActorId?: string;
  transform: RootTransform;
  facing: 1 | -1;
  cameraView: CameraViewId;
  controlMode: ControlMode;
  background: SceneBackground;
  props: StageProp[];
  activePropId: string | null;
  speechText: string;
  showSpeechBubble: boolean;
  pose: PoseMap;
  expression: ExpressionId;
  isTalking?: boolean;
  movement: MovementId;
  movementSpeed: number;
  selectedBoneId: BoneId | null;
  characterSelected: boolean;
  options: StageOptions;
  isPlaying: boolean;
  isRecording?: boolean;
  playheadTime: number;
  timeline: TimelineClip;
  activeSubtitle?: string;
  stageEmpty?: boolean;
  autoCameraFocus?: boolean;
}

export interface StageCallbacks {
  onTransformChange: (transform: RootTransform, commit: boolean, skipHistory?: boolean) => void;
  onPoseChange: (pose: PoseMap, changedBone: BoneId, commit: boolean, skipHistory?: boolean) => void;
  onSelectBone: (boneId: BoneId | null) => void;
  onSelectCharacter: (selected: boolean) => void;
  onSelectActor: (instanceId: string) => void;
  onSelectProp: (propId: string | null) => void;
  onMoveProp: (propId: string, x: number, y: number, commit: boolean, skipHistory?: boolean) => void;
  onInteractionStart?: () => void;
  onZoomChange: (zoom: number) => void;
  onTimeTick: (nextTime: number, wrapped: boolean) => void;
  onFpsSample?: (fps: number) => void;
}

interface BodyFollowSample {
  t: number;
  bodyRot: number;
  rootX: number;
  rootY: number;
  rootTilt: number;
}

interface ScalarAnimState {
  from: number;
  to: number;
  startTime: number;
  duration: number;
  easing: EasingType;
}

const ARM_FOLLOW_THROUGH_DELAY_SEC = 0.1;

function sampleBodyFollowHistory(
  history: BodyFollowSample[],
  targetTime: number
): BodyFollowSample | null {
  if (history.length === 0) return null;
  if (targetTime <= history[0].t) return history[0];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].t <= targetTime) {
      const a = history[i];
      const b = history[i + 1];
      if (!b) return a;
      const span = Math.max(0.0001, b.t - a.t);
      const u = Math.max(0, Math.min(1, (targetTime - a.t) / span));
      return {
        t: targetTime,
        bodyRot: a.bodyRot + (b.bodyRot - a.bodyRot) * u,
        rootX: a.rootX + (b.rootX - a.rootX) * u,
        rootY: a.rootY + (b.rootY - a.rootY) * u,
        rootTilt: a.rootTilt + (b.rootTilt - a.rootTilt) * u,
      };
    }
  }
  return history[0];
}

function applyArmFollowThrough(
  pose: PoseMap,
  history: BodyFollowSample[],
  elapsedTime: number,
  curBodyRot: number,
  curRootX: number,
  curRootY: number,
  curRootTilt: number,
  skip = false
): void {
  history.push({
    t: elapsedTime,
    bodyRot: curBodyRot,
    rootX: curRootX,
    rootY: curRootY,
    rootTilt: curRootTilt,
  });
  while (history.length > 2 && elapsedTime - history[0].t > 0.45) {
    history.shift();
  }
  if (skip) return;
  const lagged = sampleBodyFollowHistory(
    history,
    elapsedTime - ARM_FOLLOW_THROUGH_DELAY_SEC
  );
  if (!lagged) return;
  const lagBody = Math.max(-16, Math.min(16, lagged.bodyRot - curBodyRot));
  const lagTilt = Math.max(-12, Math.min(12, lagged.rootTilt - curRootTilt));
  const lagX = Math.max(-14, Math.min(14, (lagged.rootX - curRootX) * 0.22));
  const lagY = Math.max(-10, Math.min(10, (lagged.rootY - curRootY) * 0.18));
  const swayOffset = lagBody * 0.45 + lagTilt * 0.4 + lagX * 0.55;
  // Left & right arms trail 0.1s behind torso acceleration
  pose.leftUpperArm += swayOffset + lagY * 0.35;
  pose.rightUpperArm += swayOffset - lagY * 0.35;
  pose.leftForearm += swayOffset * 0.65 + lagY * 0.25;
  pose.rightForearm += swayOffset * 0.65 - lagY * 0.25;
  pose.leftHand += swayOffset * 0.4;
  pose.rightHand += swayOffset * 0.4;
}

const TALK_ARM_FRIENDLY_MOVEMENTS = new Set<MovementId>([
  'idle',
  'soft_sway',
  'fidget',
  'listen',
  'sit',
  'lean_in',
]);

function hasManualArmPose(manualPose: PoseMap, side: 'left' | 'right'): boolean {
  if (side === 'left') {
    return (
      Math.abs(manualPose.leftUpperArm) > 12 ||
      Math.abs(manualPose.leftForearm) > 12
    );
  }
  return (
    Math.abs(manualPose.rightUpperArm) > 12 ||
    Math.abs(manualPose.rightForearm) > 12
  );
}

function applyTalkArmGestures(
  combinedTarget: PoseMap,
  manualPose: PoseMap,
  motionOffset: PoseMap,
  movement: MovementId,
  armPose: {
    body?: number;
    leftUpperArm?: number;
    leftForearm?: number;
    leftHand?: number;
    rightUpperArm?: number;
    rightForearm?: number;
    rightHand?: number;
  },
  isHoldingOrRidingProp: boolean
): void {
  if (isHoldingOrRidingProp || !TALK_ARM_FRIENDLY_MOVEMENTS.has(movement)) return;
  if (armPose.body) combinedTarget.body += armPose.body;
  const replaceBaseArm = movement === 'idle' || movement === 'sit';
  if (!hasManualArmPose(manualPose, 'left')) {
    if (replaceBaseArm) {
      combinedTarget.leftUpperArm = manualPose.leftUpperArm;
      combinedTarget.leftForearm = manualPose.leftForearm;
      combinedTarget.leftHand = manualPose.leftHand;
    } else {
      combinedTarget.leftUpperArm -= motionOffset.leftUpperArm * 0.5;
      combinedTarget.leftForearm -= motionOffset.leftForearm * 0.5;
    }
    if (armPose.leftUpperArm !== undefined) combinedTarget.leftUpperArm += armPose.leftUpperArm;
    if (armPose.leftForearm !== undefined) combinedTarget.leftForearm += armPose.leftForearm;
    if (armPose.leftHand !== undefined) combinedTarget.leftHand += armPose.leftHand;
  }
  if (!hasManualArmPose(manualPose, 'right')) {
    if (replaceBaseArm) {
      combinedTarget.rightUpperArm = manualPose.rightUpperArm;
      combinedTarget.rightForearm = manualPose.rightForearm;
      combinedTarget.rightHand = manualPose.rightHand;
    } else {
      combinedTarget.rightUpperArm -= motionOffset.rightUpperArm * 0.5;
      combinedTarget.rightForearm -= motionOffset.rightForearm * 0.5;
    }
    if (armPose.rightUpperArm !== undefined) combinedTarget.rightUpperArm += armPose.rightUpperArm;
    if (armPose.rightForearm !== undefined) combinedTarget.rightForearm += armPose.rightForearm;
    if (armPose.rightHand !== undefined) combinedTarget.rightHand += armPose.rightHand;
  }
}

interface ExtraActorVisual {
  instanceId: string;
  charKey: string;
  buildVersion: number;
  root: Container;
  visualFlip: Container;
  drawLayer: Container;
  shadow: Graphics;
  partContainers: Map<BoneId, Container>;
  partFrontGraphics: Map<BoneId, Graphics>;
  partSideGraphics: Map<BoneId, Graphics>;
  activeView: CharacterViewProfile;
  sideHoldTimer: number;
  turnAnim: { startTime: number; targetView: CharacterViewProfile; swapped: boolean } | null;
  faceOverlayContainer: Container;
  faceExtrasGraphics: Graphics;
  faceEyesGraphics: Graphics;
  faceBrowsGraphics: Graphics;
  faceMouthGraphics: Graphics;
  seamlessLimbs: SeamlessLimbLayers;
  speechLayer: Container;
  speechBg: Graphics;
  speechText: Text;
  textures: Texture[];
  smoothedPose: PoseMap;
  poseVelocity: PoseMap;
  smoothedFacing: number;
  facingAnim: ScalarAnimState | null;
  lastTargetFacing: number;
  blinkState: BlinkState;
  bodyHistory: BodyFollowSample[];
  motionPhase: number;
  phaseOffset: number;
  worldBones: Record<BoneId, WorldBoneTransform> | null;
  lastObservedX: number;
  lastObservedY: number;
  prevRootX: number;
  prevRootY: number;
  dynSquashY: number;
  dynSquashVel: number;
  dynLeanDeg: number;
  autoWalkPhase: number;
  autoWalkEnergy: number;
  lastMovement: MovementId;
  poseTransition: {
    from: PoseMap;
    startTime: number;
    duration: number;
  } | null;
}

interface WorldBoneTransform {
  x: number;
  y: number;
  rotation: number;
}

type WayangHandleId = 'body' | 'head' | 'leftHand' | 'rightHand';

const DEFAULT_WORLD_BONE: WorldBoneTransform = { x: 0, y: 0, rotation: 0 };

function createTextureFromImg(img: HTMLImageElement): Texture {
  const source = new ImageSource({ resource: img });
  return new Texture({ source });
}

function hashDataUrl(value?: string): string {
  if (!value) return '0';
  const len = value.length;
  let hash = 0x811c9dc5 ^ len;
  const step = Math.max(1, Math.floor(len / 96));
  for (let i = 0; i < len; i += step) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= value.charCodeAt(len - 1);
  hash = Math.imul(hash, 0x01000193);
  return `${len}:${(hash >>> 0).toString(36)}`;
}

const SIDE_PROFILE_MOVEMENTS = new Set<MovementId>([
  'walk',
  'run',
  'sneak',
  'kick',
  'punch',
  'fall',
  'chase',
  'ride_moto',
  'carry',
  'fight',
  'eat',
  'phone',
]);

const AIRBORNE_OR_FLOOR_MOVEMENTS = new Set<MovementId>([
  'jump',
  'fall',
  'slip',
  'fly',
  'float',
  'swim',
  'flip',
  'roll',
  'sit',
  'crouch',
  'cross_leg',
  'crawl',
  'lie_down',
  'dead',
  'prostrate',
  'meditate',
  'sad_sit',
  'ride_moto',
]);

const SIDE_PROFILE_BONE_OFFSETS: Partial<Record<BoneId, { x: number; y: number }>> = {
  head: { x: 3, y: 0 },
  leftUpperArm: { x: 39, y: 2 },
  rightUpperArm: { x: -40, y: 2 },
  leftThigh: { x: 16, y: 0 },
  rightThigh: { x: -17, y: 0 },
};

function applyViewLayerDepth(
  seamless: SeamlessLimbLayers,
  partContainers: Map<BoneId, Container>,
  frontGraphics: Map<BoneId, Graphics>,
  sideGraphics: Map<BoneId, Graphics>,
  bones: BoneDefinition[],
  view: CharacterViewProfile,
  characterId: string,
  rigId?: string
): void {
  const isSide = view === 'side';
  for (const [, fg] of frontGraphics) fg.visible = !isSide;
  for (const [, sg] of sideGraphics) sg.visible = isSide;
  const meta = getBuiltinMeta(characterId, rigId);
  const isSkirt =
    meta?.style === 'sari' ||
    meta?.style === 'dewi' ||
    meta?.style === 'perawat' ||
    meta?.style === 'nenek' ||
    meta?.style === 'hakim' ||
    meta?.style === 'pocong' ||
    meta?.style === 'kuntilanak' ||
    meta?.style === 'ibu_komplek' ||
    meta?.style === 'ibu_kerudung' ||
    meta?.style === 'bapak_sarung' ||
    meta?.style === 'biduan' ||
    meta?.style === 'emak_daster' ||
    meta?.style === 'mbak_jamu' ||
    meta?.style === 'kakek_kopi' ||
    meta?.style === 'kiyai';

  if (isSide) {
    seamless.leftLeg.zIndex = 18;
    seamless.backArm.zIndex = 22;
    seamless.rightLeg.zIndex = isSkirt ? 29 : 41.2;
    seamless.hipWeld.zIndex = 41.6;
    seamless.frontArm.zIndex = 54;
    seamless.shoulderWeld.zIndex = 55.5;
    const rTh = partContainers.get('rightThigh');
    const rSh = partContainers.get('rightShin');
    const rFt = partContainers.get('rightFoot');
    if (rTh) rTh.zIndex = isSkirt ? 30 : 41.8;
    if (rSh) rSh.zIndex = isSkirt ? 31 : 42;
    if (rFt) rFt.zIndex = isSkirt ? 32 : 42.2;
  } else {
    seamless.leftLeg.zIndex = 19;
    seamless.backArm.zIndex = 24;
    seamless.rightLeg.zIndex = 29;
    seamless.hipWeld.zIndex = 41;
    seamless.frontArm.zIndex = 54;
    seamless.shoulderWeld.zIndex = 55.5;
    for (const bone of bones) {
      const c = partContainers.get(bone.id);
      if (c) c.zIndex = bone.zIndex;
    }
  }
}

function solveForwardKinematics(
  bones: BoneDefinition[],
  poseDeg: PoseMap,
  boneOffsets?: Partial<Record<BoneId, { x: number; y: number }>>
): Record<BoneId, WorldBoneTransform> {
  const byId = new Map<BoneId, BoneDefinition>();
  for (const b of bones) byId.set(b.id, b);

  const solved: Partial<Record<BoneId, WorldBoneTransform>> = {};
  const visiting = new Set<BoneId>();

  const solveOne = (id: BoneId): WorldBoneTransform => {
    const existing = solved[id];
    if (existing) return existing;

    const bone = byId.get(id);
    if (!bone || visiting.has(id)) {
      return DEFAULT_WORLD_BONE;
    }

    visiting.add(id);
    const angleDeg = Number.isFinite(poseDeg[id]) ? poseDeg[id] : 0;
    const localRot =
      (Number.isFinite(bone.restRotation) ? bone.restRotation : 0) +
      degToRad(angleDeg);
    const off = boneOffsets?.[id];
    const rx = (Number.isFinite(bone.restX) ? bone.restX : 0) + (off?.x ?? 0);
    const ry = (Number.isFinite(bone.restY) ? bone.restY : 0) + (off?.y ?? 0);

    if (!bone.parentId || !byId.has(bone.parentId) || visiting.has(bone.parentId)) {
      visiting.delete(id);
      const result: WorldBoneTransform = {
        x: rx,
        y: ry,
        rotation: localRot,
      };
      solved[id] = result;
      return result;
    }

    const parent = solveOne(bone.parentId);
    visiting.delete(id);
    const cos = Math.cos(parent.rotation);
    const sin = Math.sin(parent.rotation);
    const wx = parent.x + rx * cos - ry * sin;
    const wy = parent.y + rx * sin + ry * cos;

    const result: WorldBoneTransform = {
      x: Number.isFinite(wx) ? wx : 0,
      y: Number.isFinite(wy) ? wy : 0,
      rotation: Number.isFinite(parent.rotation + localRot)
        ? parent.rotation + localRot
        : 0,
    };
    solved[id] = result;
    return result;
  };

  for (const id of BONE_IDS) {
    solved[id] = byId.has(id) ? solveOne(id) : DEFAULT_WORLD_BONE;
  }
  for (const b of bones) solveOne(b.id);
  return solved as Record<BoneId, WorldBoneTransform>;
}

export class PixiPuppetStage {
  private containerEl: HTMLElement;
  private app: Application;
  private destroyed = false;
  private initialized = false;

  // Background & Stage layers
  private bgGraphics = new Graphics();
  private bgSpriteLayer = new Container();
  private bgAmbient = new BackgroundAmbientController();
  private bgSprite: Sprite | null = null;
  private bgCustomTex: Texture | null = null;
  private lastBgKey = '';
  private gridGraphics = new Graphics();

  // Camera & Scene layers
  private cameraContainer = new Container();
  private depthLightingGraphics = new Graphics();
  private overheadFloorGraphics = new Graphics();
  private lastOverheadFloorKey = '';
  private propsShadowLayer = new Graphics();
  private propsBackLayer = new Container();
  private extraShadowsLayer = new Container();
  private extraActorsLayer = new Container();
  private extraSpeechLayer = new Container();
  private characterShadow = new Graphics();
  private characterRoot = new Container();
  private characterVisualFlip = new Container();
  private extraActorVisuals = new Map<string, ExtraActorVisual>();
  private puppetDrawLayer = new Container();
  private flatSprite: Sprite | null = null;
  private wayangRodsGraphics = new Graphics();
  private selectionBox = new Graphics();
  private boneOverlay = new Graphics();
  private handleLayer = new Container();
  private handleGraphics = new Map<BoneId, Graphics>();
  private wayangHandleGraphics = new Map<WayangHandleId, Graphics>();
  private wayangLabel: Text | null = null;
  private propsFrontLayer = new Container();
  private cartoonFxLayer = new Graphics();
  private transformFxLayer = new Graphics();
  private transformFlashOverlay = new Graphics();
  private comicPopLayer = new Container();
  private speechBubbleLayer = new Container();
  private speechBubbleBg = new Graphics();
  private speechBubbleText: Text | null = null;
  private weatherOverlay = new WeatherOverlayController();
  private vignetteGraphics = new Graphics();
  private irisOverlay = new Graphics();
  private titleCardLayer = new Container();
  private titleCardBg = new Graphics();
  private titleCardMain: Text | null = null;
  private titleCardSub: Text | null = null;
  private subtitleLayer = new Container();
  private subtitleBg = new Graphics();
  private subtitleText: Text | null = null;

  // Prop caches & async race guards
  private propContainers = new Map<
    string,
    { container: Container; key: string; border: Graphics }
  >();
  private propTextures = new Map<string, Texture>();
  private syncPropsVersion = 0;
  private bgBuildVersion = 0;
  private charBuildVersion = 0;

  // Character parts
  private currentCharacterKey = '';
  private partContainers = new Map<BoneId, Container>();
  private mainFrontGraphics = new Map<BoneId, Graphics>();
  private mainSideGraphics = new Map<BoneId, Graphics>();
  private mainActiveView: CharacterViewProfile = 'front';
  private mainSideHoldTimer = 0;
  private mainTurnAnim: {
    startTime: number;
    targetView: CharacterViewProfile;
    swapped: boolean;
  } | null = null;
  private faceOverlayContainer = new Container();
  private faceExtrasGraphics = new Graphics();
  private faceEyesGraphics = new Graphics();
  private faceBrowsGraphics = new Graphics();
  private faceMouthGraphics = new Graphics();
  private mainSeamlessLimbs: SeamlessLimbLayers = {
    backArm: new Graphics(),
    frontArm: new Graphics(),
    leftLeg: new Graphics(),
    rightLeg: new Graphics(),
    hipWeld: new Graphics(),
    shoulderWeld: new Graphics(),
  };
  private loadedTextures: Texture[] = [];
  private worldBones: Record<BoneId, WorldBoneTransform> | null = null;

  // Per-actor blink, follow-through history & eased transitions
  private mainBlinkState: BlinkState = createBlinkState(0);
  private mainBodyHistory: BodyFollowSample[] = [];
  private mainFacingAnim: ScalarAnimState | null = null;
  private mainLastTargetFacing = 1;
  private mainPoseTransition: {
    from: PoseMap;
    startTime: number;
    duration: number;
    easing: EasingType;
  } | null = null;
  private fpsFrameCount = 0;
  private fpsLastEmitTime = 0;

  // Smooth Camera state (Director Camera + 2.5D auto focus)
  private userZoomOffset = 1;
  private userPanX = 0;
  private userPanY = 0;
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private camOverheadMix = 0;
  private camHandheldLevel = 0;
  private shot: StoryShot | null = null;
  private shotStart = 0;
  private shotFrom = { zoom: 1, x: 0, y: 0 };
  private camFocusKey = '';
  private camFocusFromX = 0;
  private camFocusFromY = 0;
  private camFocusFromZoom = 1;
  private camFocusStartTime = 0;
  private shakePower = 0;
  private snapZoomBoost = 0;
  private actorPrevState = new Map<string, { expr: ExpressionId; move: MovementId }>();
  private lastSeenBgPreset = '';
  private irisTimer = -1;
  private irisDuration = 0.72;
  private titleCardTimer = 0;
  private titleCardDuration = 2;
  private titleCardKind: 'intro' | 'outro' = 'intro';
  private activeComicPops: Array<{
    t: Text;
    age: number;
    maxAge: number;
    baseX: number;
    baseY: number;
    rot: number;
  }> = [];
  private activeTransformBursts: Array<{
    x: number;
    y: number;
    age: number;
    spec: TransformEffectSpec;
    seed: number;
  }> = [];
  private activeSpeakerScreenX: number | undefined;
  private activeSpeakerScreenY: number | undefined;
  private smoothedFacing = 1;
  private smoothedSideCompression = 1;
  private viewportW = 800;
  private viewportH = 540;
  private captureCanvas: HTMLCanvasElement | null = null;
  private captureCopy: (() => void) | null = null;

  /** Ukuran dunia tetap, agar komposisi sama di semua layar dan di hasil video. */
  private get designW(): number {
    return this.viewportW >= this.viewportH ? 960 : 540;
  }
  private get designH(): number {
    return this.viewportW >= this.viewportH ? 540 : 960;
  }
  private get baseScale(): number {
    return this.viewportW / this.designW;
  }
  private get viewZoom(): number {
    return this.camZoom * this.baseScale;
  }

  public setShot(shot: StoryShot | null): void {
    if (JSON.stringify(shot) === JSON.stringify(this.shot)) return;
    this.shot = shot;
    this.shotStart = this.elapsedTime;
    this.shotFrom = { zoom: this.camZoom, x: this.camX, y: this.camY };
  }

  public startCapture(width: number, height: number): HTMLCanvasElement {
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!this.initialized || !ctx) throw new Error('Panggung belum siap direkam.');
    this.captureCanvas = out;
    this.app.renderer.resolution = width / this.viewportW;
    this.app.renderer.resize(this.viewportW, this.viewportH);
    this.gridGraphics.visible = false;
    this.handleLayer.visible = false;
    this.boneOverlay.visible = false;
    this.selectionBox.visible = false;
    this.wayangRodsGraphics.visible = false;
    for (const entry of this.propContainers.values()) entry.border.clear();
    // UTILITY berjalan setelah Pixi menggambar, jadi isi kanvas masih utuh
    this.captureCopy = () => ctx.drawImage(this.app.canvas, 0, 0, width, height);
    this.app.ticker.add(this.captureCopy, undefined, UPDATE_PRIORITY.UTILITY);
    return out;
  }

  public stopCapture(): void {
    if (!this.captureCanvas) return;
    if (this.captureCopy) this.app.ticker.remove(this.captureCopy);
    this.captureCopy = null;
    this.captureCanvas = null;
    this.app.renderer.resolution = Math.min(window.devicePixelRatio || 1, 2);
    this.app.renderer.resize(this.viewportW, this.viewportH);
    this.gridGraphics.visible = true;
    this.handleLayer.visible = true;
    this.boneOverlay.visible = true;
    this.selectionBox.visible = true;
    this.wayangRodsGraphics.visible = true;
    void this.syncProps().catch(() => {});
  }

  private lastMainHeadWorldX = 0;
  private lastMainHeadWorldY = -160;
  private lastMainActorScale = 1;

  private getOtherActorsHeadBounds(
    isMainSpeaker: boolean,
    speakerInstanceId?: string
  ): Array<{ minX: number; maxX: number; minY: number; maxY: number }> {
    const camScaleX = this.cameraContainer.scale.x;
    const camScaleY = this.cameraContainer.scale.y;
    const camPosX = this.cameraContainer.position.x;
    const camPosY = this.cameraContainer.position.y;
    const bounds: Array<{ minX: number; maxX: number; minY: number; maxY: number }> = [];

    const pushActor = (wx: number, wy: number, s: number) => {
      const sx = camPosX + wx * camScaleX;
      const sy = camPosY + wy * camScaleY;
      const rx = 56 * s * camScaleX;
      const topY = sy - 76 * s * camScaleY;
      const botY = sy + 145 * s * camScaleY;
      bounds.push({ minX: sx - rx, maxX: sx + rx, minY: topY, maxY: botY });
    };

    if (!isMainSpeaker && !this.state.stageEmpty) {
      pushActor(this.lastMainHeadWorldX, this.lastMainHeadWorldY, this.lastMainActorScale);
    }

    for (const other of this.state.extraActors ?? []) {
      if (speakerInstanceId && other.instanceId === speakerInstanceId) continue;
      if (other.instanceId === this.state.activeActorId) continue;
      const wx = other.transform.x;
      const wy = other.transform.y - 160 * other.transform.scale;
      pushActor(wx, wy, other.transform.scale);
    }
    return bounds;
  }

  private placeScreenSpaceBubble(
    layer: Container,
    bg: Graphics,
    headWorldX: number,
    headWorldY: number,
    actorScale: number,
    facing: number,
    bw: number,
    bh: number,
    style: ComicBubbleStyle,
    strokeWidth: number,
    isMainActor: boolean,
    speakerInstanceId?: string
  ): void {
    const camScaleX = this.cameraContainer.scale.x;
    const camScaleY = this.cameraContainer.scale.y;
    const headScreenX = this.cameraContainer.position.x + headWorldX * camScaleX;
    const headScreenY = this.cameraContainer.position.y + headWorldY * camScaleY;

    // Visual extent multiplier so shout spikes & fluffy thought bumps never clip at frame edge
    const padXFactor = style === 'shout' ? 1.24 : style === 'thought' ? 1.12 : 1.04;
    const padYFactor = style === 'shout' ? 1.44 : style === 'thought' ? 1.38 : 1.08;
    const tailPadBottom = style === 'shout' ? 0 : style === 'thought' ? 24 : 18;
    const isFaceView = isMainActor && this.state.cameraView === 'face';

    const hasSubtitle = Boolean(this.state.activeSubtitle?.trim());
    const bottomSafe = hasSubtitle ? Math.round(78 * this.baseScale) + 12 : 14;
    const maxW = Math.max(120, this.viewportW - 24);
    const maxH = Math.max(80, this.viewportH - 24 - bottomSafe) * 0.52;

    const rawOuterW = bw * padXFactor;
    const rawOuterH = bh * padYFactor + tailPadBottom;

    // Character crown & face metrics in screen space
    const crownScreenY = headScreenY - 82 * actorScale * camScaleY;
    const faceRadiusX = Math.max(38, 66 * actorScale * camScaleX);
    const otherBounds = this.getOtherActorsHeadBounds(isMainActor, speakerInstanceId);
    const hasOtherActors = otherBounds.length > 0;

    // Base responsive scale (slightly more compact when many characters share the frame)
    let bubbleScale = this.baseScale * (isFaceView ? 0.88 : hasOtherActors ? 0.84 : 0.92);
    if (rawOuterW * bubbleScale > maxW) bubbleScale = maxW / rawOuterW;
    if (rawOuterH * bubbleScale > maxH) bubbleScale = Math.min(bubbleScale, maxH / rawOuterH);
    bubbleScale = Math.max(0.48, Math.min(1.02, bubbleScale));

    // In normal / multi-actor views, shrink gently to stay cleanly ABOVE heads instead of swinging onto neighbors
    const topRoomPx = crownScreenY - 12;
    if (!isFaceView && topRoomPx >= 46 && rawOuterH * bubbleScale + 8 > topRoomPx) {
      const fitTopScale = (topRoomPx - 8) / rawOuterH;
      if (fitTopScale >= 0.56 * this.baseScale) {
        bubbleScale = Math.min(bubbleScale, fitTopScale);
      } else if (hasOtherActors) {
        bubbleScale = Math.min(bubbleScale, Math.max(0.5, fitTopScale));
      }
    }

    const computeOverlapArea = (
      cx: number,
      cy: number,
      hw: number,
      hh: number,
      rect: { minX: number; maxX: number; minY: number; maxY: number }
    ): number => {
      const ox = Math.max(0, Math.min(cx + hw, rect.maxX) - Math.max(cx - hw, rect.minX));
      const oy = Math.max(0, Math.min(cy + hh, rect.maxY) - Math.max(cy - hh, rect.minY));
      return ox * oy;
    };

    const selfFaceRect = {
      minX: headScreenX - faceRadiusX * 0.9,
      maxX: headScreenX + faceRadiusX * 0.9,
      minY: headScreenY - 76 * actorScale * camScaleY,
      maxY: headScreenY + 72 * actorScale * camScaleY,
    };

    const makeCandidate = (
      cx: number,
      cy: number,
      tailSide: ComicBubbleTailSide,
      scale: number,
      biasPenalty: number
    ) => {
      const ohw = (bw * padXFactor * scale) / 2;
      const ohh = (bh * padYFactor * scale) / 2;
      const tbp = tailSide === 'bottom' ? tailPadBottom * scale : 0;
      const minX = 10 + ohw;
      const maxX = Math.max(minX, this.viewportW - 10 - ohw);
      const minY = 10 + ohh;
      const maxY = Math.max(minY, this.viewportH - bottomSafe - ohh - tbp);
      const fx = Math.max(minX, Math.min(maxX, cx));
      const fy = Math.max(minY, Math.min(maxY, cy));

      // Heavily penalize covering OTHER characters' faces/bodies, and covering speaker's own face
      let otherOverlap = 0;
      for (const r of otherBounds) {
        otherOverlap += computeOverlapArea(fx, fy, ohw, ohh, r);
      }
      const selfOverlap = computeOverlapArea(fx, fy, ohw, ohh, selfFaceRect);
      const score = otherOverlap * 3.0 + selfOverlap * 2.2 + biasPenalty;
      return { x: fx, y: fy, tailSide, scale, score };
    };

    const ohw = (bw * padXFactor * bubbleScale) / 2;
    const ohh = (bh * padYFactor * bubbleScale) / 2;
    const tbp = tailPadBottom * bubbleScale;

    // Candidate 1: Directly above speaker's head (preferred default for 1 or many characters!)
    const aboveY = crownScreenY - ohh - tbp - 6 * bubbleScale;
    const candidates = [
      makeCandidate(headScreenX, aboveY, 'bottom', bubbleScale, isFaceView ? 6000 : 0),
    ];

    // Candidate 2: Slightly offset above speaker's head toward facing direction
    candidates.push(
      makeCandidate(
        headScreenX + (facing >= 0 ? 1 : -1) * Math.min(34, 24 * actorScale * camScaleX),
        aboveY,
        'bottom',
        bubbleScale,
        isFaceView ? 6200 : 400
      )
    );

    // Candidate 3 & 4: Right / Left side of speaker's head (ideal for close-up OR empty side space)
    const sideY = headScreenY - Math.min(34, ohh * 0.35);
    const sideBias = isFaceView ? 0 : 12000;
    const rightSpace = this.viewportW - 10 - (headScreenX + faceRadiusX);
    const leftSpace = headScreenX - faceRadiusX - 10;
    if (rightSpace >= ohw * 1.65) {
      candidates.push(
        makeCandidate(
          headScreenX + faceRadiusX + ohw + 12 * bubbleScale,
          sideY,
          'left',
          bubbleScale,
          sideBias + (facing >= 0 ? 0 : 250)
        )
      );
    }
    if (leftSpace >= ohw * 1.65) {
      candidates.push(
        makeCandidate(
          headScreenX - faceRadiusX - ohw - 12 * bubbleScale,
          sideY,
          'right',
          bubbleScale,
          sideBias + (facing < 0 ? 0 : 250)
        )
      );
    }

    // Candidate 5: Compact top-edge safety strip directly above speaker (never covers neighbors!)
    const compactScale = Math.max(0.46, Math.min(bubbleScale, this.baseScale * 0.68));
    const cOhh = (bh * padYFactor * compactScale) / 2;
    candidates.push(
      makeCandidate(headScreenX, 10 + cOhh, 'bottom', compactScale, isFaceView ? 5000 : 2800)
    );

    candidates.sort((a, b) => a.score - b.score);
    const best = candidates[0];

    let tailDir = facing >= 0 ? -1 : 1;
    if (best.tailSide === 'bottom') {
      tailDir = headScreenX < best.x - 10 ? -1 : headScreenX > best.x + 10 ? 1 : tailDir;
    }

    drawComicSpeechBubble(bg, bw, bh, style, tailDir, strokeWidth, best.tailSide);
    layer.position.set(best.x, best.y);
    layer.scale.set(best.scale);
  }

  // Live animation & Wayang auto-walk velocity
  private state: StageStateInput;
  private callbacks: StageCallbacks;
  private smoothedPose: PoseMap = createZeroPose();
  private mainPoseVelocity: PoseMap = createZeroPose();
  private elapsedTime = 0;
  private motionPhase = 0;
  private autoWalkPhase = 0;
  private autoWalkEnergy = 0;
  private lastObservedCharX = 0;
  private lastObservedCharY = 24;
  private prevRootWorldX = 0;
  private prevRootWorldY = 24;
  private dynSquashY = 1;
  private dynSquashVel = 0;
  private dynLeanDeg = 0;
  private verticalLiftEnergy = 0;
  private lastTickEmit = 0;

  // Pointer interaction state
  private dragMode:
    | 'none'
    | 'pan'
    | 'move-char'
    | 'rotate-bone'
    | 'wayang-hand'
    | 'wayang-head'
    | 'move-prop' = 'none';
  private dragBoneId: BoneId | null = null;
  private dragPropId: string | null = null;
  private dragWayangSide: 'left' | 'right' = 'right';
  private dragStartPointer = { x: 0, y: 0 };
  private dragStartPan = { x: 0, y: 0 };
  private dragStartTransform: RootTransform = { x: 0, y: 0, scale: 1, rotation: 0 };
  private dragStartPropPos = { x: 0, y: 0 };
  private dragStartBoneDeg = 0;
  private dragStartPointerAngleRad = 0;
  private hoveredBoneId: BoneId | null = null;
  private hoveredWayang: WayangHandleId | null = null;
  private spacePanHeld = false;
  private timelinePreviewActive = false;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    containerEl: HTMLElement,
    initialState: StageStateInput,
    callbacks: StageCallbacks
  ) {
    this.containerEl = containerEl;
    this.state = initialState;
    this.callbacks = callbacks;
    this.smoothedPose = { ...initialState.pose };
    this.mainPoseVelocity = createZeroPose();
    this.smoothedFacing = initialState.facing;
    this.lastObservedCharX = initialState.transform.x;
    this.lastObservedCharY = initialState.transform.y;
    this.prevRootWorldX = initialState.transform.x;
    this.prevRootWorldY = initialState.transform.y;
    this.app = new Application();
  }

  async init(): Promise<void> {
    const rect = this.containerEl.getBoundingClientRect();
    this.viewportW = Math.max(100, Math.round(rect.width));
    this.viewportH = Math.max(100, Math.round(rect.height));

    const baseOpts = {
      width: this.viewportW,
      height: this.viewportH,
      backgroundColor: 0x121418,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    };

    try {
      await this.app.init({
        ...baseOpts,
        preference: 'webgl',
      });
    } catch {
      // Fallback cleanly to Canvas renderer if WebGL context is unavailable
      this.app = new Application();
      await this.app.init({
        ...baseOpts,
        preference: 'canvas',
      });
    }

    if (this.destroyed) {
      try {
        this.app.destroy(true);
      } catch {
        // ignore
      }
      return;
    }

    this.containerEl.innerHTML = '';
    const canvas = this.app.canvas;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'default';
    this.containerEl.appendChild(canvas);

    // Layer order (separated face layers: extras, eyes, brows, mouth)
    this.puppetDrawLayer.sortableChildren = true;
    this.faceOverlayContainer.addChild(this.faceExtrasGraphics);
    this.faceOverlayContainer.addChild(this.faceEyesGraphics);
    this.faceOverlayContainer.addChild(this.faceBrowsGraphics);
    this.faceOverlayContainer.addChild(this.faceMouthGraphics);

    this.characterVisualFlip.addChild(this.puppetDrawLayer);
    this.characterRoot.addChild(this.wayangRodsGraphics);
    this.characterRoot.addChild(this.characterVisualFlip);
    this.characterRoot.addChild(this.selectionBox);
    this.characterRoot.addChild(this.boneOverlay);
    this.characterRoot.addChild(this.handleLayer);

    this.cameraContainer.addChild(this.bgGraphics);
    this.cameraContainer.addChild(this.bgSpriteLayer);
    this.cameraContainer.addChild(this.bgAmbient.container);
    this.cameraContainer.addChild(this.depthLightingGraphics);
    this.cameraContainer.addChild(this.overheadFloorGraphics);
    this.cameraContainer.addChild(this.propsShadowLayer);
    this.cameraContainer.addChild(this.propsBackLayer);
    this.cameraContainer.addChild(this.extraShadowsLayer);
    this.cameraContainer.addChild(this.extraActorsLayer);
    this.cameraContainer.addChild(this.characterShadow);
    this.cameraContainer.addChild(this.characterRoot);
    this.cameraContainer.addChild(this.propsFrontLayer);
    this.cameraContainer.addChild(this.cartoonFxLayer);
    this.cameraContainer.addChild(this.transformFxLayer);
    this.cameraContainer.addChild(this.comicPopLayer);
    this.app.stage.addChild(this.transformFlashOverlay);

    this.speechBubbleLayer.addChild(this.speechBubbleBg);
    this.speechBubbleText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 16,
        fontWeight: '600',
        fill: 0x171a21,
        wordWrap: true,
        wordWrapWidth: 230,
        align: 'center',
      }),
    });
    this.speechBubbleLayer.addChild(this.speechBubbleText);

    this.app.stage.addChild(this.gridGraphics);
    this.app.stage.addChild(this.cameraContainer);
    this.app.stage.addChild(this.weatherOverlay.container);
    this.app.stage.addChild(this.vignetteGraphics);
    // Speech bubbles live in screen space so they never scale out of frame or clip on zoom/face close-up
    this.extraSpeechLayer.eventMode = 'none';
    this.speechBubbleLayer.eventMode = 'none';
    this.app.stage.addChild(this.extraSpeechLayer);
    this.app.stage.addChild(this.speechBubbleLayer);
    this.irisOverlay.eventMode = 'none';
    this.app.stage.addChild(this.irisOverlay);

    // Subtitle overlay lives above cameraContainer and remains visible during video export
    this.subtitleLayer.addChild(this.subtitleBg);
    this.subtitleText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 22,
        fontWeight: '600',
        fill: 0xffffff,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 760,
        lineHeight: 28,
      }),
    });
    this.subtitleText.anchor.set(0.5);
    this.subtitleLayer.addChild(this.subtitleText);
    this.subtitleLayer.visible = false;
    this.subtitleLayer.eventMode = 'none';
    this.app.stage.addChild(this.subtitleLayer);

    // Cartoon intro / TAMAT title card overlay (captures cleanly in exported video)
    this.titleCardLayer.eventMode = 'none';
    this.titleCardLayer.visible = false;
    this.titleCardLayer.addChild(this.titleCardBg);
    this.titleCardSub = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 18,
        fontWeight: '700',
        fill: 0xf2bd62,
        letterSpacing: 4,
        align: 'center',
      }),
    });
    this.titleCardSub.anchor.set(0.5);
    this.titleCardMain = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'Trebuchet MS, DM Sans, system-ui, sans-serif',
        fontSize: 48,
        fontWeight: '900',
        fill: 0xfff8e6,
        stroke: { color: 0x121418, width: 6 },
        wordWrap: true,
        wordWrapWidth: 700,
        align: 'center',
      }),
    });
    this.titleCardMain.anchor.set(0.5);
    this.titleCardLayer.addChild(this.titleCardSub);
    this.titleCardLayer.addChild(this.titleCardMain);
    this.app.stage.addChild(this.titleCardLayer);

    this.buildHandleNodes();
    await this.rebuildBackground().catch(() => {});
    await this.rebuildCharacterVisuals(true).catch(() => {});
    await this.syncExtraActors().catch(() => {});
    await this.syncProps().catch(() => {});
    this.drawGridOverlay();

    if (this.destroyed) {
      try {
        this.app.destroy(true, { children: true });
      } catch {
        // ignore
      }
      return;
    }

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.containerEl);

    this.initialized = true;
    this.app.ticker.add(this.onTick);
  }

  public updateState(next: StageStateInput): void {
    const prevKey = this.currentCharacterKey;
    const prevBgKey = this.lastBgKey;
    const prevProps = this.state.props;
    const prevActivePropId = this.state.activePropId;
    const prevGrid = this.state.options.showGrid;
    const prevBgPreset = this.state.background.preset;
    const prevPlayhead = this.state.playheadTime;
    const prevTransform = this.state.transform;
    const prevPose = this.state.pose;
    const prevFacing = this.state.facing;
    const prevExpr = this.state.expression;
    const prevMov = this.state.movement;
    const prevCam = this.state.cameraView;
    const prevKeyframeCount = this.state.timeline.keyframes.length;

    const playheadMoved = Math.abs(next.playheadTime - prevPlayhead) > 0.0001;
    const manualControlChanged =
      next.transform !== prevTransform ||
      next.pose !== prevPose ||
      next.facing !== prevFacing ||
      next.expression !== prevExpr ||
      next.movement !== prevMov ||
      next.cameraView !== prevCam;

    if (next.isRecording) {
      this.timelinePreviewActive = false;
    } else if (next.isPlaying || (playheadMoved && next.timeline.keyframes.length > 0)) {
      this.timelinePreviewActive = true;
    } else if (manualControlChanged && !next.isPlaying) {
      this.timelinePreviewActive = false;
    } else if (next.timeline.keyframes.length === 0 && prevKeyframeCount > 0) {
      this.timelinePreviewActive = false;
    }

    const prevExtraActors = this.state.extraActors;
    const prevChars = this.state.characters;
    const prevActorId = this.state.activeActorId;
    if (
      this.lastSeenBgPreset &&
      next.background.preset !== this.lastSeenBgPreset &&
      this.state.options.cartoonFx !== false
    ) {
      this.irisTimer = 0;
    }
    this.lastSeenBgPreset = next.background.preset;
    this.state = next;
    if (next.activeActorId !== prevActorId) {
      this.smoothedPose = { ...next.pose };
      this.mainPoseVelocity = createZeroPose();
      this.smoothedFacing = next.facing;
      this.mainLastTargetFacing = next.facing;
      this.mainFacingAnim = null;
      this.mainPoseTransition = null;
      this.mainBodyHistory = [];
      this.lastObservedCharX = next.transform.x;
      this.lastObservedCharY = next.transform.y;
      this.prevRootWorldX = next.transform.x;
      this.prevRootWorldY = next.transform.y;
      this.dynSquashY = 1;
      this.dynSquashVel = 0;
      this.dynLeanDeg = 0;
      this.autoWalkEnergy = 0;
      this.mainActiveView = 'front';
      this.mainSideHoldTimer = 0;
      this.mainTurnAnim = null;
      if (!next.isPlaying) {
        this.timelinePreviewActive = false;
      }
    } else if (this.dragMode === 'none') {
      if (next.facing !== prevFacing) {
        this.mainFacingAnim = {
          from: this.smoothedFacing,
          to: next.facing,
          startTime: this.elapsedTime,
          duration: 0.34,
          easing: 'back.out',
        };
        this.mainLastTargetFacing = next.facing;
      }
      if (
        next.movement !== prevMov ||
        next.expression !== prevExpr ||
        next.pose !== prevPose
      ) {
        this.mainPoseTransition = {
          from: { ...this.smoothedPose },
          startTime: this.elapsedTime,
          duration: next.movement !== prevMov ? 0.22 : 0.36,
          easing: getEasingForAction(
            next.isTalking ? 'talk' : 'action',
            next.movement,
            next.expression
          ),
        };
      }
    }
    if (this.initialized && !this.destroyed) {
      if (this.getCharacterRenderKey(next.character) !== prevKey) {
        void this.rebuildCharacterVisuals(false).catch(() => {});
      }
      if (next.extraActors !== prevExtraActors || next.characters !== prevChars) {
        void this.syncExtraActors().catch(() => {});
      }
      if (this.getBgKey(next.background) !== prevBgKey) {
        void this.rebuildBackground().catch(() => {});
      }
      if (next.props !== prevProps || next.activePropId !== prevActivePropId) {
        void this.syncProps().catch(() => {});
      }
      if (
        next.options.showGrid !== prevGrid ||
        next.background.preset !== prevBgPreset
      ) {
        this.drawGridOverlay();
      }
    }
  }

  public resetCamera(): void {
    this.userZoomOffset = 1;
    this.userPanX = 0;
    this.userPanY = 0;
    this.callbacks.onZoomChange(1);
  }

  public setZoom(z: number): void {
    this.userZoomOffset = Math.max(0.2, Math.min(4.5, z));
    this.callbacks.onZoomChange(this.userZoomOffset);
  }

  public triggerImpact(kind: 'shock' | 'hit', popText?: string): void {
    if (this.state.options.cartoonFx === false) return;
    if (kind === 'shock') {
      this.shakePower = Math.max(this.shakePower, 13);
      this.snapZoomBoost = Math.max(this.snapZoomBoost, 0.14);
      this.dynSquashVel += 1.65;
      if (popText) {
        this.spawnComicPop(popText, this.state.transform.x, this.state.transform.y - 165, 0xffe14d);
      }
    } else {
      this.shakePower = Math.max(this.shakePower, 17);
      this.snapZoomBoost = Math.max(this.snapZoomBoost, 0.08);
      this.dynSquashVel -= 1.85;
      if (popText) {
        this.spawnComicPop(popText, this.state.transform.x, this.state.transform.y - 120, 0xff7043);
      }
    }
  }

  public triggerListenerShock(): void {
    if (this.state.options.cartoonFx === false) return;
    this.dynSquashVel += 2.1;
    for (const entry of this.extraActorVisuals.values()) {
      entry.dynSquashVel += 2.1;
    }
    this.spawnComicPop('HA?!', 0, -135, 0xffe14d);
  }

  public triggerTransformFx(
    spec: TransformEffectSpec,
    worldX: number,
    worldY: number
  ): void {
    if (this.state.options.sfxEnabled !== false) {
      if (spec.kind === 'ghost_mist_lightning') {
        playCartoonSfx('thunder');
        playCartoonSfx('whoosh');
      } else if (spec.kind === 'animal_poof') {
        playCartoonSfx('boing');
        playCartoonSfx('pop');
      } else {
        playCartoonSfx('twinkle');
        playCartoonSfx('pop');
      }
    }
    this.shakePower = Math.max(this.shakePower, spec.shakePower);
    this.snapZoomBoost = Math.max(
      this.snapZoomBoost,
      spec.kind === 'ghost_mist_lightning' ? 0.16 : 0.08
    );
    this.dynSquashVel += spec.kind === 'ghost_mist_lightning' ? 2.4 : 1.9;
    for (const entry of this.extraActorVisuals.values()) {
      entry.dynSquashVel += 1.4;
    }
    if (this.state.options.cartoonFx === false) return;
    if (this.activeTransformBursts.length >= 6) {
      this.activeTransformBursts.shift();
    }
    this.activeTransformBursts.push({
      x: worldX,
      y: worldY,
      age: 0,
      spec,
      seed: Math.random() * 100,
    });
    this.spawnComicPop(spec.popText, worldX, worldY - 170, spec.popColor);
  }

  private updateTransformBursts(dt: number): void {
    this.transformFxLayer.clear();
    this.transformFlashOverlay.clear();
    if (this.activeTransformBursts.length === 0) return;

    let maxFlash = 0;
    let flashColor = 0xffffff;

    for (let i = this.activeTransformBursts.length - 1; i >= 0; i--) {
      const b = this.activeTransformBursts[i];
      b.age += dt;
      const u = b.age / Math.max(0.25, b.spec.durationSec);
      if (u >= 1) {
        this.activeTransformBursts.splice(i, 1);
        continue;
      }

      const fade = u < 0.18 ? u / 0.18 : Math.max(0, 1 - (u - 0.18) / 0.82);
      const expand = 1 - Math.pow(1 - u, 2.4);

      if (u < 0.28) {
        const pulse = Math.sin((u / 0.28) * Math.PI);
        const a = pulse * b.spec.flashAlpha;
        if (a > maxFlash) {
          maxFlash = a;
          flashColor =
            b.spec.kind === 'ghost_mist_lightning' ? 0xdbeafe : 0xfff8dc;
        }
      }

      if (b.spec.kind === 'ghost_mist_lightning') {
        // Eerie expanding pale-cyan mist puffs drifting upward
        const puffCount = 9;
        for (let k = 0; k < puffCount; k++) {
          const ang = (k / puffCount) * Math.PI * 2 + b.seed;
          const dist = (26 + (k % 3) * 24) * expand + u * 52;
          const px = b.x + Math.cos(ang) * dist * 1.15;
          const py = b.y - 10 + Math.sin(ang) * dist * 0.72 - u * 74;
          const r = (24 + (k % 3) * 14) * (0.75 + expand * 0.75);
          this.transformFxLayer
            .circle(px, py, r)
            .fill({ color: b.spec.smokeColor, alpha: fade * 0.58 });
        }
        // Subtle glowing cyan halo ring
        this.transformFxLayer
          .ellipse(b.x, b.y + 12, 48 + expand * 115, 20 + expand * 46)
          .stroke({ color: b.spec.accentColor, width: 4 * fade, alpha: fade * 0.82 });

        // Crisp jagged lightning bolts flashing during first half
        if (u < 0.58) {
          const boltAlpha = (1 - u / 0.58) * (Math.sin(b.age * 52) > -0.25 ? 0.95 : 0.35);
          for (const side of [-1, 1]) {
            const topX = b.x + side * (22 + Math.sin(b.seed) * 16);
            this.transformFxLayer
              .moveTo(topX, b.y - 290)
              .lineTo(topX - side * 24, b.y - 195)
              .lineTo(topX + side * 18, b.y - 165)
              .lineTo(b.x + side * 8, b.y - 68)
              .stroke({ color: 0xe0f2fe, width: 6.5, alpha: boltAlpha, join: 'round', cap: 'round' })
              .moveTo(topX, b.y - 290)
              .lineTo(topX - side * 24, b.y - 195)
              .lineTo(topX + side * 18, b.y - 165)
              .lineTo(b.x + side * 8, b.y - 68)
              .stroke({ color: b.spec.accentColor, width: 2.8, alpha: boltAlpha });
          }
        }
      } else {
        // Playful fluffy smoke cloud puff ring for animal / human cartoon transforms
        const puffCount = b.spec.kind === 'animal_poof' ? 10 : 8;
        for (let k = 0; k < puffCount; k++) {
          const ang = (k / puffCount) * Math.PI * 2 + b.seed;
          const dist = (22 + (k % 2) * 20) * expand + u * 48;
          const px = b.x + Math.cos(ang) * dist;
          const py = b.y - 18 + Math.sin(ang) * dist * 0.85 - u * 22;
          const r = (22 + (k % 3) * 12) * (0.8 + expand * 0.55);
          this.transformFxLayer
            .circle(px, py, r)
            .fill({ color: b.spec.smokeColor, alpha: fade * 0.88 })
            .stroke({ color: 0x1e293b, width: 2.2 * fade, alpha: fade * 0.45 });
        }
        // Sparkle stars shooting outward
        const starCount = 6;
        for (let k = 0; k < starCount; k++) {
          const ang = (k / starCount) * Math.PI * 2 + 0.35 + b.seed;
          const dist = 42 + expand * 128;
          const sx = b.x + Math.cos(ang) * dist;
          const sy = b.y - 36 + Math.sin(ang) * dist * 0.9;
          const sr = (11 + (k % 2) * 6) * fade;
          this.transformFxLayer
            .moveTo(sx, sy - sr)
            .lineTo(sx + sr * 0.35, sy - sr * 0.35)
            .lineTo(sx + sr, sy)
            .lineTo(sx + sr * 0.35, sy + sr * 0.35)
            .lineTo(sx, sy + sr)
            .lineTo(sx - sr * 0.35, sy + sr * 0.35)
            .lineTo(sx - sr, sy)
            .lineTo(sx - sr * 0.35, sy - sr * 0.35)
            .closePath()
            .fill({ color: k % 2 === 0 ? b.spec.accentColor : b.spec.popColor, alpha: fade });
        }
      }
    }

    if (maxFlash > 0.01) {
      this.transformFlashOverlay
        .rect(0, 0, this.viewportW, this.viewportH)
        .fill({ color: flashColor, alpha: maxFlash });
    }
  }

  public showTitleCard(
    title: string,
    kind: 'intro' | 'outro',
    durationSec = 2.0
  ): void {
    this.titleCardKind = kind;
    this.titleCardDuration = Math.max(0.8, durationSec);
    this.titleCardTimer = this.titleCardDuration;
    if (this.titleCardMain) {
      this.titleCardMain.text = kind === 'outro' ? 'TAMAT' : title.trim() || 'Cerita Pendek';
    }
    if (this.titleCardSub) {
      this.titleCardSub.text = kind === 'outro' ? 'TERIMA KASIH SUDAH MENONTON' : 'MEMPERSEMBAHKAN';
    }
  }

  private spawnComicPop(
    label: string,
    x: number,
    y: number,
    color = 0xffe14d,
    sfx?: CartoonSfxId
  ): void {
    if (sfx && this.state.options.sfxEnabled !== false) {
      playCartoonSfx(sfx);
    }
    if (this.state.options.cartoonFx === false) return;
    if (this.activeComicPops.length >= 6) {
      const oldest = this.activeComicPops.shift();
      if (oldest) {
        this.comicPopLayer.removeChild(oldest.t);
        oldest.t.destroy();
      }
    }
    const t = new Text({
      text: label,
      style: new TextStyle({
        fontFamily: 'Trebuchet MS, Comic Sans MS, DM Sans, sans-serif',
        fontSize: 30,
        fontWeight: '900',
        fontStyle: 'italic',
        fill: color,
        stroke: { color: 0x121418, width: 5.5, join: 'round' },
      }),
    });
    t.anchor.set(0.5);
    const rot = (Math.random() - 0.5) * 0.34;
    t.position.set(x, y);
    t.rotation = rot;
    t.scale.set(0.2);
    this.comicPopLayer.addChild(t);
    this.activeComicPops.push({ t, age: 0, maxAge: 0.92, baseX: x, baseY: y, rot });
  }

  private updateComicPops(dt: number): void {
    for (let i = this.activeComicPops.length - 1; i >= 0; i--) {
      const p = this.activeComicPops[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.comicPopLayer.removeChild(p.t);
        p.t.destroy();
        this.activeComicPops.splice(i, 1);
        continue;
      }
      const u = p.age / p.maxAge;
      const popScale = u < 0.18 ? 0.25 + (u / 0.18) * 1.05 : u < 0.34 ? 1.3 - ((u - 0.18) / 0.16) * 0.28 : 1.02 + (u - 0.34) * 0.1;
      p.t.scale.set(popScale);
      p.t.position.set(p.baseX, p.baseY - u * 42);
      p.t.alpha = u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
    }
  }

  private updateIrisAndTitleCard(dt: number): void {
    // 1. Classic cartoon Iris Wipe on background change
    this.irisOverlay.clear();
    if (this.irisTimer >= 0) {
      this.irisTimer += dt;
      const p = this.irisTimer / this.irisDuration;
      if (p >= 1) {
        this.irisTimer = -1;
      } else {
        const cx = this.viewportW * 0.5;
        const cy = this.viewportH * 0.5;
        const maxR = Math.hypot(cx, cy) * 1.08;
        // Close sharply (0..0.46), hold brief dark (0.46..0.54), reopen smoothly (0.54..1)
        const closeT = p / 0.46;
        const r =
          p < 0.46
            ? maxR * (1 - closeT * closeT)
            : p < 0.54
            ? 2
            : maxR * applyEasing((p - 0.54) / 0.46, 'power2.out');
        this.irisOverlay
          .rect(0, 0, this.viewportW, this.viewportH)
          .fill({ color: 0x090b10, alpha: 1 });
        if (r > 4) {
          this.irisOverlay.circle(cx, cy, r).cut();
        }
      }
    }

    // 2. Intro Title Card / Outro "TAMAT" Card
    if (this.titleCardTimer > 0 && this.titleCardMain && this.titleCardSub) {
      this.titleCardTimer = Math.max(0, this.titleCardTimer - dt);
      const u = 1 - this.titleCardTimer / this.titleCardDuration;
      const alpha =
        u < 0.14
          ? u / 0.14
          : u > 0.82
          ? Math.max(0, (1 - u) / 0.18)
          : 1;
      this.titleCardLayer.visible = alpha > 0.01;
      this.titleCardLayer.alpha = alpha;

      this.titleCardBg.clear();
      this.titleCardBg
        .rect(0, 0, this.viewportW, this.viewportH)
        .fill({ color: this.titleCardKind === 'outro' ? 0x0c0e16 : 0x101829, alpha: 0.96 });
      const pad = Math.min(this.viewportW, this.viewportH) * 0.06;
      this.titleCardBg
        .roundRect(pad, pad, this.viewportW - pad * 2, this.viewportH - pad * 2, 18)
        .stroke({ color: 0xe5a035, width: 4, alpha: 0.85 });
      const s = Math.max(0.55, Math.min(1.2, this.viewportW / 860));
      this.titleCardSub.scale.set(s);
      this.titleCardSub.position.set(this.viewportW * 0.5, this.viewportH * 0.41);
      const bounce = u < 0.22 ? 0.72 + Math.sin((u / 0.22) * Math.PI * 0.65) * 0.34 : 1;
      this.titleCardMain.scale.set(s * bounce * (this.titleCardKind === 'outro' ? 1.25 : 1));
      this.titleCardMain.position.set(this.viewportW * 0.5, this.viewportH * 0.53);
    } else {
      this.titleCardLayer.visible = false;
    }
  }

  private trackActorImpact(
    actorKey: string,
    expr: ExpressionId,
    move: MovementId,
    worldX = 0,
    worldY = 0,
    isMain = false
  ): void {
    const prev = this.actorPrevState.get(actorKey);
    const applySquash = (vel: number) => {
      if (isMain) {
        this.dynSquashVel += vel;
      } else {
        const entry = this.extraActorVisuals.get(actorKey);
        if (entry) entry.dynSquashVel += vel;
      }
    };
    if (prev) {
      if (expr !== prev.expr) {
        if (expr === 'surprised') {
          this.triggerImpact('shock');
          applySquash(1.8);
          this.spawnComicPop('HA?!', worldX, worldY - 145, 0xffe14d, 'pop');
        } else if (expr === 'angry') {
          this.triggerImpact('shock');
          applySquash(-1.4);
          this.spawnComicPop('GRR!', worldX, worldY - 145, 0xff5a5f, 'pop');
        } else if (expr === 'pain' || expr === 'afraid') {
          this.triggerImpact('shock');
          applySquash(-1.6);
          this.spawnComicPop(expr === 'pain' ? 'ADUH!' : 'WADUH!', worldX, worldY - 140, 0xffb74d, 'pop');
        } else if (expr === 'confused' || expr === 'thinking') {
          this.spawnComicPop('HMMM?', worldX, worldY - 142, 0x7fd4ff, 'cricket');
        } else if (expr === 'love' || expr === 'proud') {
          this.spawnComicPop(expr === 'love' ? 'UWU!' : 'CLING!', worldX, worldY - 142, 0xff8ab4, 'twinkle');
        }
      }
      if (move !== prev.move) {
        if (move === 'fall' || move === 'slip' || move === 'dead') {
          this.triggerImpact('hit');
          applySquash(-2.5);
          this.spawnComicPop(move === 'slip' ? 'SRUUT!' : 'GUBRAK!', worldX, worldY - 95, 0xff8a65, 'bonk');
        } else if (move === 'punch' || move === 'kick' || move === 'stomp') {
          this.triggerImpact('hit');
          applySquash(-2.1);
          this.spawnComicPop(move === 'punch' ? 'PLAK!' : 'DUAR!', worldX, worldY - 105, 0xffe14d, 'bonk');
        } else if (move === 'jump' || move === 'cheer' || move === 'flip') {
          applySquash(2.4);
          this.spawnComicPop('BOING!', worldX, worldY - 135, 0x7ae582, 'boing');
        } else if (move === 'scream_up' || move === 'panic_run' || move === 'flee') {
          this.triggerImpact('shock');
          applySquash(2.0);
          this.spawnComicPop(move === 'scream_up' ? 'AAAH!' : 'WUSHH!', worldX, worldY - 140, 0xffe14d, move === 'scream_up' ? 'scream' : 'whoosh');
        } else if (move === 'run') {
          this.spawnComicPop('WUSHH!', worldX, worldY - 110, 0xe8f4ff, 'whoosh');
        } else if (move === 'sleep' || move === 'lie_down') {
          if (this.state.options.sfxEnabled !== false) playCartoonSfx('snore', 1600);
        }
      }
    }
    this.actorPrevState.set(actorKey, { expr, move });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    const canvas = this.initialized ? this.app.canvas : null;
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('wheel', this.handleWheel);
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    this.disposeLoadedTextures();
    for (const tex of this.propTextures.values()) {
      try {
        tex.destroy(true);
      } catch {
        // ignore
      }
    }
    this.propTextures.clear();
    this.clearExtraActorVisuals();
    for (const p of this.activeComicPops) {
      p.t.destroy();
    }
    this.activeComicPops = [];
    this.bgAmbient.destroy();
    this.weatherOverlay.destroy();
    if (this.bgCustomTex) {
      try {
        this.bgCustomTex.destroy(true);
      } catch {
        // ignore
      }
    }
    if (this.initialized) {
      try {
        this.app.ticker.remove(this.onTick);
        this.app.destroy(true, { children: true });
      } catch {
        // ignore
      }
      this.initialized = false;
    }
  }

  private getCharacterRenderKey(char: CharacterAsset): string {
    const wantSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);
    return `${char.id}|${char.sourceType}|${char.updatedAt}|${char.rig.faceOverlay.enabled}|side:${wantSide}`;
  }

  private getBgKey(bg: SceneBackground): string {
    return `${bg.preset}|${hashDataUrl(bg.customImageDataUrl)}`;
  }

  private disposeLoadedTextures(): void {
    for (const tex of this.loadedTextures) {
      try {
        tex.destroy(true);
      } catch {
        // ignore
      }
    }
    this.loadedTextures = [];
  }

  private buildHandleNodes(): void {
    this.handleLayer.removeChildren();
    this.handleGraphics.clear();
    this.wayangHandleGraphics.clear();

    for (const id of BONE_IDS) {
      const g = new Graphics();
      this.handleLayer.addChild(g);
      this.handleGraphics.set(id, g);
    }
    for (const wid of ['body', 'head', 'leftHand', 'rightHand'] as WayangHandleId[]) {
      const wg = new Graphics();
      this.handleLayer.addChild(wg);
      this.wayangHandleGraphics.set(wid, wg);
    }

    this.wayangLabel = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 12,
        fontWeight: '600',
        fill: 0xffffff,
        stroke: { color: 0x121418, width: 3 },
      }),
    });
    this.wayangLabel.visible = false;
    this.handleLayer.addChild(this.wayangLabel);
  }

  private async rebuildBackground(): Promise<void> {
    const bg = this.state.background;
    const key = this.getBgKey(bg);
    this.lastBgKey = key;
    const buildId = ++this.bgBuildVersion;

    const w = this.designW;
    const h = this.designH;
    this.bgGraphics.clear();
    const prevSprites = this.bgSpriteLayer.removeChildren();
    for (const child of prevSprites) {
      try {
        child.destroy();
      } catch {
        // ignore
      }
    }

    this.app.renderer.background.color = BACKGROUND_BASE_COLORS[bg.preset] ?? 0x121418;

    if (bg.preset === 'custom' && bg.customImageDataUrl) {
      try {
        const img = await this.loadImg(bg.customImageDataUrl);
        if (this.destroyed || buildId !== this.bgBuildVersion) return;
        const oldTex = this.bgCustomTex;
        const tex = createTextureFromImg(img);
        this.bgCustomTex = tex;
        if (oldTex) {
          try {
            oldTex.destroy(true);
          } catch {
            // ignore
          }
        }
        const spr = new Sprite(tex);
        const scale = Math.max(
          (w * 1.28) / Math.max(1, img.naturalWidth),
          (h * 1.28) / Math.max(1, img.naturalHeight)
        );
        spr.anchor.set(0.5);
        spr.scale.set(scale);
        spr.position.set(0, -40);
        this.bgSprite = spr;
        this.bgSpriteLayer.addChild(spr);
        this.draw25DAtmosphere();
        this.draw25DVignette();
        return;
      } catch {
        if (this.destroyed || buildId !== this.bgBuildVersion) return;
        // fallback to studio
      }
    }

    this.bgSprite = null;

    drawBackgroundScene(this.bgGraphics, bg.preset);
    this.bgAmbient.setPreset(bg.preset);
    this.draw25DAtmosphere();
    this.draw25DVignette();
  }

  private draw25DAtmosphere(): void {
    const g = this.depthLightingGraphics;
    g.clear();
    const preset = this.state.background.preset;
    const isNight =
      preset === 'night' ||
      preset === 'studio' ||
      preset === 'kelir' ||
      preset === 'kuburan' ||
      preset === 'angkringan' ||
      preset === 'bioskop';
    const isIndoor =
      preset === 'dalam_rumah' ||
      preset === 'ruang_tamu' ||
      preset === 'room' ||
      preset === 'dapur' ||
      preset === 'kantor' ||
      preset === 'kelas' ||
      preset === 'kafe' ||
      preset === 'rumah_sakit' ||
      preset === 'kantor_polisi' ||
      preset === 'mall' ||
      preset === 'perpustakaan' ||
      preset === 'bengkel';

    const hazeColor = isNight ? 0x1a2848 : preset === 'pantai' ? 0xdff5ff : isIndoor ? 0xfff3dc : 0xeef7ff;
    const keyLightColor = isNight ? 0x8fb8ff : isIndoor ? 0xfff0c8 : 0xfff6d2;
    const floorSheenColor = isNight ? 0x0b1020 : 0x1b222c;

    // 1. Soft atmospheric horizon haze band for strong 2.5D figure-ground separation
    if (preset !== 'polos') {
      g.rect(-3200, -140, 6400, 332).fill({ color: hazeColor, alpha: isNight ? 0.14 : 0.11 });
      g.rect(-3200, 50, 6400, 142).fill({ color: hazeColor, alpha: isNight ? 0.12 : 0.14 });
      g.rect(-3200, 128, 6400, 64).fill({ color: hazeColor, alpha: isNight ? 0.09 : 0.11 });
    }

    // 2. Soft floor perspective shadow ramp receding toward the horizon & foreground
    g.rect(-3200, 192, 6400, 18).fill({ color: floorSheenColor, alpha: preset === 'polos' ? 0.05 : isNight ? 0.2 : 0.1 });
    if (preset !== 'polos') {
      g.rect(-3200, 290, 6400, 620).fill({ color: floorSheenColor, alpha: isNight ? 0.18 : 0.07 });
    }

    // 3. Diagonal top-left 2.5D key light cone / soft stage spotlight
    if (preset !== 'polos') {
      g.poly([-760, -560, -120, -560, 480, 250, -340, 250]).fill({
        color: keyLightColor,
        alpha: preset === 'kelir' ? 0.09 : isNight ? 0.06 : 0.075,
      });
      g.poly([-600, -560, -240, -560, 220, 240, -220, 240]).fill({
        color: keyLightColor,
        alpha: isNight ? 0.045 : 0.055,
      });
    }

    // 4. Subtle glossy contact strip along the back horizon edge (floor/wall crease)
    g.moveTo(-3200, 192).lineTo(3200, 192).stroke({
      color: 0x000000,
      width: 3,
      alpha: preset === 'polos' ? 0.08 : isNight ? 0.34 : 0.16,
    });
    g.moveTo(-3200, 194).lineTo(3200, 194).stroke({
      color: hazeColor,
      width: 2,
      alpha: preset === 'polos' ? 0.1 : isNight ? 0.12 : 0.28,
    });
  }

  private draw25DVignette(): void {
    const g = this.vignetteGraphics;
    g.clear();
    const w = this.viewportW;
    const h = this.viewportH;
    const isDark =
      this.state.background.preset === 'night' ||
      this.state.background.preset === 'studio' ||
      this.state.background.preset === 'kelir';
    const edgeAlpha = isDark ? 0.2 : 0.085;
    const band = Math.max(40, Math.min(w, h) * 0.14);

    // Subtle soft frame vignette to give 2.5D cinematic depth
    g.rect(0, 0, w, band * 0.65).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.45 });
    g.rect(0, h - band * 0.85, w, band * 0.85).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.65 });
    g.rect(0, 0, band * 0.7, h).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.38 });
    g.rect(w - band * 0.7, 0, band * 0.7, h).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.38 });
    g.ellipse(w * 0.12, h * 0.06, w * 0.35, h * 0.22).fill({
      color: isDark ? 0x8fb8ff : 0xfff8dc,
      alpha: isDark ? 0.04 : 0.055,
    });
  }

  private updateOverheadFloorPlane(centerX: number, mix: number): void {
    const m = Math.max(0, Math.min(1, mix));
    if (m <= 0.015) {
      if (this.lastOverheadFloorKey !== 'off') {
        this.overheadFloorGraphics.clear();
        this.overheadFloorGraphics.visible = false;
        this.lastOverheadFloorKey = 'off';
      }
      return;
    }

    const qMix = Math.round(m * 60);
    const qCenter = Math.round(centerX / 12) * 12;
    const key = `${qMix}:${qCenter}:${this.state.background.preset}`;
    if (key === this.lastOverheadFloorKey) return;
    this.lastOverheadFloorKey = key;

    const g = this.overheadFloorGraphics;
    g.visible = true;
    g.clear();

    const preset = this.state.background.preset;
    const isDark =
      preset === 'night' ||
      preset === 'kuburan' ||
      preset === 'angkringan' ||
      preset === 'studio' ||
      preset === 'bioskop' ||
      preset === 'kelir';

    // Elevated ground plane rising cleanly behind the characters toward the upper quarter
    const floorTopY = 192 - 460 * m;
    const floorBottomY = 640;
    const leftX = -2200;
    const rightX = 2200;
    const spanW = rightX - leftX;

    // 1. Clean tinted ground wash establishing strong downward camera angle
    g.rect(leftX, floorTopY, spanW, floorBottomY - floorTopY).fill({
      color: isDark ? 0x070a12 : 0x241e14,
      alpha: (isDark ? 0.44 : 0.30) * m,
    });

    // 2. Soft horizon fade band + subtle rim line at elevated horizon
    g.rect(leftX, floorTopY - 30, spanW, 32).fill({
      color: isDark ? 0x070a12 : 0x241e14,
      alpha: 0.16 * m,
    });
    g.moveTo(leftX, floorTopY)
      .lineTo(rightX, floorTopY)
      .stroke({
        color: isDark ? 0xa9c7ff : 0xfff3d1,
        width: 2.2,
        alpha: 0.32 * m,
      });

    // 3. Converging overhead perspective grid lines leading sharply up to vanishing point
    const vanishX = qCenter * 0.52;
    const vanishY = floorTopY - 190;
    const lineColor = isDark ? 0xb4d0ff : 0xfff4d9;
    for (let i = -8; i <= 8; i += 1) {
      const bottomX = qCenter + i * 220;
      const tTop = (floorTopY - vanishY) / Math.max(1, floorBottomY - vanishY);
      const topX = vanishX + (bottomX - vanishX) * tTop;
      g.moveTo(topX, floorTopY)
        .lineTo(bottomX, floorBottomY)
        .stroke({ color: lineColor, width: 1.7, alpha: 0.22 * m });
    }

    // 4. Horizontal depth bands spaced nonlinearly to sell steep downward pitch
    const bandFractions = [0.06, 0.16, 0.29, 0.45, 0.65, 0.88];
    for (const f of bandFractions) {
      const y = floorTopY + (floorBottomY - floorTopY) * f;
      g.moveTo(leftX, y)
        .lineTo(rightX, y)
        .stroke({ color: lineColor, width: 1.4, alpha: (0.12 + f * 0.11) * m });
    }

    // 5. Overhead spotlight pool framing characters from directly above
    g.ellipse(qCenter, 192 - 28 * m, 470, 165).fill({
      color: isDark ? 0xa4c8ff : 0xfff6dc,
      alpha: 0.12 * m,
    });
  }

  private draw25DContactShadow(
    g: Graphics,
    x: number,
    y: number,
    rx: number,
    ry: number,
    alphaScale: number
  ): void {
    // 1. Wide soft ambient shadow
    g.ellipse(x + 8, y + 3, rx * 1.24, ry * 1.28).fill({
      color: 0x070a10,
      alpha: 0.11 * alphaScale,
    });
    // 2. Directional penumbra cast slightly right from top-left key light
    g.ellipse(x + 12, y + 2, rx * 1.04, ry * 1.04).fill({
      color: 0x070a10,
      alpha: 0.17 * alphaScale,
    });
    // 3. Tight dark contact core directly under feet/tires
    g.ellipse(x, y, rx * 0.72, ry * 0.62).fill({
      color: 0x05070c,
      alpha: 0.28 * alphaScale,
    });
  }

  private updateProps25DShadows(): void {
    const g = this.propsShadowLayer;
    g.clear();
    const floorY = 192;
    for (const prop of this.state.props) {
      if (prop.attachMode === 'hold') continue;
      const entry = this.propContainers.get(prop.id);
      if (!entry) continue;
      const meta = getBuiltinPropMeta(prop.builtinId);
      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      const px = entry.container.position.x;
      const py = entry.container.position.y;
      const groundOff = meta?.groundOffsetY ?? 36;
      const propBottom = py + groundOff * safeScale;
      const heightAboveFloor = Math.max(0, floorY - propBottom);
      const distFade = Math.max(0.25, 1 - heightAboveFloor / 200);

      let baseHalfW = 46;
      if (prop.builtinId === 'mobil') baseHalfW = 112;
      else if (prop.builtinId === 'sepeda_motor' || prop.builtinId === 'gerobak' || prop.builtinId === 'perahu') baseHalfW = 86;
      else if (prop.builtinId === 'sepeda') baseHalfW = 72;
      else if (prop.builtinId === 'sofa' || prop.builtinId === 'bangku' || prop.builtinId === 'meja') baseHalfW = 68;
      else if (prop.builtinId === 'pohon') baseHalfW = 64;
      else if (prop.builtinId === 'kursi' || prop.builtinId === 'kotak' || prop.builtinId === 'batu') baseHalfW = 42;
      else if (prop.kind === 'text') baseHalfW = 54;
      else if (prop.kind === 'image') baseHalfW = 58;

      this.draw25DContactShadow(
        g,
        px,
        floorY + 1,
        baseHalfW * safeScale * distFade,
        12 * safeScale * distFade * (1 + 0.85 * this.camOverheadMix),
        distFade * (prop.layer === 'front' ? 1.05 : 0.9)
      );
    }
  }

  private drawGridOverlay(): void {
    this.gridGraphics.clear();
    if (!this.state.options.showGrid) return;
    const w = this.viewportW;
    const h = this.viewportH;
    const step = 48;
    for (let x = (w * 0.5) % step; x < w; x += step) {
      this.gridGraphics.moveTo(x, 0).lineTo(x, h);
    }
    for (let y = (h * 0.56) % step; y < h; y += step) {
      this.gridGraphics.moveTo(0, y).lineTo(w, y);
    }
    this.gridGraphics.stroke({
      color: isLightBackground(this.state.background.preset)
        ? 0x000000
        : 0xffffff,
      width: 1,
      alpha: 0.06,
    });
  }

  private async rebuildCharacterVisuals(force: boolean): Promise<void> {
    const char = this.state.character;
    const key = this.getCharacterRenderKey(char);
    if (!force && key === this.currentCharacterKey) return;
    this.currentCharacterKey = key;
    const buildId = ++this.charBuildVersion;

    this.puppetDrawLayer.removeChildren();
    this.partContainers.clear();
    this.mainFrontGraphics.clear();
    this.mainSideGraphics.clear();
    if (this.faceOverlayContainer.parent) {
      this.faceOverlayContainer.parent.removeChild(this.faceOverlayContainer);
    }
    this.flatSprite = null;
    this.disposeLoadedTextures();

    // If user uploaded a custom Side-View PNG and switched camera to Side, render it!
    const useCustomSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);

    if (useCustomSide && char.sideImageDataUrl) {
      const img = await this.loadImg(char.sideImageDataUrl);
      if (this.destroyed || buildId !== this.charBuildVersion) return;
      const tex = createTextureFromImg(img);
      this.loadedTextures.push(tex);
      const sprite = new Sprite(tex);
      const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
      sprite.anchor.set(0.5, 0.82);
      sprite.scale.set(scale);
      sprite.position.set(0, 118);
      this.flatSprite = sprite;
      this.puppetDrawLayer.addChild(sprite);
      return;
    }

    if (char.sourceType === 'starter-vector-rig') {
      // Attach seamless dual-pass limb silhouette & weld layers behind/around bone details
      this.mainSeamlessLimbs.leftLeg.zIndex = 19;
      this.mainSeamlessLimbs.backArm.zIndex = 24;
      this.mainSeamlessLimbs.rightLeg.zIndex = 29;
      this.mainSeamlessLimbs.hipWeld.zIndex = 41;
      this.mainSeamlessLimbs.frontArm.zIndex = 54;
      this.mainSeamlessLimbs.shoulderWeld.zIndex = 55.5;
      this.puppetDrawLayer.addChild(
        this.mainSeamlessLimbs.leftLeg,
        this.mainSeamlessLimbs.backArm,
        this.mainSeamlessLimbs.rightLeg,
        this.mainSeamlessLimbs.hipWeld,
        this.mainSeamlessLimbs.frontArm,
        this.mainSeamlessLimbs.shoulderWeld
      );

      for (const bone of char.rig.bones) {
        const container = new Container();
        container.zIndex = bone.zIndex;
        container.visible = bone.visible;
        const gFront = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id, 'front');
        const gSide = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id, 'side');
        gFront.visible = this.mainActiveView === 'front';
        gSide.visible = this.mainActiveView === 'side';
        container.addChild(gFront, gSide);
        this.mainFrontGraphics.set(bone.id, gFront);
        this.mainSideGraphics.set(bone.id, gSide);

        if (bone.id === 'head') {
          this.faceOverlayContainer.position.set(
            char.rig.faceOverlay.offsetX,
            char.rig.faceOverlay.offsetY
          );
          this.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
          container.addChild(this.faceOverlayContainer);
        }

        this.puppetDrawLayer.addChild(container);
        this.partContainers.set(bone.id, container);
      }
      applyViewLayerDepth(
        this.mainSeamlessLimbs,
        this.partContainers,
        this.mainFrontGraphics,
        this.mainSideGraphics,
        char.rig.bones,
        this.mainActiveView,
        char.id,
        char.rig.id
      );
    } else if (char.sourceType === 'flat-png' && char.sourceImageDataUrl) {
      const img = await this.loadImg(char.sourceImageDataUrl);
      if (this.destroyed || buildId !== this.charBuildVersion) return;
      const tex = createTextureFromImg(img);
      this.loadedTextures.push(tex);
      const sprite = new Sprite(tex);
      const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
      sprite.anchor.set(0.5, 0.82);
      sprite.scale.set(scale);
      sprite.position.set(0, 118);
      this.flatSprite = sprite;
      this.puppetDrawLayer.addChild(sprite);
    } else if (char.sourceType === 'cutout-rig') {
      const sourceImg = char.sourceImageDataUrl
        ? await this.loadImg(char.sourceImageDataUrl).catch(() => null)
        : null;
      if (this.destroyed || buildId !== this.charBuildVersion) return;

      const stageScale = sourceImg
        ? char.rig.referenceHeight / Math.max(40, this.getSliceSpanHeight(char))
        : 1;

      for (const bone of char.rig.bones) {
        if (!bone.visible || !bone.cutoutDataUrl || !bone.slice) continue;
        const cropImg = await this.loadImg(bone.cutoutDataUrl).catch(() => null);
        if (this.destroyed || buildId !== this.charBuildVersion) return;
        if (!cropImg) continue;
        const tex = createTextureFromImg(cropImg);
        this.loadedTextures.push(tex);

        const container = new Container();
        container.zIndex = bone.zIndex;

        const sprite = new Sprite(tex);
        sprite.anchor.set(bone.pivot?.px ?? 0.5, bone.pivot?.py ?? 0.2);
        sprite.scale.set(stageScale);
        container.addChild(sprite);

        if (bone.id === 'head' && char.rig.faceOverlay.enabled) {
          this.faceOverlayContainer.position.set(
            char.rig.faceOverlay.offsetX,
            char.rig.faceOverlay.offsetY
          );
          this.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
          container.addChild(this.faceOverlayContainer);
        }

        this.puppetDrawLayer.addChild(container);
        this.partContainers.set(bone.id, container);
      }
    }

    this.puppetDrawLayer.sortChildren();
  }

  private clearExtraActorVisuals(): void {
    for (const entry of this.extraActorVisuals.values()) {
      for (const tex of entry.textures) {
        try {
          tex.destroy(true);
        } catch {
          // ignore
        }
      }
      entry.root.destroy({ children: true });
      entry.shadow.destroy();
      entry.speechLayer.destroy({ children: true });
    }
    this.extraActorVisuals.clear();
  }

  private async syncExtraActors(): Promise<void> {
    if (this.destroyed || !this.initialized) return;
    const actors = this.state.extraActors ?? [];
    const activeIds = new Set(actors.map((a) => a.instanceId));

    for (const [id, entry] of this.extraActorVisuals.entries()) {
      if (!activeIds.has(id)) {
        for (const tex of entry.textures) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
        }
        this.extraActorsLayer.removeChild(entry.root);
        this.extraShadowsLayer.removeChild(entry.shadow);
        this.extraSpeechLayer.removeChild(entry.speechLayer);
        entry.root.destroy({ children: true });
        entry.shadow.destroy();
        entry.speechLayer.destroy({ children: true });
        this.extraActorVisuals.delete(id);
      }
    }

    const charById = new Map(this.state.characters.map((c) => [c.id, c]));
    for (const actor of actors) {
      const char = charById.get(actor.characterId);
      if (!char) continue;
      const charKey = `${char.id}:${char.sourceType}:${char.updatedAt}`;
      let entry = this.extraActorVisuals.get(actor.instanceId);
      if (!entry) {
        const root = new Container();
        const visualFlip = new Container();
        const drawLayer = new Container();
        drawLayer.sortableChildren = true;
        visualFlip.addChild(drawLayer);
        root.addChild(visualFlip);

        const shadow = new Graphics();
        const faceOverlayContainer = new Container();
        const faceExtrasGraphics = new Graphics();
        const faceEyesGraphics = new Graphics();
        const faceBrowsGraphics = new Graphics();
        const faceMouthGraphics = new Graphics();
        faceOverlayContainer.addChild(faceExtrasGraphics);
        faceOverlayContainer.addChild(faceEyesGraphics);
        faceOverlayContainer.addChild(faceBrowsGraphics);
        faceOverlayContainer.addChild(faceMouthGraphics);

        const speechLayer = new Container();
        const speechBg = new Graphics();
        const speechText = new Text({
          text: '',
          style: new TextStyle({
            fontFamily: 'DM Sans, system-ui, sans-serif',
            fontSize: 15,
            fontWeight: '600',
            fill: 0x171a21,
            wordWrap: true,
            wordWrapWidth: 210,
            align: 'center',
          }),
        });
        speechLayer.addChild(speechBg);
        speechLayer.addChild(speechText);
        speechLayer.visible = false;

        this.extraActorsLayer.addChild(root);
        this.extraShadowsLayer.addChild(shadow);
        this.extraSpeechLayer.addChild(speechLayer);

        entry = {
          instanceId: actor.instanceId,
          charKey: '',
          buildVersion: 0,
          root,
          visualFlip,
          drawLayer,
          shadow,
          partContainers: new Map(),
          partFrontGraphics: new Map(),
          partSideGraphics: new Map(),
          activeView: 'front',
          sideHoldTimer: 0,
          turnAnim: null,
          faceOverlayContainer,
          faceExtrasGraphics,
          faceEyesGraphics,
          faceBrowsGraphics,
          faceMouthGraphics,
          seamlessLimbs: {
            backArm: new Graphics(),
            frontArm: new Graphics(),
            leftLeg: new Graphics(),
            rightLeg: new Graphics(),
            hipWeld: new Graphics(),
            shoulderWeld: new Graphics(),
          },
          speechLayer,
          speechBg,
          speechText,
          textures: [],
          smoothedPose: { ...actor.pose },
          poseVelocity: createZeroPose(),
          smoothedFacing: actor.facing,
          facingAnim: null,
          lastTargetFacing: actor.facing,
          blinkState: createBlinkState(this.elapsedTime),
          bodyHistory: [],
          motionPhase: Math.random() * 6,
          phaseOffset: Math.random() * 10,
          worldBones: null,
          lastObservedX: actor.transform.x,
          lastObservedY: actor.transform.y,
          prevRootX: actor.transform.x,
          prevRootY: actor.transform.y,
          dynSquashY: 1,
          dynSquashVel: 0,
          dynLeanDeg: 0,
          autoWalkPhase: 0,
          autoWalkEnergy: 0,
          lastMovement: actor.movement,
          poseTransition: null,
        };
        this.extraActorVisuals.set(actor.instanceId, entry);
      }

      if (entry.charKey !== charKey) {
        entry.charKey = charKey;
        const version = ++entry.buildVersion;
        for (const tex of entry.textures) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
        }
        entry.textures = [];
        entry.drawLayer.removeChildren();
        entry.partContainers.clear();
        entry.partFrontGraphics.clear();
        entry.partSideGraphics.clear();

        if (char.sourceType === 'starter-vector-rig') {
          entry.seamlessLimbs.leftLeg.zIndex = 19;
          entry.seamlessLimbs.backArm.zIndex = 24;
          entry.seamlessLimbs.rightLeg.zIndex = 29;
          entry.seamlessLimbs.hipWeld.zIndex = 41;
          entry.seamlessLimbs.frontArm.zIndex = 54;
          entry.seamlessLimbs.shoulderWeld.zIndex = 55.5;
          entry.drawLayer.addChild(
            entry.seamlessLimbs.leftLeg,
            entry.seamlessLimbs.backArm,
            entry.seamlessLimbs.rightLeg,
            entry.seamlessLimbs.hipWeld,
            entry.seamlessLimbs.frontArm,
            entry.seamlessLimbs.shoulderWeld
          );

          for (const bone of char.rig.bones) {
            const container = new Container();
            container.zIndex = bone.zIndex;
            container.visible = bone.visible;
            const gFront = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id, 'front');
            const gSide = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id, 'side');
            gFront.visible = entry.activeView === 'front';
            gSide.visible = entry.activeView === 'side';
            container.addChild(gFront, gSide);
            entry.partFrontGraphics.set(bone.id, gFront);
            entry.partSideGraphics.set(bone.id, gSide);
            if (bone.id === 'head') {
              entry.faceOverlayContainer.position.set(
                char.rig.faceOverlay.offsetX,
                char.rig.faceOverlay.offsetY
              );
              entry.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
              container.addChild(entry.faceOverlayContainer);
            }
            entry.drawLayer.addChild(container);
            entry.partContainers.set(bone.id, container);
          }
          applyViewLayerDepth(
            entry.seamlessLimbs,
            entry.partContainers,
            entry.partFrontGraphics,
            entry.partSideGraphics,
            char.rig.bones,
            entry.activeView,
            char.id,
            char.rig.id
          );
        } else if (char.sourceType === 'flat-png' && char.sourceImageDataUrl) {
          const img = await this.loadImg(char.sourceImageDataUrl).catch(() => null);
          if (this.destroyed || entry.buildVersion !== version || !img) continue;
          const tex = createTextureFromImg(img);
          entry.textures.push(tex);
          const sprite = new Sprite(tex);
          const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
          sprite.anchor.set(0.5, 0.82);
          sprite.scale.set(scale);
          sprite.position.set(0, 118);
          entry.drawLayer.addChild(sprite);
        } else if (char.sourceType === 'cutout-rig') {
          const sourceImg = char.sourceImageDataUrl
            ? await this.loadImg(char.sourceImageDataUrl).catch(() => null)
            : null;
          if (this.destroyed || entry.buildVersion !== version) continue;
          const stageScale = sourceImg
            ? char.rig.referenceHeight / Math.max(40, this.getSliceSpanHeight(char))
            : 1;
          for (const bone of char.rig.bones) {
            if (!bone.visible || !bone.cutoutDataUrl || !bone.slice) continue;
            const cropImg = await this.loadImg(bone.cutoutDataUrl).catch(() => null);
            if (this.destroyed || entry.buildVersion !== version || !cropImg) continue;
            const tex = createTextureFromImg(cropImg);
            entry.textures.push(tex);
            const container = new Container();
            container.zIndex = bone.zIndex;
            const sprite = new Sprite(tex);
            sprite.anchor.set(bone.pivot?.px ?? 0.5, bone.pivot?.py ?? 0.2);
            sprite.scale.set(stageScale);
            container.addChild(sprite);
            if (bone.id === 'head' && char.rig.faceOverlay.enabled) {
              entry.faceOverlayContainer.position.set(
                char.rig.faceOverlay.offsetX,
                char.rig.faceOverlay.offsetY
              );
              entry.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
              container.addChild(entry.faceOverlayContainer);
            }
            entry.drawLayer.addChild(container);
            entry.partContainers.set(bone.id, container);
          }
        }
        entry.drawLayer.sortChildren();
      }
    }
  }

  private findExtraActorAtWorld(wx: number, wy: number): StageActor | null {
    const actors = this.state.extraActors ?? [];
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      const invS = 1 / Math.max(0.15, a.transform.scale);
      const lx = (wx - a.transform.x) * invS;
      const ly = (wy - a.transform.y) * invS;
      if (Math.abs(lx) <= 115 && ly >= -250 && ly <= 175) {
        return a;
      }
    }
    return null;
  }

  private async syncProps(): Promise<void> {
    const version = ++this.syncPropsVersion;
    const props = this.state.props;
    const validIds = new Set(props.map((p) => p.id));

    // Remove deleted props safely
    for (const [id, entry] of this.propContainers.entries()) {
      if (!validIds.has(id)) {
        entry.container.parent?.removeChild(entry.container);
        try {
          entry.container.destroy({ children: true });
        } catch {
          // ignore
        }
        this.propContainers.delete(id);
        const tex = this.propTextures.get(id);
        if (tex) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
          this.propTextures.delete(id);
        }
      }
    }

    for (const prop of props) {
      const targetLayer = prop.layer === 'back' ? this.propsBackLayer : this.propsFrontLayer;
      const key = `${prop.kind}|${prop.builtinId ?? ''}|${prop.text ?? ''}|${hashDataUrl(prop.imageDataUrl)}`;
      let entry = this.propContainers.get(prop.id);

      if (!entry || entry.key !== key) {
        const c = new Container();
        const border = new Graphics();
        let newTex: Texture | null = null;

        if (prop.kind === 'builtin' && prop.builtinId) {
          c.addChild(buildBuiltinPropContainer(prop.builtinId, prop.text));
        } else if (prop.kind === 'image' && prop.imageDataUrl) {
          try {
            const img = await this.loadImg(prop.imageDataUrl);
            if (this.destroyed || version !== this.syncPropsVersion) return;
            newTex = createTextureFromImg(img);
            const spr = new Sprite(newTex);
            const maxDim = 220;
            const baseScale = Math.min(
              1,
              maxDim / Math.max(1, img.naturalWidth, img.naturalHeight)
            );
            spr.anchor.set(0.5);
            spr.scale.set(baseScale);
            c.addChild(spr);
          } catch {
            if (this.destroyed || version !== this.syncPropsVersion) return;
          }
        } else if (prop.kind === 'text') {
          const txt = new Text({
            text: prop.text || 'Teks',
            style: new TextStyle({
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              fontSize: 22,
              fontWeight: '700',
              fill: 0x171a21,
              align: 'center',
              wordWrap: true,
              wordWrapWidth: 220,
            }),
          });
          txt.anchor.set(0.5);
          const padX = 16;
          const padY = 10;
          const tw = Math.max(20, Number.isFinite(txt.width) ? txt.width : 40);
          const th = Math.max(20, Number.isFinite(txt.height) ? txt.height : 24);
          const box = new Graphics();
          box
            .roundRect(-tw / 2 - padX, -th / 2 - padY, tw + padX * 2, th + padY * 2, 12)
            .fill(0xffffff)
            .stroke({ color: 0x171a21, width: 3 });
          c.addChild(box);
          c.addChild(txt);
        }

        if (this.destroyed || version !== this.syncPropsVersion) {
          if (newTex) {
            try {
              newTex.destroy(true);
            } catch {
              // ignore
            }
          }
          try {
            c.destroy({ children: true });
          } catch {
            // ignore
          }
          return;
        }

        // Safely swap previous container & texture only after new assets are ready
        if (entry) {
          entry.container.parent?.removeChild(entry.container);
          try {
            entry.container.destroy({ children: true });
          } catch {
            // ignore
          }
        }
        const oldTex = this.propTextures.get(prop.id);
        if (oldTex) {
          try {
            oldTex.destroy(true);
          } catch {
            // ignore
          }
          this.propTextures.delete(prop.id);
        }
        if (newTex) {
          this.propTextures.set(prop.id, newTex);
        }

        c.addChild(border);
        entry = { container: c, key, border };
        this.propContainers.set(prop.id, entry);
      }

      if (entry.container.parent !== targetLayer) {
        entry.container.parent?.removeChild(entry.container);
        targetLayer.addChild(entry.container);
      }

      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      entry.container.position.set(
        Number.isFinite(prop.x) ? prop.x : 0,
        Number.isFinite(prop.y) ? prop.y : 0
      );
      entry.container.rotation = degToRad(Number.isFinite(prop.rotation) ? prop.rotation : 0);
      entry.container.scale.set(safeScale * (prop.flipX ? -1 : 1), safeScale);

      entry.border.clear();
      if (this.state.activePropId === prop.id && entry.container.children.length > 1) {
        const b = entry.container.getLocalBounds();
        if (
          Number.isFinite(b.x) &&
          Number.isFinite(b.y) &&
          Number.isFinite(b.width) &&
          Number.isFinite(b.height) &&
          b.width > 0 &&
          b.height > 0
        ) {
          entry.border
            .roundRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12, 8)
            .stroke({ color: 0x4a90d9, width: 2 / Math.max(0.5, safeScale) });
        }
      }
    }
  }

  private getSliceSpanHeight(char: CharacterAsset): number {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const b of char.rig.bones) {
      if (!b.slice) continue;
      minY = Math.min(minY, b.slice.y);
      maxY = Math.max(maxY, b.slice.y + b.slice.height);
    }
    if (!Number.isFinite(minY) || maxY <= minY) return char.naturalHeight || 380;
    return maxY - minY;
  }

  private loadImg(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load texture image.'));
      img.src = src;
    });
  }

  private handleResize(): void {
    if (this.destroyed || !this.initialized) return;
    const rect = this.containerEl.getBoundingClientRect();
    this.viewportW = Math.max(100, Math.round(rect.width));
    this.viewportH = Math.max(100, Math.round(rect.height));
    if (this.captureCanvas) {
      this.app.renderer.resolution = this.captureCanvas.width / this.viewportW;
    }
    this.app.renderer.resize(this.viewportW, this.viewportH);
    void this.rebuildBackground();
    this.draw25DVignette();
    this.drawGridOverlay();
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - (this.viewportW * 0.5 + this.camX * this.baseScale)) / Math.max(0.1, this.viewZoom),
      y: (sy - (this.viewportH * 0.58 + this.camY * this.baseScale)) / Math.max(0.1, this.viewZoom),
    };
  }

  private screenToCharLocal(clientX: number, clientY: number): { x: number; y: number } {
    const world = this.screenToWorld(clientX, clientY);
    const t = this.state.transform;
    const useRoot = this.characterRoot.visible;
    const cx = useRoot ? this.characterRoot.position.x : t.x;
    const cy = useRoot ? this.characterRoot.position.y : t.y;
    const sx = useRoot ? Math.max(0.1, Math.abs(this.characterRoot.scale.x)) : Math.max(0.1, t.scale);
    const sy = useRoot ? Math.max(0.1, Math.abs(this.characterRoot.scale.y)) : Math.max(0.1, t.scale);
    const dx = world.x - cx;
    const dy = world.y - cy;
    const rot = -(useRoot ? this.characterRoot.rotation : degToRad(t.rotation));
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);

    return {
      x: (dx * cos - dy * sin) / sx,
      y: (dx * sin + dy * cos) / sy,
    };
  }

  private getWayangHandles(wb: Record<BoneId, WorldBoneTransform>): Record<WayangHandleId, { x: number; y: number; label: string }> {
    const f = this.smoothedFacing * this.smoothedSideCompression;
    const makeHandPos = (handId: BoneId) => {
      const h = wb[handId] ?? DEFAULT_WORLD_BONE;
      return {
        x: (h.x - Math.sin(h.rotation) * 14) * f,
        y: h.y + Math.cos(h.rotation) * 14,
      };
    };
    const lHand = makeHandPos('leftHand');
    const rHand = makeHandPos('rightHand');
    const head = wb.head ?? DEFAULT_WORLD_BONE;
    const body = wb.body ?? DEFAULT_WORLD_BONE;
    return {
      body: { x: body.x * f, y: body.y - 48, label: 'Badan (Geser / Lompat)' },
      head: { x: (head.x - Math.sin(head.rotation) * 92) * f, y: head.y - Math.cos(head.rotation) * 92, label: 'Kepala (Tengok / Miring)' },
      leftHand: { x: lHand.x, y: lHand.y, label: 'Tangan (Tuding)' },
      rightHand: { x: rHand.x, y: rHand.y, label: 'Tangan (Tuding)' },
    };
  }

  private findWayangHandleAt(localX: number, localY: number): WayangHandleId | null {
    if (this.state.character.sourceType === 'flat-png' || !this.worldBones) return null;
    if (this.state.cameraView === 'side' && this.state.character.sideImageDataUrl) return null;
    const handles = this.getWayangHandles(this.worldBones);
    const order: WayangHandleId[] = ['leftHand', 'rightHand', 'head', 'body'];
    // Generous grab radius in screen-normalized pixels so handles are effortless to catch
    const radius = Math.max(
      34,
      40 / (Math.max(0.55, this.viewZoom) * Math.max(0.45, this.state.transform.scale))
    );
    let bestId: WayangHandleId | null = null;
    let bestDist = radius;
    for (const id of order) {
      const p = handles[id];
      const d = Math.hypot(localX - p.x, localY - p.y);
      if (d <= bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    return bestId;
  }

  private findJointAtPoint(localX: number, localY: number): BoneId | null {
    if (this.state.character.sourceType === 'flat-png' || !this.worldBones) return null;
    if (this.state.cameraView === 'side' && Boolean(this.state.character.sideImageDataUrl)) {
      return null;
    }
    const f = this.smoothedFacing * this.smoothedSideCompression;
    const hitRadius = Math.max(14, 18 / (this.viewZoom * Math.max(0.5, this.state.transform.scale)));
    let bestId: BoneId | null = null;
    let bestDist = hitRadius;
    for (const bone of this.state.character.rig.bones) {
      if (!bone.visible) continue;
      const wb = this.worldBones[bone.id];
      if (!wb) continue;
      const dist = Math.hypot(localX - wb.x * f, localY - wb.y);
      if (dist <= bestDist) {
        bestDist = dist;
        bestId = bone.id;
      }
    }
    return bestId;
  }

  private findPropAtWorld(wx: number, wy: number): StageProp | null {
    const ordered = [
      ...this.state.props.filter((p) => p.layer === 'front').reverse(),
      ...this.state.props.filter((p) => p.layer === 'back').reverse(),
    ];
    for (const p of ordered) {
      const entry = this.propContainers.get(p.id);
      if (!entry || entry.container.children.length <= 1) continue;
      const b = entry.container.getLocalBounds();
      if (!Number.isFinite(b.x) || !Number.isFinite(b.width) || b.width <= 0 || b.height <= 0) {
        continue;
      }
      const rot = -degToRad(Number.isFinite(p.rotation) ? p.rotation : 0);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const relX = wx - p.x;
      const relY = wy - p.y;
      const invS = 1 / Math.max(0.05, Number.isFinite(p.scale) ? p.scale : 1);
      const lx = (relX * cos - relY * sin) * invS * (p.flipX ? -1 : 1);
      const ly = (relX * sin + relY * cos) * invS;
      if (lx >= b.x - 10 && lx <= b.x + b.width + 10 && ly >= b.y - 10 && ly <= b.y + b.height + 10) {
        return p;
      }
    }
    return null;
  }

  private isInsideCharacterBounds(localX: number, localY: number): boolean {
    if (this.state.character.sourceType === 'flat-png') {
      return Math.abs(localX) <= 145 && localY >= -290 && localY <= 180;
    }
    return Math.abs(localX) <= 140 && localY >= -270 && localY <= 190;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.initialized) return;
    const isPanButton = e.button === 1 || e.button === 2 || this.spacePanHeld;
    this.dragStartPointer = { x: e.clientX, y: e.clientY };

    if (isPanButton) {
      this.dragMode = 'pan';
      this.dragStartPan = { x: this.userPanX, y: this.userPanY };
      this.app.canvas.style.cursor = 'grabbing';
      return;
    }

    const world = this.screenToWorld(e.clientX, e.clientY);
    const local = this.screenToCharLocal(e.clientX, e.clientY);

    // 1. Check Wayang handles first in Wayang mode (only when manual dots are visible)
    if (!this.state.stageEmpty && this.state.controlMode === 'wayang' && this.state.options.showBones) {
      const hitW = this.findWayangHandleAt(local.x, local.y);
      if (hitW) {
        this.timelinePreviewActive = false;
        this.callbacks.onInteractionStart?.();
        this.callbacks.onSelectProp(null);
        this.callbacks.onSelectCharacter(true);
        if (hitW === 'body') {
          this.dragMode = 'move-char';
          this.dragStartTransform = { ...this.state.transform };
          this.app.canvas.style.cursor = 'grabbing';
        } else if (hitW === 'head') {
          this.dragMode = 'wayang-head';
          this.dragBoneId = 'head';
          this.dragStartBoneDeg = this.state.pose.head;
          this.callbacks.onSelectBone('head');
          this.app.canvas.style.cursor = 'grabbing';
        } else {
          this.dragMode = 'wayang-hand';
          this.dragWayangSide = hitW === 'leftHand' ? 'left' : 'right';
          this.callbacks.onSelectBone(
            this.dragWayangSide === 'left' ? 'leftUpperArm' : 'rightUpperArm'
          );
          this.app.canvas.style.cursor = 'grabbing';
        }
        return;
      }
    } else if (!this.state.stageEmpty && this.state.options.showBones) {
      // Detail 14-bone mode
      const hitJoint = this.findJointAtPoint(local.x, local.y);
      if (hitJoint && this.worldBones) {
        this.timelinePreviewActive = false;
        this.callbacks.onInteractionStart?.();
        this.callbacks.onSelectProp(null);
        this.dragMode = 'rotate-bone';
        this.dragBoneId = hitJoint;
        this.dragStartBoneDeg = this.state.pose[hitJoint];
        const wb = this.worldBones[hitJoint] ?? DEFAULT_WORLD_BONE;
        const flip = this.smoothedFacing * this.smoothedSideCompression;
        const px = wb.x * flip;
        const py = wb.y;
        this.dragStartPointerAngleRad = Math.atan2(local.y - py, local.x - px);
        this.callbacks.onSelectCharacter(true);
        this.callbacks.onSelectBone(hitJoint);
        this.app.canvas.style.cursor = 'grabbing';
        return;
      }
    }

    // 2. Check dragging front props
    const maybeProp = this.findPropAtWorld(world.x, world.y);
    if (maybeProp && maybeProp.layer === 'front') {
      this.callbacks.onInteractionStart?.();
      this.dragMode = 'move-prop';
      this.dragPropId = maybeProp.id;
      this.dragStartPropPos = { x: maybeProp.x, y: maybeProp.y };
      this.callbacks.onSelectProp(maybeProp.id);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 3. Check dragging active character body directly
    if (!this.state.stageEmpty && this.isInsideCharacterBounds(local.x, local.y)) {
      this.timelinePreviewActive = false;
      this.callbacks.onInteractionStart?.();
      this.callbacks.onSelectProp(null);
      this.dragMode = 'move-char';
      this.dragStartTransform = { ...this.state.transform };
      this.callbacks.onSelectCharacter(true);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 3b. Check clicking another character on stage -> immediately select & drag it!
    const clickedOther = this.findExtraActorAtWorld(world.x, world.y);
    if (clickedOther) {
      this.timelinePreviewActive = false;
      this.callbacks.onInteractionStart?.();
      this.callbacks.onSelectProp(null);
      this.callbacks.onSelectActor(clickedOther.instanceId);
      this.dragMode = 'move-char';
      this.dragStartTransform = { ...clickedOther.transform };
      this.callbacks.onSelectCharacter(true);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 4. Check dragging back props
    const hitProp = this.findPropAtWorld(world.x, world.y);
    if (hitProp) {
      this.callbacks.onInteractionStart?.();
      this.dragMode = 'move-prop';
      this.dragPropId = hitProp.id;
      this.dragStartPropPos = { x: hitProp.x, y: hitProp.y };
      this.callbacks.onSelectProp(hitProp.id);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 5. Empty stage click: pan camera gently
    this.callbacks.onSelectProp(null);
    this.callbacks.onSelectBone(null);
    this.dragMode = 'pan';
    this.dragStartPan = { x: this.userPanX, y: this.userPanY };
    this.app.canvas.style.cursor = 'grabbing';
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.initialized) return;

    if (this.dragMode === 'none') {
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      if (this.state.controlMode === 'wayang') {
        const hw = this.state.options.showBones
          ? this.findWayangHandleAt(local.x, local.y)
          : null;
        this.hoveredWayang = hw;
        this.hoveredBoneId = null;
        this.app.canvas.style.cursor = hw
          ? 'grab'
          : this.isInsideCharacterBounds(local.x, local.y)
          ? 'move'
          : this.spacePanHeld
          ? 'grab'
          : 'default';
      } else {
        this.hoveredWayang = null;
        const hit = this.state.options.showBones
          ? this.findJointAtPoint(local.x, local.y)
          : null;
        this.hoveredBoneId = hit;
        this.app.canvas.style.cursor = hit
          ? 'pointer'
          : this.isInsideCharacterBounds(local.x, local.y)
          ? 'move'
          : 'default';
      }
      return;
    }

    if (this.dragMode === 'pan') {
      this.userPanX = this.dragStartPan.x + (e.clientX - this.dragStartPointer.x) / this.baseScale;
      this.userPanY = this.dragStartPan.y + (e.clientY - this.dragStartPointer.y) / this.baseScale;
      return;
    }

    if (this.dragMode === 'move-prop' && this.dragPropId) {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.2, this.viewZoom);
      const dy = (e.clientY - this.dragStartPointer.y) / Math.max(0.2, this.viewZoom);
      this.callbacks.onMoveProp(
        this.dragPropId,
        Math.round(this.dragStartPropPos.x + dx),
        Math.round(this.dragStartPropPos.y + dy),
        false
      );
      return;
    }

    if (this.dragMode === 'move-char') {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.2, this.viewZoom);
      const dy = (e.clientY - this.dragStartPointer.y) / Math.max(0.2, this.viewZoom);
      const nextX = Math.max(-1250, Math.min(1250, Math.round(this.dragStartTransform.x + dx)));
      const nextY = Math.max(-240, Math.min(180, Math.round(this.dragStartTransform.y + dy)));

      const nextTransform: RootTransform = {
        ...this.dragStartTransform,
        x: nextX,
        y: nextY,
      };
      this.state = { ...this.state, transform: nextTransform };
      this.callbacks.onTransformChange(nextTransform, false);
      return;
    }

    if (this.dragMode === 'wayang-head') {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.5, this.viewZoom);
      const deltaDeg = dx * 0.72 * this.smoothedFacing;
      const clamped = Number(
        clampBoneAngle(
          this.state.character.rig.bones,
          'head',
          this.dragStartBoneDeg + deltaDeg
        ).toFixed(1)
      );
      const nextPose = { ...this.state.pose, head: clamped };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, 'head', false);
      return;
    }

    if (this.dragMode === 'wayang-hand' && this.worldBones) {
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      const flip = this.smoothedFacing * this.smoothedSideCompression;
      const targetX = local.x / (Math.abs(flip) < 0.15 ? 1 : flip);
      const targetY = local.y;

      const isLeft = this.dragWayangSide === 'left';
      const upperId: BoneId = isLeft ? 'leftUpperArm' : 'rightUpperArm';
      const foreId: BoneId = isLeft ? 'leftForearm' : 'rightForearm';
      const handId: BoneId = isLeft ? 'leftHand' : 'rightHand';
      const shoulder = this.worldBones[upperId] ?? DEFAULT_WORLD_BONE;
      const bones = this.state.character.rig.bones;
      const upperBone = bones.find((b) => b.id === upperId);
      const foreBone = bones.find((b) => b.id === foreId);
      const handBone = bones.find((b) => b.id === handId);
      const bodyWb = this.worldBones.body ?? DEFAULT_WORLD_BONE;

      const upperLen = foreBone
        ? Math.hypot(foreBone.restX, foreBone.restY)
        : upperBone?.length ?? 62;
      const foreLen = handBone
        ? Math.hypot(handBone.restX, handBone.restY) + 14
        : (foreBone?.length ?? 54) + 14;
      const upperRestAngleRad = foreBone
        ? Math.atan2(-foreBone.restX, foreBone.restY)
        : 0;
      const foreRestAngleRad = handBone
        ? Math.atan2(-handBone.restX, handBone.restY)
        : 0;

      const ik = solveTwoBoneArmIK(
        shoulder.x,
        shoulder.y,
        targetX,
        targetY,
        upperLen,
        foreLen,
        bodyWb.rotation,
        isLeft ? 1 : -1,
        upperRestAngleRad,
        foreRestAngleRad
      );

      const upperClamped = clampBoneAngle(bones, upperId, ik.upperDeg);
      const foreClamped = clampBoneAngle(bones, foreId, ik.lowerDeg);

      const nextPose = {
        ...this.state.pose,
        [upperId]: Number(upperClamped.toFixed(1)),
        [foreId]: Number(foreClamped.toFixed(1)),
      };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, upperId, false);
      return;
    }

    if (this.dragMode === 'rotate-bone' && this.dragBoneId && this.worldBones) {
      const bone = this.state.character.rig.bones.find((b) => b.id === this.dragBoneId);
      if (!bone) return;
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      const wb = this.worldBones[bone.id] ?? DEFAULT_WORLD_BONE;
      const flip = this.smoothedFacing * this.smoothedSideCompression;
      const curAngle = Math.atan2(local.y - wb.y, local.x - wb.x * flip);
      let deltaRad = curAngle - this.dragStartPointerAngleRad;
      while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
      while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
      const sign = flip >= 0 ? 1 : -1;
      const deltaDeg = (deltaRad * 180) / Math.PI * sign;
      const clamped = Number(
        clampBoneAngle(
          this.state.character.rig.bones,
          bone.id,
          this.dragStartBoneDeg + deltaDeg
        ).toFixed(1)
      );
      const nextPose = { ...this.state.pose, [bone.id]: clamped };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, bone.id, false);
    }
  };

  private handlePointerUp = (): void => {
    if (this.dragMode === 'move-char') {
      this.callbacks.onTransformChange({ ...this.state.transform }, true, true);
    } else if (this.dragMode === 'wayang-head') {
      this.callbacks.onPoseChange({ ...this.state.pose }, 'head', true, true);
    } else if (this.dragMode === 'wayang-hand') {
      const id = this.dragWayangSide === 'left' ? 'leftUpperArm' : 'rightUpperArm';
      this.callbacks.onPoseChange({ ...this.state.pose }, id, true, true);
    } else if (this.dragMode === 'rotate-bone' && this.dragBoneId) {
      this.callbacks.onPoseChange({ ...this.state.pose }, this.dragBoneId, true, true);
    } else if (this.dragMode === 'move-prop' && this.dragPropId) {
      const p = this.state.props.find((item) => item.id === this.dragPropId);
      if (p) this.callbacks.onMoveProp(p.id, p.x, p.y, true, true);
    }
    this.dragMode = 'none';
    this.dragBoneId = null;
    this.dragPropId = null;
    if (this.initialized) {
      this.app.canvas.style.cursor = 'default';
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    this.setZoom(this.userZoomOffset * factor);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'Space' &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLTextAreaElement)
    ) {
      this.spacePanHeld = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') this.spacePanHeld = false;
  };

  private updateSpeechBubble(headWorldX: number, headWorldY: number, scale: number): void {
    const text = this.state.speechText.trim();
    if (!this.state.showSpeechBubble || !text || !this.speechBubbleText) {
      this.speechBubbleLayer.visible = false;
      return;
    }

    this.speechBubbleLayer.visible = true;
    const isPortrait = this.viewportH > this.viewportW;
    this.speechBubbleText.style.wordWrapWidth = isPortrait ? 200 : 235;
    this.speechBubbleText.text = text;
    this.speechBubbleText.anchor.set(0.5);

    const padX = 18;
    const padY = 12;
    const bw = Math.max(84, this.speechBubbleText.width + padX * 2);
    const bh = Math.max(44, this.speechBubbleText.height + padY * 2);
    const bubbleStyle = detectComicBubbleStyle(text, this.state.expression);
    this.placeScreenSpaceBubble(
      this.speechBubbleLayer,
      this.speechBubbleBg,
      headWorldX,
      headWorldY,
      scale,
      this.smoothedFacing,
      bw,
      bh,
      bubbleStyle,
      3,
      true,
      this.state.activeActorId
    );
  }

  private onTick = (): void => {
    if (this.destroyed || !this.initialized) return;
    const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000);
    this.elapsedTime += dt;

    if (this.state.options.showFps && this.callbacks.onFpsSample) {
      this.fpsFrameCount += 1;
      const elapsedFps = this.elapsedTime - this.fpsLastEmitTime;
      if (elapsedFps >= 0.5) {
        const fps = Math.round(this.fpsFrameCount / Math.max(0.001, elapsedFps));
        this.callbacks.onFpsSample(Math.max(1, Math.min(240, fps)));
        this.fpsFrameCount = 0;
        this.fpsLastEmitTime = this.elapsedTime;
      }
    }

    let activeExpression = this.state.expression;
    let activeMovement = this.state.movement;
    let activeCamera = this.state.cameraView;
    let targetFacing = this.state.facing;
    let targetPose = this.state.pose;
    let baseTransform = this.state.transform;

    // Advance playhead during playback
    if (this.state.isPlaying) {
      let nextTime = this.state.playheadTime + dt;
      let wrapped = false;
      if (nextTime >= this.state.timeline.duration) {
        if (this.state.timeline.loop) {
          nextTime = nextTime % Math.max(0.1, this.state.timeline.duration);
          wrapped = true;
        } else {
          nextTime = this.state.timeline.duration;
        }
      }
      this.state = { ...this.state, playheadTime: nextTime };

      if (this.elapsedTime - this.lastTickEmit > 0.04) {
        this.lastTickEmit = this.elapsedTime;
        this.callbacks.onTimeTick(nextTime, wrapped);
      }
    }

    // Apply timeline keyframes only during playback or scrubbing (never during live recording or manual posing!)
    if (
      !this.state.isRecording &&
      this.state.timeline.keyframes.length > 0 &&
      this.dragMode === 'none' &&
      (this.state.isPlaying || this.timelinePreviewActive)
    ) {
      const sampled = evaluateTimeline(
        this.state.timeline,
        this.state.playheadTime,
        this.state.activeActorId,
        true
      );
      if (sampled.root) baseTransform = sampled.root;
      if (Object.keys(sampled.pose).length > 0) {
        targetPose = { ...targetPose, ...sampled.pose };
      }
      if (sampled.expression) activeExpression = sampled.expression;
      if (sampled.movement) activeMovement = sampled.movement;
      if (sampled.cameraView) activeCamera = sampled.cameraView;
      if (sampled.facing) targetFacing = sampled.facing;
    }

    // Track facing target change for volumetric 2.5D turnaround (applied right before root & visualFlip)
    if (targetFacing !== this.mainLastTargetFacing) {
      this.mainFacingAnim = {
        from: this.smoothedFacing >= 0 ? 1 : -1,
        to: targetFacing,
        startTime: this.elapsedTime,
        duration: 0.28,
        easing: 'linear',
      };
      this.mainLastTargetFacing = targetFacing;
    }

    const isStarterMain = this.state.character.sourceType === 'starter-vector-rig';
    const targetSideComp =
      !isStarterMain &&
      activeCamera === 'side' &&
      !this.state.character.sideImageDataUrl
        ? 0.86
        : 1;
    this.smoothedSideCompression = dampValue(
      this.smoothedSideCompression,
      targetSideComp,
      10,
      dt
    );

    // Feed horizontal movement into automatic Wayang walking legs for ALL input methods
    // (mouse drag, on-screen buttons, and keyboard WASD/Arrow keys!)
    const moveDeltaX = baseTransform.x - this.lastObservedCharX;
    this.lastObservedCharX = baseTransform.x;
    if (Math.abs(moveDeltaX) > 0.25 && Math.abs(moveDeltaX) < 120) {
      this.autoWalkPhase += moveDeltaX * 0.085;
      this.autoWalkEnergy = Math.min(1, this.autoWalkEnergy + Math.abs(moveDeltaX) * 0.09);
    }
    const moveDeltaY = baseTransform.y - this.lastObservedCharY;
    this.lastObservedCharY = baseTransform.y;
    if (moveDeltaY < -0.5 || baseTransform.y < -12) {
      const lift = Math.max(0, Math.min(1, (-10 - baseTransform.y) / 90));
      this.verticalLiftEnergy = dampValue(this.verticalLiftEnergy, lift, 12, dt);
    } else {
      this.verticalLiftEnergy = dampValue(this.verticalLiftEnergy, 0, 8, dt);
    }

    // Decay Wayang auto-walk energy when stopping
    this.autoWalkEnergy = dampValue(this.autoWalkEnergy, 0, 5.5, dt);

    // Procedural movement cycle
    if (activeMovement !== 'stop') {
      this.motionPhase += dt * this.state.movementSpeed;
    }
    const mainMetaEarly = isStarterMain
      ? getBuiltinMeta(this.state.character.id, this.state.character.rig.id)
      : undefined;
    const mainGhostMode = getGhostLocomotionMode(mainMetaEarly?.style ?? this.state.character.id);
    const mainGhostDelta: GhostMotionDelta | null =
      mainGhostMode === 'hop'
        ? evaluatePocongHop(this.motionPhase, activeMovement, this.autoWalkEnergy)
        : mainGhostMode === 'float'
        ? evaluateKuntilanakFloat(this.motionPhase, activeMovement, this.autoWalkEnergy)
        : null;

    const motion = evaluateMovement(activeMovement, this.motionPhase);
    if (mainGhostMode !== null) {
      // Suppress walking leg swings & normal bob on hopping Pocong / floating Kuntilanak
      motion.rootOffsetY = 0;
      motion.rootTiltDeg = 0;
      motion.squashX = 1;
      motion.squashY = 1;
      motion.poseOffset.leftThigh = 0;
      motion.poseOffset.rightThigh = 0;
      motion.poseOffset.leftShin = 0;
      motion.poseOffset.rightShin = 0;
      motion.poseOffset.leftFoot = 0;
      motion.poseOffset.rightFoot = 0;
      if (mainGhostMode === 'hop') {
        motion.poseOffset.leftUpperArm = 0;
        motion.poseOffset.rightUpperArm = 0;
        motion.poseOffset.leftForearm = 0;
        motion.poseOffset.rightForearm = 0;
      }
    }
    // Keep manually posed arms steady instead of fighting idle/breathing sway
    if (activeMovement === 'idle') {
      if (Math.abs(targetPose.leftUpperArm) > 10 || Math.abs(targetPose.leftForearm) > 10) {
        motion.poseOffset.leftUpperArm = 0;
        motion.poseOffset.leftForearm = 0;
        motion.poseOffset.leftHand = 0;
      }
      if (Math.abs(targetPose.rightUpperArm) > 10 || Math.abs(targetPose.rightForearm) > 10) {
        motion.poseOffset.rightUpperArm = 0;
        motion.poseOffset.rightForearm = 0;
        motion.poseOffset.rightHand = 0;
      }
    }
    const combinedTarget = combinePoses(targetPose, motion.poseOffset);

    // Talk micro-animations (soft vertical bounce, head tilt, & expressive hand gestures)
    const isMainSpeaking =
      Boolean(this.state.isTalking) || activeExpression === 'talking';
    const talkMicro = isMainSpeaking
      ? evaluateTalkMicroMotion(
          this.elapsedTime,
          undefined,
          activeExpression,
          0,
          this.mainActiveView
        )
      : null;
    if (talkMicro) {
      combinedTarget.head += talkMicro.headTiltDeg;
      const mainHasHoldOrRide = Boolean(
        this.state.activeActorId &&
          this.state.props.some(
            (p) =>
              p.attachedToActorId === this.state.activeActorId &&
              (p.attachMode === 'hold' || p.attachMode === 'ride')
          )
      );
      applyTalkArmGestures(
        combinedTarget,
        targetPose,
        motion.poseOffset,
        activeMovement,
        talkMicro.armPose,
        mainHasHoldOrRide
      );
    }

    // Wayang automatic walking legs when moving via mouse, buttons, or keyboard! (Skip for ghosts)
    if (this.autoWalkEnergy > 0.04 && mainGhostMode === null) {
      const sw = Math.sin(this.autoWalkPhase) * this.autoWalkEnergy;
      combinedTarget.leftThigh += sw * 30;
      combinedTarget.rightThigh -= sw * 30;
      combinedTarget.leftShin += Math.max(0, -Math.cos(this.autoWalkPhase)) * 22 * this.autoWalkEnergy;
      combinedTarget.rightShin += Math.max(0, Math.cos(this.autoWalkPhase)) * 22 * this.autoWalkEnergy;
    }
    // If lifted above normal floor line (y < -10), automatically tuck knees for joyful jump!
    if (this.verticalLiftEnergy > 0.04) {
      const lift = this.verticalLiftEnergy;
      combinedTarget.leftThigh -= lift * 24;
      combinedTarget.leftShin += lift * 38;
      combinedTarget.rightThigh += lift * 16;
      combinedTarget.rightShin += lift * 28;
    }

    // Subtle side-view head turn hint (only for non-starter rigs without true side artwork)
    if (
      activeCamera === 'side' &&
      !this.state.character.sideImageDataUrl &&
      !isStarterMain
    ) {
      combinedTarget.body += 4;
      combinedTarget.head += 6;
    }

    const isDraggingBone =
      this.dragMode === 'rotate-bone' ||
      this.dragMode === 'wayang-hand' ||
      this.dragMode === 'wayang-head';
    const mainIsDraggingLeg =
      this.dragMode === 'rotate-bone' &&
      (this.dragBoneId === 'leftThigh' ||
        this.dragBoneId === 'leftShin' ||
        this.dragBoneId === 'leftFoot' ||
        this.dragBoneId === 'rightThigh' ||
        this.dragBoneId === 'rightShin' ||
        this.dragBoneId === 'rightFoot');
    const skipMainFootStabilize =
      mainGhostMode !== null ||
      mainIsDraggingLeg ||
      this.autoWalkEnergy > 0.04 ||
      this.verticalLiftEnergy > 0.04;

    // Organic secondary counter-balance & living micro-sway (skipped when paused with 'stop')
    if (activeMovement !== 'stop') {
      applyOrganicCounterBalance(combinedTarget, targetPose, isDraggingBone ? 0.65 : 1);
      applyLivingMicroSway(
        combinedTarget,
        this.elapsedTime,
        0,
        isDraggingBone ? 0.16 : activeMovement === 'idle' ? 1 : 0.45
      );
    }

    const mainBones = this.state.character.rig.bones;
    stabilizeStandingFeetPose(
      combinedTarget,
      activeMovement,
      targetPose,
      mainBones,
      isStarterMain && this.mainActiveView === 'side' ? SIDE_PROFILE_BONE_OFFSETS : undefined,
      skipMainFootStabilize
    );

    if (isDraggingBone) {
      this.mainPoseTransition = null;
      // Snappy spring-damper while dragging so cursor feels direct yet trailing joints stay silky
      this.smoothedPose = stepPoseSpring(
        this.smoothedPose,
        this.mainPoseVelocity,
        combinedTarget,
        dt,
        2.35,
        1.38
      );
    } else if (this.mainPoseTransition) {
      const rawT =
        (this.elapsedTime - this.mainPoseTransition.startTime) /
        Math.max(0.08, this.mainPoseTransition.duration);
      if (rawT >= 1) {
        this.mainPoseTransition = null;
        this.smoothedPose = stepPoseSpring(
          this.smoothedPose,
          this.mainPoseVelocity,
          combinedTarget,
          dt,
          1,
          1
        );
      } else {
        const eased = applyEasing(rawT, this.mainPoseTransition.easing);
        const nextPose = createZeroPose();
        const invDt = dt > 0.0001 ? 1 / Math.max(dt, 1 / 120) : 0;
        for (const id of BONE_IDS) {
          const fromVal = this.mainPoseTransition.from[id] ?? 0;
          const toVal = combinedTarget[id] ?? 0;
          const val = fromVal + (toVal - fromVal) * eased;
          nextPose[id] = val;
          // Track velocity so ending the transition hands off seamlessly into spring physics
          const impliedVel = (val - this.smoothedPose[id]) * invDt;
          this.mainPoseVelocity[id] = Math.max(-520, Math.min(520, impliedVel * 0.45));
        }
        this.smoothedPose = nextPose;
      }
    } else {
      this.smoothedPose = stepPoseSpring(
        this.smoothedPose,
        this.mainPoseVelocity,
        combinedTarget,
        dt,
        1,
        1
      );
    }

    const charPosX = baseTransform.x + motion.rootOffsetX;
    const charPosY =
      baseTransform.y + motion.rootOffsetY + (talkMicro ? talkMicro.bounceY : 0);

    // Velocity-driven volume-preserving squash & stretch + gentle inertial lean
    let rootVx = 0;
    let rootVy = 0;
    if (dt > 0.0001) {
      const rawVx = (charPosX - this.prevRootWorldX) / dt;
      const rawVy = (charPosY - this.prevRootWorldY) / dt;
      if (Math.abs(rawVx) < 2200) rootVx = rawVx;
      if (Math.abs(rawVy) < 2200) rootVy = rawVy;
    }
    this.prevRootWorldX = charPosX;
    this.prevRootWorldY = charPosY;

    const targetDynSquashY = Math.max(
      0.955,
      Math.min(1.05, 1 + Math.abs(rootVy) * 0.000095 - Math.abs(rootVx) * 0.000042)
    );
    const sqStep = stepSpringScalar(
      this.dynSquashY,
      this.dynSquashVel,
      targetDynSquashY,
      180,
      15,
      dt,
      6
    );
    this.dynSquashY = Math.max(0.82, Math.min(1.2, sqStep.value));
    this.dynSquashVel = sqStep.velocity;
    const dynSquashX = 1 / this.dynSquashY;

    const targetLean = Math.max(-4.5, Math.min(4.5, rootVx * 0.006));
    this.dynLeanDeg = dampValue(this.dynLeanDeg, targetLean, 9, dt);

    const mainMeta = isStarterMain
      ? getBuiltinMeta(this.state.character.id, this.state.character.rig.id)
      : undefined;
    const mainHeightScale =
      mainMeta?.species === 'human'
        ? (getPostureMetrics(mainMeta.posture).heightScale ?? 1)
        : 1;

    // Compute desired base profile (front vs side) & volumetric turnaround (never flattens to 0 width)
    let desiredBaseView: CharacterViewProfile = 'front';
    if (isStarterMain) {
      const wantsSideNow =
        (activeCamera === 'side' && !this.state.character.sideImageDataUrl) ||
        SIDE_PROFILE_MOVEMENTS.has(activeMovement) ||
        this.autoWalkEnergy > 0.16;
      if (wantsSideNow) {
        this.mainSideHoldTimer =
          activeCamera === 'side' || SIDE_PROFILE_MOVEMENTS.has(activeMovement) ? 0.25 : 0.48;
      } else {
        this.mainSideHoldTimer = Math.max(0, this.mainSideHoldTimer - dt);
      }
      desiredBaseView = wantsSideNow || this.mainSideHoldTimer > 0 ? 'side' : 'front';
    }

    let facingTurnWidth = 1;
    let facingTurnBounceY = 0;
    let facingTurnSquashY = 1;
    let facingTransientView: CharacterViewProfile | null = null;
    if (this.mainFacingAnim) {
      const rawT =
        (this.elapsedTime - this.mainFacingAnim.startTime) /
        Math.max(0.05, this.mainFacingAnim.duration);
      const turn = evaluateFacingTurn(
        this.mainFacingAnim.from,
        this.mainFacingAnim.to,
        rawT,
        isStarterMain,
        desiredBaseView
      );
      this.smoothedFacing = turn.facingSign;
      facingTurnWidth = turn.widthScale;
      facingTurnBounceY = turn.bounceY;
      facingTurnSquashY = turn.squashY;
      facingTransientView = turn.transientView;
      if (turn.done) {
        this.mainFacingAnim = null;
      }
    } else {
      this.smoothedFacing = targetFacing >= 0 ? 1 : -1;
    }

    // Automatic true 2D side-profile turnaround during side camera, directional actions, or horizontal walk
    let mainTurnScaleX = 1;
    let mainSwapBounceY = 0;
    if (isStarterMain) {
      const desiredView: CharacterViewProfile = facingTransientView ?? desiredBaseView;

      if (facingTransientView !== null) {
        this.mainTurnAnim = null;
        if (this.mainActiveView !== desiredView) {
          this.mainActiveView = desiredView;
          applyViewLayerDepth(
            this.mainSeamlessLimbs,
            this.partContainers,
            this.mainFrontGraphics,
            this.mainSideGraphics,
            this.state.character.rig.bones,
            this.mainActiveView,
            this.state.character.id,
            this.state.character.rig.id
          );
        }
      } else {
        if (desiredView !== this.mainActiveView && !this.mainTurnAnim) {
          this.mainTurnAnim = {
            startTime: this.elapsedTime,
            targetView: desiredView,
            swapped: false,
          };
        }
        if (this.mainTurnAnim) {
          const u = Math.min(1, (this.elapsedTime - this.mainTurnAnim.startTime) / 0.18);
          if (u >= 0.5 && !this.mainTurnAnim.swapped) {
            this.mainActiveView = this.mainTurnAnim.targetView;
            this.mainTurnAnim.swapped = true;
            applyViewLayerDepth(
              this.mainSeamlessLimbs,
              this.partContainers,
              this.mainFrontGraphics,
              this.mainSideGraphics,
              this.state.character.rig.bones,
              this.mainActiveView,
              this.state.character.id,
              this.state.character.rig.id
            );
          }
          const swapCurve = evaluateProfileSwapScale(u);
          mainTurnScaleX = swapCurve.widthScale;
          mainSwapBounceY = swapCurve.bounceY;
          if (u >= 1) {
            this.mainTurnAnim = null;
            mainTurnScaleX = 1;
            mainSwapBounceY = 0;
          }
        }
      }
    } else if (this.mainActiveView !== 'front') {
      this.mainActiveView = 'front';
      this.mainTurnAnim = null;
    }

    // Apply 0.1s arm follow-through lagging behind torso movement
    const poseForFk: PoseMap = { ...this.smoothedPose };
    if (isStarterMain && this.mainActiveView === 'side') {
      // In true side profile, both elbows naturally bend forward (< 0) during walks/runs/sneaks
      if (
        !isDraggingBone &&
        (activeMovement === 'walk' ||
          activeMovement === 'run' ||
          activeMovement === 'sneak' ||
          this.autoWalkEnergy > 0.08)
      ) {
        poseForFk.rightForearm = -Math.abs(poseForFk.rightForearm);
        poseForFk.leftForearm = -Math.abs(poseForFk.leftForearm);
      }
      if (activeMovement === 'run') poseForFk.body += 9;
      else if (activeMovement === 'sneak') poseForFk.body += 10;
      else if (activeMovement === 'walk') poseForFk.body += 4;
    }
    const charRootTilt = baseTransform.rotation + motion.rootTiltDeg + (mainGhostDelta ? mainGhostDelta.tiltDeg : 0) + this.dynLeanDeg;
    applyArmFollowThrough(
      poseForFk,
      this.mainBodyHistory,
      this.elapsedTime,
      this.smoothedPose.body,
      charPosX,
      charPosY,
      charRootTilt,
      isDraggingBone
    );

    // Solve FK (with side-profile alignment & symmetrical floor-planted feet stabilization)
    const bones = mainBones;
    const mainBaseOffsets =
      isStarterMain && this.mainActiveView === 'side'
        ? SIDE_PROFILE_BONE_OFFSETS
        : undefined;
    const mainFkOffsets = stabilizeStandingFeetPose(
      poseForFk,
      activeMovement,
      targetPose,
      bones,
      mainBaseOffsets,
      skipMainFootStabilize
    );
    const wbMap = solveForwardKinematics(bones, poseForFk, mainFkOffsets);
    this.worldBones = wbMap;

    const overheadMix = Math.max(0, Math.min(1, this.camOverheadMix));
    const charOverheadYScale = 1 - 0.38 * overheadMix;
    const ghostOffsetY = mainGhostDelta ? mainGhostDelta.offsetY * baseTransform.scale : 0;
    const ghostSqX = mainGhostDelta ? mainGhostDelta.squashX : 1;
    const ghostSqY = mainGhostDelta ? mainGhostDelta.squashY : 1;
    const totalMainScaleY =
      baseTransform.scale *
      mainHeightScale *
      motion.squashY *
      ghostSqY *
      this.dynSquashY *
      facingTurnSquashY *
      charOverheadYScale;
    const mainHasRideOrSit = Boolean(
      this.state.activeActorId &&
        this.state.props.some(
          (p) =>
            p.attachedToActorId === this.state.activeActorId &&
            (p.attachMode === 'ride' || p.attachMode === 'sit')
        )
    );
    const mainFootSpec = getFootGroundingSpec(mainMeta?.species, mainMeta?.style);
    const renderedCharY = computeGroundedRootY({
      baseTransformY: baseTransform.y,
      baseScale: baseTransform.scale,
      heightScale: mainHeightScale,
      totalScaleY: totalMainScaleY,
      movement: this.autoWalkEnergy > 0.04 ? 'walk' : activeMovement,
      rootOffsetY: motion.rootOffsetY,
      ghostOffsetY,
      facingTurnBounceY,
      swapBounceY: mainSwapBounceY,
      talkBounceY: talkMicro ? talkMicro.bounceY : 0,
      isFlatPng: this.state.character.sourceType === 'flat-png',
      isAirborneOrFloor: AIRBORNE_OR_FLOOR_MOVEMENTS.has(activeMovement),
      hasRideOrSitProp: mainHasRideOrSit,
      footSpec: mainFootSpec,
      leftFootWb: wbMap.leftFoot,
      rightFootWb: wbMap.rightFoot,
    });
    this.characterRoot.position.set(charPosX, renderedCharY);
    this.characterRoot.rotation = degToRad(charRootTilt);
    this.characterRoot.scale.set(
      baseTransform.scale * motion.squashX * ghostSqX * dynSquashX,
      totalMainScaleY
    );

    const combinedMainScaleX = Math.max(0.56, facingTurnWidth * mainTurnScaleX);
    // Volumetric horizontal facing flip + side perspective ONLY on visual layer (never flattens to 0)
    this.characterVisualFlip.scale.set(
      this.smoothedFacing * this.smoothedSideCompression * combinedMainScaleX,
      1
    );

    // Update Director Camera smoothly (Front + 2.5D Auto Focus / Side / Face Close-up)
    const headWb = wbMap.head ?? DEFAULT_WORLD_BONE;
    const headWorldX = charPosX + headWb.x * baseTransform.scale * this.smoothedFacing;
    const headWorldY =
      renderedCharY +
      (headWb.y - 52) * baseTransform.scale * mainHeightScale * charOverheadYScale;
    this.lastMainHeadWorldX = headWorldX;
    this.lastMainHeadWorldY = headWorldY;
    this.lastMainActorScale = baseTransform.scale;

    const extraActorList = this.state.extraActors ?? [];
    const actorXs = [charPosX, ...extraActorList.map((a) => a.transform.x)];
    const minActorX = Math.min(...actorXs);
    const maxActorX = Math.max(...actorXs);
    const groupCenterX = (minActorX + maxActorX) * 0.5;
    const halfSpan = (maxActorX - minActorX) * 0.5;

    const fit =
      activeCamera === 'face'
        ? 1
        : Math.max(0.55, Math.min(1, this.designW / 2 / (halfSpan + 140)));

    let targetCamZoom = fit * this.userZoomOffset;
    let targetCamX =
      (!this.state.stageEmpty ? calcSoftPanX(groupCenterX, targetCamZoom, 140) : 0) +
      this.userPanX;
    let targetCamY = this.userPanY;
    let targetOverheadMix = 0;
    let targetHandheldLevel = 0;

    let activeFocusKey = `${activeCamera}:overview`;
    if (activeCamera === 'side') {
      targetCamZoom = 1.24 * fit * this.userZoomOffset;
      targetCamX = calcSoftPanX(charPosX, targetCamZoom, 100) + this.userPanX;
      targetCamY = 22 + this.userPanY;
      activeFocusKey = `side:${this.state.activeActorId ?? 'main'}`;
    } else if (activeCamera === 'top') {
      targetCamZoom = 0.88 * fit * this.userZoomOffset;
      targetCamX =
        (!this.state.stageEmpty ? calcSoftPanX(groupCenterX, targetCamZoom, 140) : 0) +
        this.userPanX;
      targetCamY = -28 + this.userPanY;
      targetOverheadMix = 1;
      activeFocusKey = `top:overview`;
    } else if (activeCamera === 'face') {
      targetCamZoom = 2.28 * this.userZoomOffset;
      targetCamX = -headWorldX * targetCamZoom + this.userPanX;
      targetCamY = -(headWorldY + 12) * targetCamZoom + this.userPanY;
      activeFocusKey = `face:${this.state.activeActorId ?? 'main'}`;
    } else if (this.state.autoCameraFocus !== false && !this.state.stageEmpty) {
      // Cinematic 2.5D Auto Camera: emotional medium close-ups, look-ahead lead room, high-angle chases/crowds, calm two-shots
      const headOffset = headWorldY - renderedCharY;
      const directive = computeAutoCameraDirective({
        designW: this.designW,
        weather: this.state.options.weather,
        userZoomOffset: this.userZoomOffset,
        userPanX: this.userPanX,
        userPanY: this.userPanY,
        actors: [
          {
            id: this.state.activeActorId ?? 'main',
            x: charPosX,
            y: renderedCharY,
            headY: headWorldY,
            facing: this.smoothedFacing >= 0 ? 1 : -1,
            expression: activeExpression,
            movement: activeMovement,
            isSpeaking: isMainSpeaking,
            isMain: true,
            moveSpeedX: rootVx,
          },
          ...extraActorList.map((a) => {
            const exY = this.extraActorVisuals.get(a.instanceId)?.root.position.y ?? a.transform.y;
            return {
              id: a.instanceId,
              x: a.transform.x,
              y: exY,
              headY:
                exY +
                headOffset * (a.transform.scale / Math.max(0.2, baseTransform.scale)),
              facing: a.facing,
              expression: a.expression,
              movement: a.movement,
              isSpeaking: Boolean(a.isTalking) || a.expression === 'talking',
              isMain: false,
              moveSpeedX:
                a.movement === 'walk' ||
                a.movement === 'run' ||
                a.movement === 'ride_moto' ||
                a.movement === 'chase' ||
                a.movement === 'panic_run' ||
                a.movement === 'flee'
                  ? a.facing * 160
                  : 0,
            };
          }),
        ],
      });
      targetCamZoom = directive.targetZoom;
      targetCamX = directive.targetX;
      targetCamY = directive.targetY;
      targetOverheadMix = directive.overheadMix;
      targetHandheldLevel = directive.handheldIntensity;
      activeFocusKey = directive.focusKey;
    }

    if (activeFocusKey !== this.camFocusKey) {
      this.camFocusKey = activeFocusKey;
      this.camFocusFromX = this.camX;
      this.camFocusFromY = this.camY;
      this.camFocusFromZoom = this.camZoom;
      this.camFocusStartTime = this.elapsedTime;
    }

    // Freeze automatic camera follow while actively dragging the character so the cursor stays 1:1
    if (this.dragMode !== 'move-char') {
      const focusT = (this.elapsedTime - this.camFocusStartTime) / 0.65;
      if (focusT < 1) {
        const eased = applyEasing(focusT, 'power2.out');
        this.camZoom =
          this.camFocusFromZoom + (targetCamZoom - this.camFocusFromZoom) * eased;
        this.camX = this.camFocusFromX + (targetCamX - this.camFocusFromX) * eased;
        this.camY = this.camFocusFromY + (targetCamY - this.camFocusFromY) * eased;
      } else {
        this.camZoom = dampValue(this.camZoom, targetCamZoom, 7.5, dt);
        this.camX = dampValue(this.camX, targetCamX, 7.5, dt);
        this.camY = dampValue(this.camY, targetCamY, 7.5, dt);
      }
    }

    // Shot dari naskah menggantikan kamera otomatis
    if (this.shot && this.dragMode !== 'move-char') {
      const headOffset = headWorldY - renderedCharY;
      const actors = [
        { characterId: this.state.character.id, x: charPosX, headY: headWorldY },
        ...(this.state.extraActors ?? []).map((a) => {
          const exY = this.extraActorVisuals.get(a.instanceId)?.root.position.y ?? a.transform.y;
          return {
            characterId: a.characterId,
            x: a.transform.x,
            headY: exY + headOffset * (a.transform.scale / Math.max(0.2, baseTransform.scale)),
          };
        }),
      ];
      const frame = frameShot(
        this.shot,
        actors,
        this.viewportW / this.baseScale,
        this.viewportH / this.baseScale
      );
      if (frame) {
        const t = this.shot.slow ? Math.min(1, (this.elapsedTime - this.shotStart) / 2.5) : 1;
        const e = t * t * (3 - 2 * t);
        const mix = (from: number, to: number) => from + (to - from) * e;
        this.camZoom = mix(this.shotFrom.zoom, frame.zoom * this.userZoomOffset);
        this.camX = mix(this.shotFrom.x, frame.x + this.userPanX);
        this.camY = mix(this.shotFrom.y, frame.y + this.userPanY);
        targetOverheadMix = frame.overheadMix;
      }
    }

    this.camOverheadMix = dampValue(this.camOverheadMix, targetOverheadMix, 6.2, dt);
    this.camHandheldLevel = dampValue(this.camHandheldLevel, targetHandheldLevel, 4.5, dt);

    // Decay cartoon camera juice smoothly
    this.shakePower = dampValue(this.shakePower, 0, 10.5, dt);
    if (this.shakePower < 0.25) this.shakePower = 0;
    this.snapZoomBoost = dampValue(this.snapZoomBoost, 0, 6.5, dt);
    if (this.snapZoomBoost < 0.004) this.snapZoomBoost = 0;

    const lightModeOn = this.state.options.lightMode === true;
    const cartoonFxOn = !lightModeOn && this.state.options.cartoonFx !== false;
    this.cartoonFxLayer.clear();

    if (this.state.stageEmpty) {
      this.actorPrevState.clear();
      const emptyShakeX =
        cartoonFxOn && this.shakePower > 0
          ? Math.sin(this.elapsedTime * 62) * this.shakePower
          : 0;
      const emptyShakeY =
        cartoonFxOn && this.shakePower > 0
          ? Math.cos(this.elapsedTime * 53) * this.shakePower * 0.72
          : 0;
      const emptyZoomBoost = cartoonFxOn ? 1 + this.snapZoomBoost : 1;
      this.characterRoot.visible = false;
      this.characterShadow.visible = false;
      this.speechBubbleLayer.visible = false;
      this.extraActorsLayer.visible = false;
      this.extraShadowsLayer.visible = false;
      this.extraSpeechLayer.visible = false;
      this.characterShadow.clear();
      this.camZoom = dampValue(this.camZoom, this.userZoomOffset, 7.5, dt);
      this.camX = dampValue(this.camX, this.userPanX, 7.5, dt);
      this.camY = dampValue(this.camY, this.userPanY, 7.5, dt);
      this.cameraContainer.position.set(
        this.viewportW * 0.5 + (this.camX + emptyShakeX) * this.baseScale,
        this.viewportH * 0.58 + (this.camY + emptyShakeY) * this.baseScale
      );
      this.cameraContainer.rotation = 0;
      this.cameraContainer.scale.set(this.viewZoom * emptyZoomBoost);
      this.bgSpriteLayer.scale.set(1 + 0.20 * this.camOverheadMix);
      this.bgGraphics.scale.set(1 + 0.18 * this.camOverheadMix);
      const emptyOverheadLift = -140 * this.camOverheadMix;
      const emptyParallaxX = Math.max(-110, Math.min(110, -this.camX * 0.14));
      const emptyParallaxY = Math.max(
        -72 - 140 * this.camOverheadMix,
        Math.min(42, -this.camY * 0.07 + emptyOverheadLift)
      );
      this.bgGraphics.position.set(emptyParallaxX, emptyParallaxY);
      this.bgSpriteLayer.position.set(emptyParallaxX * 0.65, emptyParallaxY * 0.65);
      this.bgAmbient.container.position.set(emptyParallaxX * 0.8, emptyParallaxY * 0.8);
      this.updateOverheadFloorPlane(0, this.camOverheadMix);
      this.bgAmbient.update(dt, !lightModeOn && this.state.options.ambientAnimation !== false);
      this.updateProps25DShadows();
      this.drawOverlayControls(wbMap);
      this.updateComicPops(dt);
      this.updateTransformBursts(dt);
      this.weatherOverlay.setWeather(lightModeOn ? 'cerah' : (this.state.options.weather ?? 'cerah'));
      this.weatherOverlay.update(
        dt,
        this.viewportW,
        this.viewportH,
        this.viewportW * 0.5,
        this.viewportH * 0.52,
        !lightModeOn && this.state.options.sfxEnabled !== false
      );
      this.updateIrisAndTitleCard(dt);
      this.updateSubtitleOverlay();
      return;
    }

    // Prune vanished actors once per frame & track main actor transitions by instanceId
    const mainActorKey = this.state.activeActorId ?? '__main__';
    const liveActorKeys = new Set<string>([
      mainActorKey,
      ...(this.state.extraActors ?? []).map((a) => a.instanceId),
    ]);
    for (const key of this.actorPrevState.keys()) {
      if (!liveActorKeys.has(key)) this.actorPrevState.delete(key);
    }
    this.trackActorImpact(mainActorKey, activeExpression, activeMovement, charPosX, renderedCharY, true);

    const shakeX =
      cartoonFxOn && this.shakePower > 0
        ? Math.sin(this.elapsedTime * 62) * this.shakePower
        : 0;
    const shakeY =
      cartoonFxOn && this.shakePower > 0
        ? Math.cos(this.elapsedTime * 53) * this.shakePower * 0.72
        : 0;
    const zoomBoost = cartoonFxOn ? 1 + this.snapZoomBoost : 1;

    this.characterRoot.visible = true;
    this.characterShadow.visible = true;
    this.extraActorsLayer.visible = true;
    this.extraShadowsLayer.visible = true;
    this.extraSpeechLayer.visible = true;

    const hhActive = !lightModeOn && this.camHandheldLevel > 0.02;
    const hhX = hhActive
      ? (Math.sin(this.elapsedTime * 2.3) + Math.sin(this.elapsedTime * 3.7) * 0.5) *
        2.2 *
        this.camHandheldLevel
      : 0;
    const hhY = hhActive
      ? (Math.cos(this.elapsedTime * 1.9) + Math.cos(this.elapsedTime * 3.1) * 0.5) *
        1.6 *
        this.camHandheldLevel
      : 0;
    const hhRot = hhActive
      ? Math.sin(this.elapsedTime * 1.45) * 0.0032 * this.camHandheldLevel
      : 0;

    this.cameraContainer.position.set(
      this.viewportW * 0.5 + (this.camX + shakeX + hhX) * this.baseScale,
      this.viewportH * 0.58 + (this.camY + shakeY + hhY) * this.baseScale
    );
    this.cameraContainer.rotation = hhRot;
    this.cameraContainer.scale.set(this.viewZoom * zoomBoost);
    const bgOverheadLift = -185 * this.camOverheadMix;
    const bgCoverScale = (1 / Math.min(1, fit)) * (1 + 0.30 * this.camOverheadMix);
    this.bgSpriteLayer.scale.set(bgCoverScale);
    this.bgGraphics.scale.set(1 + 0.28 * this.camOverheadMix);

    // Gentle 2.5D parallax + elevated horizon shift during high-angle ('top')
    const parallaxX = Math.max(-90, Math.min(90, -this.camX * 0.045));
    const parallaxY = Math.max(
      -72 - 185 * this.camOverheadMix,
      Math.min(42, -this.camY * 0.07 + bgOverheadLift)
    );
    this.bgGraphics.position.set(parallaxX, parallaxY);
    this.bgSpriteLayer.position.set(parallaxX * 0.65, parallaxY * 0.65);
    this.bgAmbient.container.position.set(parallaxX * 0.8 + groupCenterX * 0.35, parallaxY * 0.8);
    this.bgAmbient.update(dt, !lightModeOn && this.state.options.ambientAnimation !== false);
    this.updateOverheadFloorPlane(groupCenterX, this.camOverheadMix);

    // Multi-layer 2.5D grounded contact shadow + wide circular floor pool & cast silhouette under high-angle ('top')
    const mainLiftAboveRest = Math.min(
      0,
      baseTransform.y - DEFAULT_TRANSFORM.y + motion.rootOffsetY + ghostOffsetY
    );
    const shadowScale = Math.max(
      0.42,
      (1 - Math.abs(mainLiftAboveRest) / 240) * (mainGhostDelta ? mainGhostDelta.shadowScale : 1)
    );
    const mainShadowAlpha = mainGhostDelta ? mainGhostDelta.shadowAlphaMul : 1;
    this.characterShadow.clear();
    if (this.camOverheadMix > 0.05) {
      this.characterShadow
        .ellipse(
          charPosX + 18 * this.camOverheadMix,
          192 - 42 * this.camOverheadMix,
          96 * baseTransform.scale * shadowScale * (1 + 0.16 * this.camOverheadMix),
          54 * baseTransform.scale * shadowScale * this.camOverheadMix
        )
        .fill({ color: 0x0b0e14, alpha: 0.26 * this.camOverheadMix * mainShadowAlpha });
    }
    this.draw25DContactShadow(
      this.characterShadow,
      charPosX,
      192,
      78 * baseTransform.scale * shadowScale * this.smoothedSideCompression * (1 + 0.18 * this.camOverheadMix),
      13 * baseTransform.scale * shadowScale * (1 + 2.6 * this.camOverheadMix),
      shadowScale * mainShadowAlpha
    );
    if (
      !this.captureCanvas &&
      this.state.options.showBones &&
      (this.state.extraActors?.length ?? 0) > 0 &&
      this.state.characterSelected
    ) {
      this.characterShadow
        .ellipse(
          charPosX,
          192,
          78 * baseTransform.scale * shadowScale,
          17 * baseTransform.scale * shadowScale
        )
        .stroke({ color: 0xe5a035, width: 3, alpha: 0.9 });
    }

    // Apply FK transforms to PixiJS bone containers (+ idle body breathing scaleY)
    const mainBlinkOpen = updateBlinkState(this.mainBlinkState, this.elapsedTime);
    const bodyBreathScaleY =
      activeMovement === 'idle' ? 1 + Math.sin(this.motionPhase * 2.1) * 0.022 : 1;
    const bodyBreathScaleX =
      activeMovement === 'idle' ? 1 - Math.sin(this.motionPhase * 2.1) * 0.011 : 1;
    if (this.state.character.sourceType !== 'flat-png') {
      const headCounterY = (1 + 0.20 * overheadMix) / Math.max(0.45, charOverheadYScale);
      const headScaleX = 1 + 0.24 * overheadMix;
      const bodyWideX = 1 + 0.12 * overheadMix;
      for (const bone of bones) {
        const container = this.partContainers.get(bone.id);
        const wb = wbMap[bone.id];
        if (!container || !wb) continue;
        container.position.set(
          wb.x,
          bone.id === 'head' ? wb.y + 18 * overheadMix : wb.y
        );
        container.rotation = wb.rotation;
        if (bone.id === 'body') {
          container.scale.set(bodyBreathScaleX * bodyWideX, bodyBreathScaleY);
        } else if (bone.id === 'head') {
          container.scale.set(headScaleX, headCounterY);
        } else {
          container.scale.set(1, 1);
        }
      }
      if (this.state.character.sourceType === 'starter-vector-rig') {
        drawSeamlessBuiltinLimbs(
          this.mainSeamlessLimbs,
          wbMap,
          this.state.character.id,
          this.state.character.rig.id,
          this.mainActiveView
        );
      }
      if (
        this.state.character.sourceType === 'starter-vector-rig' ||
        this.state.character.rig.faceOverlay.enabled
      ) {
        drawBuiltinFaceLayers(
          {
            extras: this.faceExtrasGraphics,
            eyes: this.faceEyesGraphics,
            brows: this.faceBrowsGraphics,
            mouth: this.faceMouthGraphics,
          },
          activeExpression,
          this.elapsedTime,
          this.state.character.id,
          this.state.character.rig.id,
          this.state.isTalking,
          mainBlinkOpen,
          this.state.character.sourceType === 'starter-vector-rig'
            ? this.mainActiveView
            : 'front'
        );
      }
    }

    // Update Speech Bubble tracking live head position
    this.updateSpeechBubble(headWorldX, headWorldY, baseTransform.scale);

    // Draw cartoon comedy VFX for main actor
    if (cartoonFxOn) {
      drawActorCartoonFx(this.cartoonFxLayer, {
        x: charPosX,
        y: renderedCharY,
        headX: headWorldX,
        headY: headWorldY,
        scale: baseTransform.scale,
        facing: this.smoothedFacing,
        expression: activeExpression,
        movement: activeMovement,
        time: this.elapsedTime,
      });
    }

    // Update speaker screen position for spotlight tracking
    this.activeSpeakerScreenX =
      this.cameraContainer.position.x + headWorldX * this.cameraContainer.scale.x;
    this.activeSpeakerScreenY =
      this.cameraContainer.position.y + (headWorldY + 45) * this.cameraContainer.scale.y;

    // Update all secondary (non-active) actors on the same stage
    this.updateExtraActors(dt);

    // Follow attached vehicles, seats, and handheld props smoothly every frame
    this.updateAttachedProps(
      charPosX,
      renderedCharY,
      Math.max(0.2, Math.abs(this.characterRoot.scale.y)),
      wbMap
    );

    // Update 2.5D contact shadows under grounded props & moving vehicles
    this.updateProps25DShadows();

    // Update comic pop-ups, weather/spotlight, iris wipe, and title/TAMAT cards
    this.updateComicPops(dt);
    this.updateTransformBursts(dt);
    this.weatherOverlay.setWeather(lightModeOn ? 'cerah' : (this.state.options.weather ?? 'cerah'));
    this.weatherOverlay.update(
      dt,
      this.viewportW,
      this.viewportH,
      this.activeSpeakerScreenX,
      this.activeSpeakerScreenY,
      !lightModeOn && this.state.options.sfxEnabled !== false
    );
    this.updateIrisAndTitleCard(dt);

    // Draw controls overlay (Wayang rods & 4 big handles OR 14 detail bones)
    this.drawOverlayControls(wbMap);

    // Update subtitle overlay (live & exported video)
    this.updateSubtitleOverlay();
  };

  private updateAttachedProps(
    activeX: number,
    activeY: number,
    activeScale: number,
    activeWb: Record<BoneId, WorldBoneTransform>
  ): void {
    const floorY = 192;
    for (const prop of this.state.props) {
      if (!prop.attachedToActorId || !prop.attachMode) continue;
      const entry = this.propContainers.get(prop.id);
      if (!entry) continue;

      let ax = 0;
      let ay = 0;
      let aScale = 1;
      let aFacing = 1;
      let wb: Record<BoneId, WorldBoneTransform> | null = null;
      let isMoving = false;

      if (prop.attachedToActorId === this.state.activeActorId) {
        ax = activeX;
        ay = activeY;
        aScale = activeScale;
        aFacing = this.smoothedFacing >= 0 ? 1 : -1;
        wb = activeWb;
        isMoving = this.autoWalkEnergy > 0.08;
      } else {
        const extra = this.extraActorVisuals.get(prop.attachedToActorId);
        if (!extra) continue;
        ax = extra.root.position.x;
        ay = extra.root.position.y;
        aScale = Math.max(0.2, extra.root.scale.y);
        aFacing = extra.smoothedFacing >= 0 ? 1 : -1;
        wb = extra.worldBones;
        isMoving = extra.autoWalkEnergy > 0.08;
      }

      const meta = getBuiltinPropMeta(prop.builtinId);
      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      const signX = aFacing * (prop.flipX ? -1 : 1);

      if (prop.attachMode === 'ride' || prop.attachMode === 'sit') {
        const seatX = meta?.seatOffset?.x ?? 0;
        const groundOff = meta?.groundOffsetY ?? 40;
        const bounce =
          prop.attachMode === 'ride' && isMoving ? Math.sin(this.elapsedTime * 34) * 1.8 : 0;
        entry.container.position.set(
          ax - seatX * safeScale * aFacing,
          floorY - groundOff * safeScale + bounce
        );
        entry.container.scale.set(safeScale * signX, safeScale);
        entry.container.rotation = degToRad(Number.isFinite(prop.rotation) ? prop.rotation : 0);
      } else if (prop.attachMode === 'hold' && wb) {
        const hand = wb.rightHand ?? wb.leftHand ?? DEFAULT_WORLD_BONE;
        const hx = ax + hand.x * aScale * aFacing;
        const hy = ay + hand.y * aScale;
        const offX = meta?.holdOffset?.x ?? 4;
        const offY = meta?.holdOffset?.y ?? -8;
        const baseRot = degToRad(meta?.holdOffset?.rotDeg ?? 0);
        entry.container.position.set(hx + offX * aScale * aFacing, hy + offY * aScale);
        entry.container.scale.set(safeScale * signX, safeScale);
        entry.container.rotation =
          (hand.rotation * 0.6 + baseRot + degToRad(prop.rotation || 0)) * aFacing;
      }

      // Keep banner/spanduk text readable left-to-right even when character faces left
      const flipText = entry.container.scale.x < 0 ? -1 : 1;
      for (const child of entry.container.children) {
        if (child instanceof Container) {
          for (const nested of child.children) {
            if (nested.label === 'prop-text') {
              nested.scale.x = flipText;
            }
          }
        }
      }
    }
  }

  private updateSubtitleOverlay(): void {
    const text = this.state.activeSubtitle?.trim();
    if (!text || !this.subtitleText) {
      this.subtitleLayer.visible = false;
      return;
    }
    const scale = this.baseScale;
    const isPortrait = this.viewportH > this.viewportW;
    const isCue = /^(♪\s*)?\[.+\]$/.test(text);
    const maxWrap = Math.max(280, this.designW - (isPortrait ? 64 : 160));
    this.subtitleText.style.wordWrapWidth = maxWrap;
    this.subtitleText.style.fontSize = isCue
      ? isPortrait ? 17 : 18
      : isPortrait ? 21 : 23;
    this.subtitleText.style.lineHeight = isCue
      ? isPortrait ? 23 : 24
      : isPortrait ? 28 : 30;
    this.subtitleText.style.fontWeight = isCue ? '600' : '700';
    this.subtitleText.style.fill = isCue ? 0xf6c453 : 0xffffff;
    this.subtitleText.text = text;

    const padX = isCue ? 16 : 20;
    const padY = isCue ? 7 : 10;
    const tw = Math.max(40, this.subtitleText.width);
    const th = Math.max(24, this.subtitleText.height);
    this.subtitleBg.clear();
    this.subtitleBg
      .roundRect(-tw / 2 - padX, -th / 2 - padY, tw + padX * 2, th + padY * 2, 10)
      .fill({ color: isCue ? 0x16140f : 0x0b0e14, alpha: isCue ? 0.8 : 0.82 })
      .stroke({
        color: isCue ? 0xe5a035 : 0xffffff,
        width: isCue ? 1.5 : 1,
        alpha: isCue ? 0.55 : 0.16,
      });

    const bottomMargin = (isPortrait ? 78 : 36) * scale;
    const boxHalfH = (th / 2 + padY) * scale;
    this.subtitleLayer.scale.set(scale);
    this.subtitleLayer.position.set(
      this.viewportW * 0.5,
      Math.max(boxHalfH + 12, this.viewportH - bottomMargin - boxHalfH)
    );
    this.subtitleLayer.visible = true;
  }

  private updateExtraActors(dt: number): void {
    const actors = this.state.extraActors ?? [];
    if (actors.length === 0) return;
    const charById = new Map(this.state.characters.map((c) => [c.id, c]));
    const useTimeline =
      !this.state.isRecording &&
      this.state.timeline.keyframes.length > 0 &&
      (this.state.isPlaying || this.timelinePreviewActive);
    for (const actor of actors) {
      const entry = this.extraActorVisuals.get(actor.instanceId);
      const char = charById.get(actor.characterId);
      if (!entry || !char) continue;

      let actorTransform = actor.transform;
      let actorPose = actor.pose;
      let actorExpression = actor.expression;
      let actorMovement = actor.movement;
      let actorFacing = actor.facing;

      if (useTimeline) {
        const sampled = evaluateTimeline(
          this.state.timeline,
          this.state.playheadTime,
          actor.instanceId,
          false
        );
        if (sampled.root) actorTransform = sampled.root;
        if (Object.keys(sampled.pose).length > 0) {
          actorPose = { ...actorPose, ...sampled.pose };
        }
        if (sampled.expression) actorExpression = sampled.expression;
        if (sampled.movement) actorMovement = sampled.movement;
        if (sampled.facing) actorFacing = sampled.facing;
      }

      if (actorFacing !== entry.lastTargetFacing) {
        entry.facingAnim = {
          from: entry.smoothedFacing >= 0 ? 1 : -1,
          to: actorFacing,
          startTime: this.elapsedTime,
          duration: 0.28,
          easing: 'linear',
        };
        entry.lastTargetFacing = actorFacing;
      }

      const moveDx = actorTransform.x - entry.lastObservedX;
      entry.lastObservedX = actorTransform.x;
      if (Math.abs(moveDx) > 0.25 && Math.abs(moveDx) < 120) {
        entry.autoWalkPhase += moveDx * 0.085;
        entry.autoWalkEnergy = Math.min(1, entry.autoWalkEnergy + Math.abs(moveDx) * 0.09);
      }
      entry.autoWalkEnergy = dampValue(entry.autoWalkEnergy, 0, 5.5, dt);

      if (actorMovement !== 'stop') {
        entry.motionPhase += dt * actor.movementSpeed;
      }
      const extraMetaEarly =
        char.sourceType === 'starter-vector-rig'
          ? getBuiltinMeta(char.id, char.rig.id)
          : undefined;
      const extraGhostMode = getGhostLocomotionMode(extraMetaEarly?.style ?? char.id);
      const extraGhostDelta: GhostMotionDelta | null =
        extraGhostMode === 'hop'
          ? evaluatePocongHop(entry.motionPhase, actorMovement, entry.autoWalkEnergy)
          : extraGhostMode === 'float'
          ? evaluateKuntilanakFloat(entry.motionPhase, actorMovement, entry.autoWalkEnergy)
          : null;

      const motion = evaluateMovement(actorMovement, entry.motionPhase);
      if (extraGhostMode !== null) {
        motion.rootOffsetY = 0;
        motion.rootTiltDeg = 0;
        motion.squashX = 1;
        motion.squashY = 1;
        motion.poseOffset.leftThigh = 0;
        motion.poseOffset.rightThigh = 0;
        motion.poseOffset.leftShin = 0;
        motion.poseOffset.rightShin = 0;
        motion.poseOffset.leftFoot = 0;
        motion.poseOffset.rightFoot = 0;
        if (extraGhostMode === 'hop') {
          motion.poseOffset.leftUpperArm = 0;
          motion.poseOffset.rightUpperArm = 0;
          motion.poseOffset.leftForearm = 0;
          motion.poseOffset.rightForearm = 0;
        }
      }
      const targetPose = combinePoses(actorPose, motion.poseOffset);

      const isExtraSpeaking =
        Boolean(actor.isTalking) || actorExpression === 'talking';
      const extraTalkMicro = isExtraSpeaking
        ? evaluateTalkMicroMotion(
            this.elapsedTime + 0.35,
            undefined,
            actorExpression,
            entry.phaseOffset,
            entry.activeView
          )
        : null;
      if (extraTalkMicro) {
        targetPose.head += extraTalkMicro.headTiltDeg;
        const extraHasHoldOrRide = this.state.props.some(
          (p) =>
            p.attachedToActorId === actor.instanceId &&
            (p.attachMode === 'hold' || p.attachMode === 'ride')
        );
        applyTalkArmGestures(
          targetPose,
          actorPose,
          motion.poseOffset,
          actorMovement,
          extraTalkMicro.armPose,
          extraHasHoldOrRide
        );
      } else if (actorMovement === 'idle' && (this.state.isTalking || this.state.expression === 'talking')) {
        // Subtle attentive listener nod/tilt while someone else speaks
        targetPose.head += Math.sin(this.elapsedTime * 3.1 + entry.phaseOffset) * 3.2;
      }

      if (entry.autoWalkEnergy > 0.04 && extraGhostMode === null) {
        const sw = Math.sin(entry.autoWalkPhase) * entry.autoWalkEnergy;
        targetPose.leftThigh += sw * 28;
        targetPose.rightThigh -= sw * 28;
      }

      const isStarterExtra = char.sourceType === 'starter-vector-rig';
      const skipExtraFootStabilize =
        extraGhostMode !== null || entry.autoWalkEnergy > 0.04;

      if (actorMovement !== 'stop') {
        applyOrganicCounterBalance(targetPose, actorPose, 0.9);
        applyLivingMicroSway(
          targetPose,
          this.elapsedTime,
          entry.phaseOffset,
          actorMovement === 'idle' ? 0.95 : 0.42
        );
      }

      stabilizeStandingFeetPose(
        targetPose,
        actorMovement,
        actorPose,
        char.rig.bones,
        isStarterExtra && entry.activeView === 'side' ? SIDE_PROFILE_BONE_OFFSETS : undefined,
        skipExtraFootStabilize
      );

      if (actorMovement !== entry.lastMovement) {
        entry.poseTransition = {
          from: { ...entry.smoothedPose },
          startTime: this.elapsedTime,
          duration: 0.22,
        };
        entry.lastMovement = actorMovement;
      }

      if (entry.poseTransition) {
        const rawT =
          (this.elapsedTime - entry.poseTransition.startTime) /
          Math.max(0.08, entry.poseTransition.duration);
        if (rawT >= 1) {
          entry.poseTransition = null;
          entry.smoothedPose = stepPoseSpring(
            entry.smoothedPose,
            entry.poseVelocity,
            targetPose,
            dt,
            1,
            1
          );
        } else {
          const eased = applyEasing(rawT, 'smooth');
          const nextPose = createZeroPose();
          const invDt = dt > 0.0001 ? 1 / Math.max(dt, 1 / 120) : 0;
          for (const id of BONE_IDS) {
            const fromVal = entry.poseTransition.from[id] ?? 0;
            const toVal = targetPose[id] ?? 0;
            const val = fromVal + (toVal - fromVal) * eased;
            nextPose[id] = val;
            entry.poseVelocity[id] = Math.max(-420, Math.min(420, (val - entry.smoothedPose[id]) * invDt * 0.4));
          }
          entry.smoothedPose = nextPose;
        }
      } else {
        entry.smoothedPose = stepPoseSpring(
          entry.smoothedPose,
          entry.poseVelocity,
          targetPose,
          dt,
          1,
          1
        );
      }

      const ax = actorTransform.x + motion.rootOffsetX;
      const ay =
        actorTransform.y +
        motion.rootOffsetY +
        (extraTalkMicro ? extraTalkMicro.bounceY : 0);

      let evx = 0;
      let evy = 0;
      if (dt > 0.0001) {
        const rawVx = (ax - entry.prevRootX) / dt;
        const rawVy = (ay - entry.prevRootY) / dt;
        if (Math.abs(rawVx) < 2200) evx = rawVx;
        if (Math.abs(rawVy) < 2200) evy = rawVy;
      }
      entry.prevRootX = ax;
      entry.prevRootY = ay;

      const extraSqTarget = Math.max(
        0.955,
        Math.min(1.05, 1 + Math.abs(evy) * 0.00009 - Math.abs(evx) * 0.00004)
      );
      const extraSq = stepSpringScalar(
        entry.dynSquashY,
        entry.dynSquashVel,
        extraSqTarget,
        175,
        15,
        dt,
        6
      );
      entry.dynSquashY = Math.max(0.82, Math.min(1.2, extraSq.value));
      entry.dynSquashVel = extraSq.velocity;
      const extraSqX = 1 / entry.dynSquashY;

      entry.dynLeanDeg = dampValue(
        entry.dynLeanDeg,
        Math.max(-4.5, Math.min(4.5, evx * 0.0055)),
        9,
        dt
      );

      const extraMeta =
        char.sourceType === 'starter-vector-rig'
          ? getBuiltinMeta(char.id, char.rig.id)
          : undefined;
      const extraHeightScale =
        extraMeta?.species === 'human'
          ? (getPostureMetrics(extraMeta.posture).heightScale ?? 1)
          : 1;

      // True 2D volumetric side-profile & facing turnaround for extra actors
      let desiredExtraBaseView: CharacterViewProfile = 'front';
      if (isStarterExtra) {
        const wantsSideExtra =
          SIDE_PROFILE_MOVEMENTS.has(actorMovement) || entry.autoWalkEnergy > 0.16;
        if (wantsSideExtra) {
          entry.sideHoldTimer = SIDE_PROFILE_MOVEMENTS.has(actorMovement) ? 0.25 : 0.48;
        } else {
          entry.sideHoldTimer = Math.max(0, entry.sideHoldTimer - dt);
        }
        desiredExtraBaseView = wantsSideExtra || entry.sideHoldTimer > 0 ? 'side' : 'front';
      }

      let extraFacingWidth = 1;
      let extraFacingBounceY = 0;
      let extraFacingSquashY = 1;
      let extraTransientView: CharacterViewProfile | null = null;
      if (entry.facingAnim) {
        const rawT =
          (this.elapsedTime - entry.facingAnim.startTime) /
          Math.max(0.05, entry.facingAnim.duration);
        const turn = evaluateFacingTurn(
          entry.facingAnim.from,
          entry.facingAnim.to,
          rawT,
          isStarterExtra,
          desiredExtraBaseView
        );
        entry.smoothedFacing = turn.facingSign;
        extraFacingWidth = turn.widthScale;
        extraFacingBounceY = turn.bounceY;
        extraFacingSquashY = turn.squashY;
        extraTransientView = turn.transientView;
        if (turn.done) {
          entry.facingAnim = null;
        }
      } else {
        entry.smoothedFacing = actorFacing >= 0 ? 1 : -1;
      }

      let extraTurnScaleX = 1;
      let extraSwapBounceY = 0;
      if (isStarterExtra) {
        const desiredExtraView: CharacterViewProfile = extraTransientView ?? desiredExtraBaseView;
        if (extraTransientView !== null) {
          entry.turnAnim = null;
          if (entry.activeView !== desiredExtraView) {
            entry.activeView = desiredExtraView;
            applyViewLayerDepth(
              entry.seamlessLimbs,
              entry.partContainers,
              entry.partFrontGraphics,
              entry.partSideGraphics,
              char.rig.bones,
              entry.activeView,
              char.id,
              char.rig.id
            );
          }
        } else {
          if (desiredExtraView !== entry.activeView && !entry.turnAnim) {
            entry.turnAnim = {
              startTime: this.elapsedTime,
              targetView: desiredExtraView,
              swapped: false,
            };
          }
          if (entry.turnAnim) {
            const u = Math.min(1, (this.elapsedTime - entry.turnAnim.startTime) / 0.18);
            if (u >= 0.5 && !entry.turnAnim.swapped) {
              entry.activeView = entry.turnAnim.targetView;
              entry.turnAnim.swapped = true;
              applyViewLayerDepth(
                entry.seamlessLimbs,
                entry.partContainers,
                entry.partFrontGraphics,
                entry.partSideGraphics,
                char.rig.bones,
                entry.activeView,
                char.id,
                char.rig.id
              );
            }
            const swapCurve = evaluateProfileSwapScale(u);
            extraTurnScaleX = swapCurve.widthScale;
            extraSwapBounceY = swapCurve.bounceY;
            if (u >= 1) {
              entry.turnAnim = null;
              extraTurnScaleX = 1;
              extraSwapBounceY = 0;
            }
          }
        }
      }

      // 0.1s arm follow-through + side-profile elbow normalization + standing foot stabilization for extra actors
      const extraTilt = actorTransform.rotation + motion.rootTiltDeg + (extraGhostDelta ? extraGhostDelta.tiltDeg : 0) + entry.dynLeanDeg;
      const extraPoseForFk: PoseMap = { ...entry.smoothedPose };
      if (isStarterExtra && entry.activeView === 'side') {
        if (
          actorMovement === 'walk' ||
          actorMovement === 'run' ||
          actorMovement === 'sneak' ||
          entry.autoWalkEnergy > 0.08
        ) {
          extraPoseForFk.rightForearm = -Math.abs(extraPoseForFk.rightForearm);
          extraPoseForFk.leftForearm = -Math.abs(extraPoseForFk.leftForearm);
        }
        if (actorMovement === 'run') extraPoseForFk.body += 9;
        else if (actorMovement === 'sneak') extraPoseForFk.body += 10;
        else if (actorMovement === 'walk') extraPoseForFk.body += 4;
      }
      applyArmFollowThrough(
        extraPoseForFk,
        entry.bodyHistory,
        this.elapsedTime,
        entry.smoothedPose.body,
        ax,
        ay,
        extraTilt,
        false
      );

      const extraBaseFkOffsets =
        isStarterExtra && entry.activeView === 'side'
          ? SIDE_PROFILE_BONE_OFFSETS
          : undefined;
      const extraFkOffsets = stabilizeStandingFeetPose(
        extraPoseForFk,
        actorMovement,
        actorPose,
        char.rig.bones,
        extraBaseFkOffsets,
        skipExtraFootStabilize
      );
      const wbMap = solveForwardKinematics(char.rig.bones, extraPoseForFk, extraFkOffsets);
      entry.worldBones = wbMap;

      const overheadMix = Math.max(0, Math.min(1, this.camOverheadMix));
      const extraOverheadYScale = 1 - 0.38 * overheadMix;
      const extraGhostOffsetY = extraGhostDelta ? extraGhostDelta.offsetY * actorTransform.scale : 0;
      const extraGhostSqX = extraGhostDelta ? extraGhostDelta.squashX : 1;
      const extraGhostSqY = extraGhostDelta ? extraGhostDelta.squashY : 1;
      const totalExtraScaleY =
        actorTransform.scale *
        extraHeightScale *
        motion.squashY *
        extraGhostSqY *
        entry.dynSquashY *
        extraFacingSquashY *
        extraOverheadYScale;
      const extraHasRideOrSit = this.state.props.some(
        (p) =>
          p.attachedToActorId === actor.instanceId &&
          (p.attachMode === 'ride' || p.attachMode === 'sit')
      );
      const extraFootSpec = getFootGroundingSpec(extraMeta?.species, extraMeta?.style);
      const renderedExtraY = computeGroundedRootY({
        baseTransformY: actorTransform.y,
        baseScale: actorTransform.scale,
        heightScale: extraHeightScale,
        totalScaleY: totalExtraScaleY,
        movement: entry.autoWalkEnergy > 0.04 ? 'walk' : actorMovement,
        rootOffsetY: motion.rootOffsetY,
        ghostOffsetY: extraGhostOffsetY,
        facingTurnBounceY: extraFacingBounceY,
        swapBounceY: extraSwapBounceY,
        talkBounceY: extraTalkMicro ? extraTalkMicro.bounceY : 0,
        isFlatPng: char.sourceType === 'flat-png',
        isAirborneOrFloor: AIRBORNE_OR_FLOOR_MOVEMENTS.has(actorMovement),
        hasRideOrSitProp: extraHasRideOrSit,
        footSpec: extraFootSpec,
        leftFootWb: wbMap.leftFoot,
        rightFootWb: wbMap.rightFoot,
      });

      entry.root.position.set(ax, renderedExtraY);
      entry.root.rotation = degToRad(extraTilt);
      entry.root.scale.set(
        actorTransform.scale * motion.squashX * extraGhostSqX * extraSqX,
        totalExtraScaleY
      );
      const combinedExtraScaleX = Math.max(0.56, extraFacingWidth * extraTurnScaleX);
      entry.visualFlip.scale.set(entry.smoothedFacing * combinedExtraScaleX, 1);

      const extraLiftAboveRest = Math.min(
        0,
        actorTransform.y - DEFAULT_TRANSFORM.y + motion.rootOffsetY + extraGhostOffsetY
      );
      const sScale = Math.max(
        0.42,
        (1 - Math.abs(extraLiftAboveRest) / 240) * (extraGhostDelta ? extraGhostDelta.shadowScale : 1)
      );
      const extraShadowAlpha = extraGhostDelta ? extraGhostDelta.shadowAlphaMul : 1;
      entry.shadow.clear();
      if (this.camOverheadMix > 0.05) {
        entry.shadow
          .ellipse(
            ax + 18 * this.camOverheadMix,
            192 - 42 * this.camOverheadMix,
            92 * actorTransform.scale * sScale * (1 + 0.16 * this.camOverheadMix),
            52 * actorTransform.scale * sScale * this.camOverheadMix
          )
          .fill({ color: 0x0b0e14, alpha: 0.26 * this.camOverheadMix * extraShadowAlpha });
      }
      this.draw25DContactShadow(
        entry.shadow,
        ax,
        192,
        74 * actorTransform.scale * sScale * (1 + 0.18 * this.camOverheadMix),
        12 * actorTransform.scale * sScale * (1 + 2.6 * this.camOverheadMix),
        sScale * extraShadowAlpha
      );

      const extraBlinkOpen = updateBlinkState(entry.blinkState, this.elapsedTime);
      const extraBreathY =
        actorMovement === 'idle' ? 1 + Math.sin(entry.motionPhase * 2.1) * 0.022 : 1;
      const extraBreathX =
        actorMovement === 'idle' ? 1 - Math.sin(entry.motionPhase * 2.1) * 0.011 : 1;

      if (char.sourceType !== 'flat-png') {
        const exHeadCounterY = (1 + 0.20 * overheadMix) / Math.max(0.45, extraOverheadYScale);
        const exHeadScaleX = 1 + 0.24 * overheadMix;
        const exBodyWideX = 1 + 0.12 * overheadMix;
        for (const bone of char.rig.bones) {
          const c = entry.partContainers.get(bone.id);
          const wb = wbMap[bone.id];
          if (!c || !wb) continue;
          c.position.set(
            wb.x,
            bone.id === 'head' ? wb.y + 18 * overheadMix : wb.y
          );
          c.rotation = wb.rotation;
          if (bone.id === 'body') {
            c.scale.set(extraBreathX * exBodyWideX, extraBreathY);
          } else if (bone.id === 'head') {
            c.scale.set(exHeadScaleX, exHeadCounterY);
          } else {
            c.scale.set(1, 1);
          }
        }
        if (char.sourceType === 'starter-vector-rig') {
          drawSeamlessBuiltinLimbs(
            entry.seamlessLimbs,
            wbMap,
            char.id,
            char.rig.id,
            entry.activeView
          );
        }
        if (char.sourceType === 'starter-vector-rig' || char.rig.faceOverlay.enabled) {
          drawBuiltinFaceLayers(
            {
              extras: entry.faceExtrasGraphics,
              eyes: entry.faceEyesGraphics,
              brows: entry.faceBrowsGraphics,
              mouth: entry.faceMouthGraphics,
            },
            actorExpression,
            this.elapsedTime,
            char.id,
            char.rig.id,
            actor.isTalking,
            extraBlinkOpen,
            isStarterExtra ? entry.activeView : 'front'
          );
        }
      }

      const headWb = wbMap.head ?? DEFAULT_WORLD_BONE;
      const hwx = ax + headWb.x * actor.transform.scale * entry.smoothedFacing;
      const hwy =
        renderedExtraY +
        (headWb.y - 52) * actor.transform.scale * extraHeightScale * extraOverheadYScale;

      this.trackActorImpact(actor.instanceId, actorExpression, actorMovement, ax, renderedExtraY, false);

      if (isExtraSpeaking) {
        this.activeSpeakerScreenX =
          this.cameraContainer.position.x + hwx * this.cameraContainer.scale.x;
        this.activeSpeakerScreenY =
          this.cameraContainer.position.y + (hwy + 45) * this.cameraContainer.scale.y;
      }

      if (!this.state.options.lightMode && this.state.options.cartoonFx !== false) {
        drawActorCartoonFx(this.cartoonFxLayer, {
          x: ax,
          y: renderedExtraY,
          headX: hwx,
          headY: hwy,
          scale: actor.transform.scale,
          facing: entry.smoothedFacing,
          expression: actorExpression,
          movement: actorMovement,
          time: this.elapsedTime,
        });
      }

      const txt = actor.speechText.trim();
      if (!actor.showSpeechBubble || !txt) {
        entry.speechLayer.visible = false;
      } else {
        entry.speechLayer.visible = true;
        const isPortrait = this.viewportH > this.viewportW;
        entry.speechText.style.wordWrapWidth = isPortrait ? 190 : 225;
        entry.speechText.text = txt;
        entry.speechText.anchor.set(0.5);
        const bw = Math.max(76, entry.speechText.width + 30);
        const bh = Math.max(40, entry.speechText.height + 20);
        const extraStyle = detectComicBubbleStyle(txt, actorExpression);
        this.placeScreenSpaceBubble(
          entry.speechLayer,
          entry.speechBg,
          hwx,
          hwy,
          actor.transform.scale,
          entry.smoothedFacing,
          bw,
          bh,
          extraStyle,
          2.5,
          false,
          actor.instanceId
        );
      }
    }
  }

  private drawOverlayControls(wbMap: Record<BoneId, WorldBoneTransform>): void {
    this.selectionBox.clear();
    this.boneOverlay.clear();
    this.wayangRodsGraphics.clear();

    for (const id of BONE_IDS) {
      this.handleGraphics.get(id)?.clear();
    }
    for (const wg of this.wayangHandleGraphics.values()) {
      wg.clear();
    }
    if (this.wayangLabel) this.wayangLabel.visible = false;
    if (this.state.stageEmpty) return;

    const char = this.state.character;
    if (char.sourceType === 'flat-png') {
      if (this.state.characterSelected && this.state.options.showSelectionBox) {
        this.selectionBox
          .roundRect(-135, -275, 270, 430, 8)
          .stroke({ color: 0x4a90d9, width: 1.5 / this.viewZoom, alpha: 0.72 });
      }
      return;
    }

    const useCustomSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);
    if (useCustomSide) return;

    // In Wayang mode, hide heavy bone overlays and draw 4 friendly Dalang handles + wooden rods only when enabled
    if (this.state.controlMode === 'wayang') {
      const showRods = this.state.options.showWayangRods && this.state.cameraView !== 'face';
      const showHandles = this.state.options.showBones;
      if (!showRods && !showHandles) return;
      const handles = this.getWayangHandles(wbMap);

      // Subtle slender puppet rods ("tuding") extending below body & hands
      if (showRods) {
        for (const rid of ['leftHand', 'rightHand', 'body'] as WayangHandleId[]) {
          const p = handles[rid];
          this.wayangRodsGraphics
            .moveTo(p.x, p.y)
            .lineTo(p.x, p.y + (rid === 'body' ? 225 : 175))
            .stroke({
              color: 0x6b4b2d,
              width: rid === 'body' ? 4 / Math.max(0.7, this.viewZoom) : 2.5 / Math.max(0.7, this.viewZoom),
              alpha: 0.55,
            });
        }
      }

      if (!showHandles) return;

      // 4 crisp interactive handles
      const colors: Record<WayangHandleId, number> = {
        body: 0x4a90d9,
        head: 0xe5a035,
        leftHand: 0xe5a035,
        rightHand: 0xe5a035,
      };

      for (const id of ['body', 'head', 'leftHand', 'rightHand'] as WayangHandleId[]) {
        if (this.state.cameraView === 'face' && id !== 'head') continue;
        const p = handles[id];
        const wg = this.wayangHandleGraphics.get(id);
        if (!wg) continue;
        const isHovered = this.hoveredWayang === id;
        const isActive =
          (id === 'body' && this.dragMode === 'move-char') ||
          (id === 'head' && this.dragMode === 'wayang-head') ||
          (id === 'leftHand' && this.dragMode === 'wayang-hand' && this.dragWayangSide === 'left') ||
          (id === 'rightHand' && this.dragMode === 'wayang-hand' && this.dragWayangSide === 'right');

        const baseR = id === 'body' ? 16 : 14;
        const r = (isActive || isHovered ? baseR + 3 : baseR) / Math.max(0.75, Math.min(1.6, this.viewZoom));

        wg.circle(p.x, p.y, r + 4 / Math.max(0.75, this.viewZoom)).fill({
          color: colors[id],
          alpha: isActive || isHovered ? 0.34 : 0.14,
        });
        wg.circle(p.x, p.y, r)
          .fill({ color: isActive ? colors[id] : 0x181b21, alpha: isActive ? 0.95 : 0.72 })
          .stroke({
            color: isActive ? 0xffffff : colors[id],
            width: 2.5 / Math.max(0.75, this.viewZoom),
          });

        // Inner center dot for crisp tactile look
        wg.circle(p.x, p.y, 2.8 / Math.max(0.75, this.viewZoom)).fill(0xffffff);

        if ((isHovered || isActive) && this.wayangLabel) {
          this.wayangLabel.visible = true;
          this.wayangLabel.text = p.label;
          this.wayangLabel.position.set(p.x + r + 8, p.y - 8);
          this.wayangLabel.scale.set(1 / Math.max(0.75, Math.min(1.5, this.viewZoom)));
        }
      }
      return;
    }

    // Detail 14-bone mode
    if (!this.state.options.showBones) return;
    const f = this.smoothedFacing * this.smoothedSideCompression;
    for (const bone of char.rig.bones) {
      if (!bone.visible || !bone.parentId) continue;
      const pWb = wbMap[bone.parentId];
      const cWb = wbMap[bone.id];
      if (!pWb || !cWb) continue;
      this.boneOverlay
        .moveTo(pWb.x * f, pWb.y)
        .lineTo(cWb.x * f, cWb.y)
        .stroke({ color: 0xe6e9ef, width: 2 / Math.max(0.6, this.viewZoom), alpha: 0.65 });
    }
    for (const bone of char.rig.bones) {
      const hg = this.handleGraphics.get(bone.id);
      const wb = wbMap[bone.id];
      if (!hg || !wb || !bone.visible) continue;
      const isSelected = this.state.selectedBoneId === bone.id;
      const isHovered = this.hoveredBoneId === bone.id;
      const r = (isSelected ? 8.5 : isHovered ? 7.8 : 6.2) / Math.max(0.65, Math.min(1.6, this.viewZoom));
      hg.circle(wb.x * f, wb.y, r)
        .fill(isSelected ? 0xe5a035 : isHovered ? 0xf3c26b : 0x181b21)
        .stroke({ color: isSelected ? 0xffffff : 0xe5a035, width: 2 / Math.max(0.7, this.viewZoom) });
    }
  }
}
