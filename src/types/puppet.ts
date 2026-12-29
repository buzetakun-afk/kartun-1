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
  | 'kick'
  | 'crouch'
  | 'cross_leg'
  | 'crawl'
  | 'lie_down'
  | 'dead'
  | 'slip'
  | 'fly'
  | 'float'
  | 'swim'
  | 'flip'
  | 'roll'
  | 'prostrate'
  | 'meditate'
  | 'salute'
  | 'stance'
  | 'row'
  | 'back_up'
  | 'flee'
  | 'push'
  | 'pull'
  | 'scratch_head'
  | 'cover_face'
  | 'hold_belly'
  | 'flex'
  | 'raise_hand'
  | 'hands_hips'
  | 'hip_sway'
  | 'sad_sit'
  | 'panic_run'
  | 'scream_up'
  | 'yawn'
  | 'peek'
  | 'listen'
  | 'explain'
  | 'lean_in'
  | 'recoil'
  | 'fidget'
  | 'soft_sway'
  | 'dangdut'
  | 'eat'
  | 'phone'
  | 'chase'
  | 'ride_moto'
  | 'carry'
  | 'fight';

export type CameraViewId = 'front' | 'side' | 'face' | 'top';

export type ControlMode = 'wayang' | 'detail';

export type BackgroundPresetId =
  | 'studio'
  | 'kelir'
  | 'sky'
  | 'room'
  | 'night'
  | 'depan_rumah'
  | 'dalam_rumah'
  | 'ruang_tamu'
  | 'dapur'
  | 'kantor'
  | 'pinggir_jalan'
  | 'pasar'
  | 'warung'
  | 'kelas'
  | 'halaman_sekolah'
  | 'taman_kota'
  | 'sawah'
  | 'pantai'
  | 'hutan'
  | 'masjid'
  | 'kafe'
  | 'angkringan'
  | 'rumah_sakit'
  | 'kantor_polisi'
  | 'stasiun'
  | 'mall'
  | 'perpustakaan'
  | 'lapangan'
  | 'bioskop'
  | 'bengkel'
  | 'gunung'
  | 'sungai'
  | 'kuburan'
  | 'polos'
  | 'custom';

export interface SceneBackground {
  preset: BackgroundPresetId;
  customImageDataUrl?: string;
}

export type BuiltinPropId =
  | 'sepeda_motor'
  | 'mobil'
  | 'sepeda'
  | 'gerobak'
  | 'perahu'
  | 'pedang'
  | 'bendera'
  | 'banner_demo'
  | 'spanduk'
  | 'perisai'
  | 'tongkat'
  | 'payung'
  | 'mikrofon'
  | 'tas'
  | 'kursi'
  | 'bangku'
  | 'sofa'
  | 'meja'
  | 'pohon'
  | 'batu'
  | 'api_unggun'
  | 'kotak';

export interface StageProp {
  id: string;
  name: string;
  kind: 'image' | 'text' | 'builtin';
  builtinId?: BuiltinPropId;
  imageDataUrl?: string;
  text?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  layer: 'back' | 'front';
  flipX?: boolean;
  /** Jika terpasang ke karakter, properti mengikuti posisi karakter atau tangannya. */
  attachedToActorId?: string;
  attachMode?: 'ride' | 'sit' | 'hold';
}

export type EasingType =
  | 'linear'
  | 'easeInOut'
  | 'smooth'
  | 'power2.out'
  | 'back.out'
  | 'elastic.out';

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
  actorId?: string;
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
  /** Identitas karakter asli sebelum berubah wujud (untuk "berubah balik"). */
  originalCharacterId?: string;
  originalLabel?: string;
}

export type WeatherId =
  | 'cerah'
  | 'hujan'
  | 'petir'
  | 'senja'
  | 'malam'
  | 'salju'
  | 'sorot';

export type StoryActionType =
  | 'talk'
  | 'approach'
  | 'away'
  | 'face'
  | 'move-left'
  | 'move-right'
  | 'center'
  | 'action'
  | 'expression'
  | 'background'
  | 'music'
  | 'weather'
  | 'prop-use'
  | 'prop-leave'
  | 'transform';

export interface StoryShot {
  type: 'wide' | 'medium' | 'closeup' | 'top';
  characterIds: string[];
  /** true = zoom halus, false = potong langsung */
  slow: boolean;
}

export interface StoryStep {
  /** Perintah kamera yang mulai berlaku di baris ini; 'auto' mengembalikan kamera otomatis. */
  shot?: StoryShot | 'auto';
  id: string;
  actorCharacterId: string;
  actorLabel: string;
  /** Karakter tambahan yang ikut melakukan aksi yang sama secara serentak (mis. "Budi dan Siti berlari bareng"). */
  extraActorCharacterIds?: string[];
  extraActorLabels?: string[];
  /** Jika true, terapkan aksi ini ke semua karakter yang sedang berada di panggung secara serentak. */
  groupAction?: boolean;
  action: StoryActionType;
  targetCharacterId?: string;
  targetLabel?: string;
  movement?: MovementId;
  expression?: ExpressionId;
  backgroundPreset?: BackgroundPresetId;
  musicMood?: MoodMusicId;
  weatherPreset?: WeatherId;
  propId?: BuiltinPropId;
  propAction?: 'ride' | 'sit' | 'hold' | 'drop' | 'place';
  propText?: string;
  enterFrom?: 'left' | 'right';
  dialogue?: string;
  durationSec: number;
  autoDuration: boolean;
  rawText?: string;
  recognized?: boolean;
  /** Rekaman suara dialog (ikut tersimpan di proyek dan cadangan JSON). */
  audioDataUrl?: string;
  audioDurationSec?: number;
  /** Sumber audio dialog: rekaman mikrofon, unggahan file, atau suara AI. */
  audioSource?: 'mic' | 'upload' | 'tts';
  /** Menandai awal kelompok adegan baru pada storyboard. */
  sceneBreakBefore?: boolean;
  /** Teks subtitle opsional; jika kosong, gunakan dialog. */
  subtitleText?: string;
  /** Durasi transisi masuk adegan (detik) untuk kurva easing. */
  transitionDurationSec?: number;
  /** Kurva easing transisi adegan (power2.out, back.out, elastic.out, dll). */
  transitionEasing?: EasingType;
  /** True jika perintah berubah karakter adalah kembali ke wujud asli ("berubah balik"). */
  transformBack?: boolean;
}

export type TtsVoiceId = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type AspectRatio = '16:9' | '9:16';

export type MoodMusicId =
  | 'mati'
  | 'santai'
  | 'lucu'
  | 'ceria'
  | 'kaget'
  | 'marah'
  | 'degdegan'
  | 'sedih'
  | 'seru'
  | 'misteri';

export type AudioSegmentKind = 'dialogue' | 'music' | 'sfx' | 'silence';

export interface AudioSyncSegment {
  id: string;
  start: number;
  end: number;
  kind: AudioSegmentKind;
  speaker?: string;
  actorCharacterId?: string;
  text?: string;
  event?: string;
  emotion?: string;
  visual?: string;
}

export interface VoiceTuning {
  /** Geser nada dalam semitone: -12 (sangat ngebass) s.d. +12 (sangat cempreng/bocil). */
  pitchSemitones: number;
  /** Kecepatan bicara: 0.7 s.d. 1.5 (1 = normal). */
  speed: number;
  /** Karakter tone EQ: -10 (bass tebal) s.d. +10 (nyaring/cempreng). */
  tone: number;
}

export interface StudioProject {
  aspectRatio?: AspectRatio;
  voiceEffects?: Record<string, import('../engine/voiceAudio').VoiceEffectId>;
  voiceTuning?: Record<string, VoiceTuning>;
  ttsVoices?: Record<string, TtsVoiceId>;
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
  storySpeed?: number;
  /** Audio utuh latar/narasi yang diimpor pengguna. */
  fullAudioDataUrl?: string;
  fullAudioName?: string;
  fullAudioDurationSec?: number;
  /** Segmen timestamp hasil AI/deteksi lokal yang terkunci ke Audio Full. */
  audioSyncSegments?: AudioSyncSegment[];
  audioSyncSummary?: string;
  audioSyncNotes?: string[];
  /** Jika aktif, pemutaran timeline & ekspor video mengikuti jam Audio Full. */
  audioSyncEnabled?: boolean;
  /** Tampilkan subtitle dialog langsung pada layar video (preview & ekspor). */
  showVideoSubtitles?: boolean;
  /** Sertakan label efek suara/musik seperti [tepuk tangan] di subtitle video. */
  showSfxSubtitles?: boolean;
  /** Fokus kamera 2.5D otomatis (zoom-in & pan halus ke karakter yang aktif/berbicara). */
  autoCameraFocus?: boolean;
  updatedAt: number;
}

export interface StageOptions {
  showBones: boolean;
  showGrid: boolean;
  showCheckerboard: boolean;
  showSelectionBox: boolean;
  showWayangRods: boolean;
  ambientAnimation?: boolean;
  cartoonFx?: boolean;
  sfxEnabled?: boolean;
  weather?: WeatherId;
  autoTitleCard?: boolean;
  /** Mode performa ringan untuk PC spesifikasi rendah (nonaktifkan cuaca, VFX & latar bergerak). */
  lightMode?: boolean;
  /** Tampilkan penunjuk FPS ringan di sudut panggung. */
  showFps?: boolean;
}

export interface HistorySnapshot {
  transform: RootTransform;
  pose: PoseMap;
  expression: ExpressionId;
  movement: MovementId;
  movementSpeed?: number;
  speechText?: string;
  showSpeechBubble?: boolean;
  cameraView: CameraViewId;
  facing: 1 | -1;
  props: StageProp[];
  background: SceneBackground;
  timeline: TimelineClip;
  activeCharacterId: string;
  actors?: StageActor[];
  activeActorId?: string;
  aspectRatio?: AspectRatio;
  voiceEffects?: Record<string, import('../engine/voiceAudio').VoiceEffectId>;
  voiceTuning?: Record<string, VoiceTuning>;
  ttsVoices?: Record<string, TtsVoiceId>;
  storyRawText?: string;
  storySteps?: StoryStep[];
}

export interface JsonBackupPayload {
  app: 'personal-2d-cartoon-puppet-studio';
  schemaVersion: number;
  exportedAt: string;
  project: StudioProject;
  characters: CharacterAsset[];
}
