export type BoneId =
  | 'body'
  | 'head'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'leftHand'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'rightHand'
  | 'leftThigh'
  | 'leftShin'
  | 'leftFoot'
  | 'rightThigh'
  | 'rightShin'
  | 'rightFoot';

export type BoneGroup = 'torso' | 'head' | 'arms' | 'legs';

export type CharacterSourceType =
  | 'starter-vector-rig'
  | 'flat-png'
  | 'cutout-rig';

export type ExpressionId =
  | 'neutral'
  | 'happy'
  | 'smile'
  | 'angry'
  | 'sad'
  | 'surprised'
  | 'blink'
  | 'talking'
  | 'laughing'
  | 'crying'
  | 'afraid'
  | 'confused'
  | 'thinking'
  | 'shy'
  | 'love'
  | 'sleepy'
  | 'disgusted'
  | 'proud'
  | 'pain'
  | 'wink';

export type MovementId =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'dance'
  | 'stop'
  | 'nod'
  | 'shake'
  | 'point'
  | 'sit'
  | 'clap'
  | 'shrug'
  | 'ponder'
  | 'fall'
  | 'bow'
  | 'sleep'
  | 'tremble'
  | 'stomp'
  | 'cheer'
  | 'sneak'
  | 'punch'
  | 'kick';

export type CameraViewId = 'front' | 'side' | 'face';

export type ControlMode = 'wayang' | 'detail';

export type BackgroundPresetId =
  | 'studio'
  | 'kelir'
  | 'sky'
  | 'room'
  | 'night'
  | 'custom';

export interface SceneBackground {
  preset: BackgroundPresetId;
  customImageDataUrl?: string;
}

export interface StageProp {
  id: string;
  name: string;
  kind: 'image' | 'text';
  imageDataUrl?: string;
  text?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  layer: 'back' | 'front';
  flipX?: boolean;
}

export type EasingType = 'linear' | 'easeInOut' | 'smooth';

export type StudioMode = 'stage' | 'prepare';

export type TrackGroupId =
  | 'root'
  | 'head'
  | 'arms'
  | 'legs'
  | 'expression'
  | 'camera';

export interface SliceRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PivotPin {
  px: number;
  py: number;
}

export interface BoneDefinition {
  id: BoneId;
  label: string;
  shortLabel: string;
  parentId: BoneId | null;
  group: BoneGroup;
  restX: number;
  restY: number;
  restRotation: number;
  minDeg: number;
  maxDeg: number;
  zIndex: number;
  visible: boolean;
  length: number;
  slice?: SliceRect;
  pivot?: PivotPin;
  sourcePivotX?: number;
  sourcePivotY?: number;
  cutoutDataUrl?: string;
}

export interface FaceOverlayConfig {
  enabled: boolean;
  offsetX: number;
  offsetY: number;
  scale: number;
}

export interface CharacterRig {
  id: string;
  name: string;
  bones: BoneDefinition[];
  faceOverlay: FaceOverlayConfig;
  referenceHeight: number;
}

export interface CharacterAsset {
  id: string;
  name: string;
  sourceType: CharacterSourceType;
  sourceImageDataUrl: string | null;
  /** Optional custom side-view PNG for characters with two drawings. */
  sideImageDataUrl?: string | null;
  naturalWidth: number;
  naturalHeight: number;
  rig: CharacterRig;
  draftSlices?: Record<
    BoneId,
    SliceRect &
      PivotPin & { visible: boolean; zIndex: number; parentId: BoneId | null }
  >;
  createdAt: number;
  updatedAt: number;
}

export type PoseMap = Record<BoneId, number>;

export interface RootTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface KeyframeValue {
  root?: RootTransform;
  pose?: Partial<PoseMap>;
  expression?: ExpressionId;
  movement?: MovementId;
  cameraView?: CameraViewId;
  facing?: 1 | -1;
}

export interface TimelineKeyframe {
  id: string;
  time: number;
  trackId: TrackGroupId;
  easing: EasingType;
  value: KeyframeValue;
  label?: string;
}

export interface TimelineClip {
  id: string;
  name: string;
  duration: number;
  fps: number;
  loop: boolean;
  keyframes: TimelineKeyframe[];
}

export interface StageActor {
  instanceId: string;
  characterId: string;
  label: string;
  transform: RootTransform;
  facing: 1 | -1;
  pose: PoseMap;
  expression: ExpressionId;
  movement: MovementId;
  movementSpeed: number;
  speechText: string;
  showSpeechBubble: boolean;
  /** Mulut bergerak sambil mempertahankan ekspresi (dialog cerita). */
  isTalking?: boolean;
}

export type StoryActionType =
  | 'talk'
  | 'approach'
  | 'away'
  | 'face'
  | 'move-left'
  | 'move-right'
  | 'center'
  | 'action'
  | 'expression';

export interface StoryStep {
  id: string;
  actorCharacterId: string;
  actorLabel: string;
  action: StoryActionType;
  targetCharacterId?: string;
  targetLabel?: string;
  movement?: MovementId;
  expression?: ExpressionId;
  dialogue?: string;
  durationSec: number;
  autoDuration: boolean;
  rawText?: string;
  recognized?: boolean;
  /** Rekaman suara dialog (ikut tersimpan di proyek dan cadangan JSON). */
  audioDataUrl?: string;
  audioDurationSec?: number;
  /** Menandai awal kelompok adegan baru pada storyboard. */
  sceneBreakBefore?: boolean;
  /** Teks subtitle opsional; jika kosong, gunakan dialog. */
  subtitleText?: string;
}

export type AspectRatio = '16:9' | '9:16';

export interface StudioProject {
  aspectRatio?: AspectRatio;
  voiceEffects?: Record<string, import('../engine/voiceAudio').VoiceEffectId>;
  id: string;
  name: string;
  schemaVersion: number;
  activeCharacterId: string;
  actors?: StageActor[];
  activeActorId?: string;
  transform: RootTransform;
  facing: 1 | -1;
  cameraView: CameraViewId;
  background: SceneBackground;
  props: StageProp[];
  speechText: string;
  showSpeechBubble: boolean;
  pose: PoseMap;
  expression: ExpressionId;
  movement: MovementId;
  movementSpeed: number;
  timeline: TimelineClip;
  storyRawText?: string;
  storySteps?: StoryStep[];
  updatedAt: number;
}

export interface StageOptions {
  showBones: boolean;
  showGrid: boolean;
  showCheckerboard: boolean;
  showSelectionBox: boolean;
  showWayangRods: boolean;
}

export interface HistorySnapshot {
  transform: RootTransform;
  pose: PoseMap;
  expression: ExpressionId;
  movement: MovementId;
  cameraView: CameraViewId;
  facing: 1 | -1;
  props: StageProp[];
  background: SceneBackground;
  timeline: TimelineClip;
  activeCharacterId: string;
  actors?: StageActor[];
  activeActorId?: string;
}

export interface JsonBackupPayload {
  app: 'personal-2d-cartoon-puppet-studio';
  schemaVersion: number;
  exportedAt: string;
  project: StudioProject;
  characters: CharacterAsset[];
}
