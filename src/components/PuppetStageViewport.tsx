import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { FlipHorizontal2, Gamepad2, Pause, Play, RotateCcw, Square, UnfoldHorizontal } from 'lucide-react';
import {
  BoneId,
  StoryShot,
  CameraViewId,
  CharacterAsset,
  ControlMode,
  ExpressionId,
  MovementId,
  PoseMap,
  RootTransform,
  SceneBackground,
  StageActor,
  StageOptions,
  StageProp,
  TimelineClip,
  AspectRatio,
} from '../types/puppet';
import { PixiPuppetStage, StageStateInput } from '../engine/pixiStage';
import { getRigStatusLabel } from '../engine/skeleton';
import { type TransformEffectSpec } from '../engine/transformFx';
import { DalangControlPad } from './DalangControlPad';

export interface PuppetStageHandle {
  resetCamera: () => void;
  setShot: (shot: StoryShot | null) => void;
  startCapture: (width: number, height: number) => HTMLCanvasElement;
  stopCapture: () => void;
  setZoom: (zoom: number) => void;
  triggerImpact: (kind: 'shock' | 'hit', popText?: string) => void;
  triggerListenerShock: () => void;
  triggerTransformFx: (spec: TransformEffectSpec, worldX: number, worldY: number) => void;
  showTitleCard: (title: string, kind: 'intro' | 'outro', durationSec?: number) => void;
}

interface PuppetStageViewportProps {
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  canExportStory: boolean;
  onExportVideo: (source: 'story' | 'timeline') => void;
  character: CharacterAsset;
  characters: CharacterAsset[];
  actors: StageActor[];
  activeActorId: string;
  activeActorLabel: string;
  transform: RootTransform;
  facing: 1 | -1;
  cameraView: CameraViewId;
  controlMode: ControlMode;
  background: SceneBackground;
  propsList: StageProp[];
  activePropId: string | null;
  speechText: string;
  showSpeechBubble: boolean;
  pose: PoseMap;
  expression: ExpressionId;
  movement: MovementId;
  movementSpeed: number;
  selectedBoneId: BoneId | null;
  characterSelected: boolean;
  options: StageOptions;
  isPlaying: boolean;
  isAnyPlaying?: boolean;
  onTransportPlay?: () => void;
  onTransportPause?: () => void;
  onTransportStop?: () => void;
  playheadTime: number;
  timeline: TimelineClip;
  isRecording: boolean;
  activeSubtitle?: string;
  stageEmpty?: boolean;
  storyControls?: React.ReactNode;
  onTransformChange: (transform: RootTransform, commit: boolean, skipHistory?: boolean) => void;
  onPoseChange: (pose: PoseMap, changedBone: BoneId, commit: boolean, skipHistory?: boolean) => void;
  onMoveBody: (dx: number, dy: number, commit: boolean) => void;
  onAdjustArm: (side: 'left' | 'right', deltaLift: number, commit: boolean) => void;
  onAdjustHead: (deltaDeg: number, commit: boolean) => void;
  onCenterHead: () => void;
  onResetTransform: () => void;
  onResetPose: () => void;
  onMovementChange: (mov: MovementId) => void;
  onSelectBone: (boneId: BoneId | null) => void;
  onSelectCharacter: (selected: boolean) => void;
  onSelectActor: (instanceId: string) => void;
  onSelectProp: (propId: string | null) => void;
  onMoveProp: (propId: string, x: number, y: number, commit: boolean, skipHistory?: boolean) => void;
  onInteractionStart?: () => void;
  onZoomChange: (zoom: number) => void;
  onTimeTick: (nextTime: number, wrapped: boolean) => void;
  onOpenPrepareRig: () => void;
  onCameraViewChange: (view: CameraViewId) => void;
  onFlipFacing: () => void;
  onTidyActors?: () => void;
  onControlModeChange: (mode: ControlMode) => void;
  autoCameraFocus?: boolean;
  onToggleAutoCameraFocus?: () => void;
  recordMode?: boolean;
  onEnterRecordMode?: () => void;
  onToggleLightMode?: () => void;
  onToggleShowFps?: () => void;
}

export const PuppetStageViewport = React.forwardRef<
  PuppetStageHandle,
  PuppetStageViewportProps
>((props, ref) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PixiPuppetStage | null>(null);
  const callbacksRef = useRef(props);
  callbacksRef.current = props;
  const [stageError, setStageError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [fpsValue, setFpsValue] = useState<number | null>(null);
  const [showDalangPad, setShowDalangPad] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ w: 480, h: 270 });
  const portrait = props.aspectRatio === '9:16';

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const ratio = portrait ? 9 / 16 : 16 / 9;
    const fit = () => {
      const { width, height } = area.getBoundingClientRect();
      const w = Math.floor(Math.min(width, height * ratio));
      setFrame({ w, h: Math.floor(w / ratio) });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    return () => observer.disconnect();
  }, [portrait]);

  useImperativeHandle(ref, () => ({
    resetCamera: () => stageRef.current?.resetCamera(),
    setShot: (shot: StoryShot | null) => stageRef.current?.setShot(shot),
    startCapture: (w: number, h: number) => {
      if (!stageRef.current) throw new Error('Panggung belum siap.');
      return stageRef.current.startCapture(w, h);
    },
    stopCapture: () => stageRef.current?.stopCapture(),
    setZoom: (z: number) => stageRef.current?.setZoom(z),
    triggerImpact: (kind: 'shock' | 'hit', popText?: string) =>
      stageRef.current?.triggerImpact(kind, popText),
    triggerListenerShock: () => stageRef.current?.triggerListenerShock(),
    triggerTransformFx: (spec: TransformEffectSpec, worldX: number, worldY: number) =>
      stageRef.current?.triggerTransformFx(spec, worldX, worldY),
    showTitleCard: (title: string, kind: 'intro' | 'outro', durationSec?: number) =>
      stageRef.current?.showTitleCard(title, kind, durationSec),
  }));

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let cancelled = false;
    setStageError(null);

    const initial: StageStateInput = {
      character: callbacksRef.current.character,
      characters: callbacksRef.current.characters,
      extraActors: callbacksRef.current.actors.filter(
        (a) => a.instanceId !== callbacksRef.current.activeActorId
      ),
      activeActorId: callbacksRef.current.activeActorId,
      transform: callbacksRef.current.transform,
      facing: callbacksRef.current.facing,
      cameraView: callbacksRef.current.cameraView,
      controlMode: callbacksRef.current.controlMode,
      background: callbacksRef.current.background,
      props: callbacksRef.current.propsList,
      activePropId: callbacksRef.current.activePropId,
      speechText: callbacksRef.current.speechText,
      showSpeechBubble: callbacksRef.current.showSpeechBubble,
      pose: callbacksRef.current.pose,
      expression: callbacksRef.current.expression,
      isTalking: callbacksRef.current.actors.find(
        (a) => a.instanceId === callbacksRef.current.activeActorId
      )?.isTalking,
      movement: callbacksRef.current.movement,
      movementSpeed: callbacksRef.current.movementSpeed,
      selectedBoneId: callbacksRef.current.selectedBoneId,
      characterSelected: callbacksRef.current.characterSelected,
      options: callbacksRef.current.options,
      isPlaying: callbacksRef.current.isPlaying,
      playheadTime: callbacksRef.current.playheadTime,
      timeline: callbacksRef.current.timeline,
      activeSubtitle: callbacksRef.current.activeSubtitle,
      stageEmpty: callbacksRef.current.stageEmpty,
      autoCameraFocus: callbacksRef.current.autoCameraFocus,
    };

    const stage = new PixiPuppetStage(el, initial, {
      onTransformChange: (t, commit, skipHistory) =>
        callbacksRef.current.onTransformChange(t, commit, skipHistory),
      onPoseChange: (p, bone, commit, skipHistory) =>
        callbacksRef.current.onPoseChange(p, bone, commit, skipHistory),
      onSelectBone: (id) => callbacksRef.current.onSelectBone(id),
      onSelectCharacter: (sel) => callbacksRef.current.onSelectCharacter(sel),
      onSelectActor: (id) => callbacksRef.current.onSelectActor(id),
      onSelectProp: (id) => callbacksRef.current.onSelectProp(id),
      onMoveProp: (id, x, y, commit, skipHistory) =>
        callbacksRef.current.onMoveProp(id, x, y, commit, skipHistory),
      onInteractionStart: () => callbacksRef.current.onInteractionStart?.(),
      onZoomChange: (z) => callbacksRef.current.onZoomChange(z),
      onTimeTick: (nt, wrapped) => callbacksRef.current.onTimeTick(nt, wrapped),
      onFpsSample: (fps) => setFpsValue(fps),
    });

    stageRef.current = stage;
    stage.init().catch((err) => {
      if (cancelled) return;
      console.error('PixiJS Stage init error:', err);
      setStageError(
        err instanceof Error
          ? err.message
          : 'Panggung animasi tidak dapat dijalankan di browser ini.'
      );
    });

    return () => {
      cancelled = true;
      stage.destroy();
      stageRef.current = null;
    };
  }, [retryCount]);

  useEffect(() => {
    stageRef.current?.updateState({
      character: props.character,
      characters: props.characters,
      extraActors: props.actors.filter(
        (a) => a.instanceId !== props.activeActorId
      ),
      activeActorId: props.activeActorId,
      transform: props.transform,
      facing: props.facing,
      cameraView: props.cameraView,
      controlMode: props.controlMode,
      background: props.background,
      props: props.propsList,
      activePropId: props.activePropId,
      speechText: props.speechText,
      showSpeechBubble: props.showSpeechBubble,
      pose: props.pose,
      expression: props.expression,
      isTalking: props.actors.find((a) => a.instanceId === props.activeActorId)?.isTalking,
      movement: props.movement,
      movementSpeed: props.movementSpeed,
      selectedBoneId: props.selectedBoneId,
      characterSelected: props.characterSelected,
      options: props.options,
      isPlaying: props.isPlaying,
      isRecording: props.isRecording,
      playheadTime: props.playheadTime,
      timeline: props.timeline,
      activeSubtitle: props.activeSubtitle,
      stageEmpty: props.stageEmpty,
      autoCameraFocus: props.autoCameraFocus,
    });
  }, [
    props.character,
    props.characters,
    props.actors,
    props.activeActorId,
    props.transform,
    props.facing,
    props.cameraView,
    props.controlMode,
    props.background,
    props.propsList,
    props.activePropId,
    props.speechText,
    props.showSpeechBubble,
    props.pose,
    props.expression,
    props.movement,
    props.movementSpeed,
    props.selectedBoneId,
    props.characterSelected,
    props.options,
    props.isPlaying,
    props.isRecording,
    props.playheadTime,
    props.timeline,
    props.activeSubtitle,
    props.stageEmpty,
    props.autoCameraFocus,
  ]);

  return (
    <div className="flex-1 flex flex-col relative min-w-0 min-h-0 bg-[#121418] overflow-hidden">
      {/* Strip Kontrol Atas: disembunyikan saat Mode Rekam agar layar bersih */}
      {!props.recordMode && (
      <div className="shrink-0 z-20 flex flex-col gap-1 px-2.5 py-1 bg-[#181B21] border-b border-[#2A303B]">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          {/* Kiri: Transport Putar/Jeda/Stop + Status Aktor */}
          <div className="flex items-center gap-1.5 shrink-0">
            {(props.onTransportPlay || props.onTransportPause || props.onTransportStop) && (
              <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#2A303B]">
                <button
                  type="button"
                  onClick={
                    (props.isAnyPlaying ?? props.isPlaying)
                      ? props.onTransportPause
                      : props.onTransportPlay
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    (props.isAnyPlaying ?? props.isPlaying)
                      ? 'bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418]'
                      : 'bg-[#4A90D9] hover:bg-[#5E9FE3] text-[#121418]'
                  }`}
                  title={
                    (props.isAnyPlaying ?? props.isPlaying)
                      ? 'Jeda putar (Spasi)'
                      : 'Putar cerita / timeline (Spasi)'
                  }
                >
                  {(props.isAnyPlaying ?? props.isPlaying) ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Putar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={props.onTransportStop}
                  className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#1F242C] hover:bg-[#272D37] border border-[#2A303B] text-[#E6E9EF] transition-colors cursor-pointer"
                  title="Hentikan & reset ke awal"
                >
                  <Square className="w-2.5 h-2.5" />
                </button>
              </div>
            )}

            {props.isRecording ? (
              <div className="px-2 py-0.5 rounded bg-[#D94B4B] text-white text-[10px] font-semibold whitespace-nowrap">
                Merekam
              </div>
            ) : (
              <div className="px-2 py-0.5 rounded bg-[#121418] border border-[#2A303B] text-[10px] text-[#C8CFD9] truncate max-w-[140px] 2xl:max-w-[200px]">
                {props.stageEmpty
                  ? 'Panggung kosong'
                  : props.actors.length > 1
                  ? `${props.actors.length} karakter`
                  : `${props.character.name} · ${getRigStatusLabel(props.character)}`}
              </div>
            )}
          </div>

          {/* Tengah: Property Bar Kamera, Fokus, Hadap & Mode Rig */}
          <div className="flex items-center gap-1 shrink-0 text-[10.5px]">
            <span className="text-[10px] text-[#8D96A5] pr-0.5 whitespace-nowrap">
              Kamera
            </span>
            {(
              [
                { id: 'front', label: 'Depan' },
                { id: 'side', label: 'Samping' },
                { id: 'top', label: 'Atas' },
                { id: 'face', label: 'Wajah' },
              ] as const
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => props.onCameraViewChange(cam.id)}
                className={`px-1.5 py-0.5 rounded text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  props.cameraView === cam.id
                    ? 'bg-[#4A90D9] text-[#121418] font-semibold'
                    : 'text-[#C8CFD9] hover:bg-[#272D37]'
                }`}
              >
                {cam.label}
              </button>
            ))}

            {props.onToggleAutoCameraFocus && (
              <button
                type="button"
                onClick={props.onToggleAutoCameraFocus}
                className={`px-1.5 py-0.5 rounded text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  props.autoCameraFocus !== false
                    ? 'bg-[#6CC4A1]/20 border border-[#6CC4A1]/60 text-[#9FE4C8]'
                    : 'text-[#8D96A5] hover:bg-[#272D37]'
                }`}
                title="Kamera 2.5D zoom-in & pan otomatis ke karakter yang berbicara atau beraksi"
              >
                Fokus Auto
              </button>
            )}

            <div className="h-3.5 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={props.onFlipFacing}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] text-[#E6E9EF] hover:bg-[#272D37] transition-colors cursor-pointer whitespace-nowrap"
              title="Balik arah hadap karakter (F)"
            >
              <FlipHorizontal2 className="w-3 h-3 text-[#E5A035]" />
              <span>{props.facing === 1 ? 'Kanan' : 'Kiri'}</span>
            </button>

            {props.onTidyActors && !props.stageEmpty && props.actors.length >= 2 && (
              <button
                type="button"
                onClick={props.onTidyActors}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] text-[#9FE4C8] bg-[#6CC4A1]/15 border border-[#6CC4A1]/40 hover:bg-[#6CC4A1]/25 transition-colors cursor-pointer whitespace-nowrap"
                title="Rapikan jarak semua karakter agar tidak bertumpuk"
              >
                <UnfoldHorizontal className="w-3 h-3 text-[#6CC4A1]" />
                <span>Rapikan</span>
              </button>
            )}

            <div className="h-3.5 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

            <div className="flex items-center rounded bg-[#121418] border border-[#2A303B] p-0.5">
              <button
                type="button"
                onClick={() => props.onControlModeChange('wayang')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  props.controlMode === 'wayang'
                    ? 'bg-[#E5A035] text-[#121418] font-semibold'
                    : 'text-[#8D96A5] hover:text-[#E6E9EF]'
                }`}
              >
                Wayang
              </button>
              <button
                type="button"
                onClick={() => props.onControlModeChange('detail')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  props.controlMode === 'detail'
                    ? 'bg-[#1F242C] text-[#E6E9EF]'
                    : 'text-[#8D96A5] hover:text-[#E6E9EF]'
                }`}
              >
                Detail
              </button>
            </div>
          </div>

          {/* Kanan: Rasio, Performa, Kendali Cepat, Ekspor & Mode Rekam */}
          <div className="flex items-center gap-1 shrink-0 whitespace-nowrap text-[10.5px]">
            <div className="flex items-center rounded bg-[#121418] border border-[#2A303B] p-0.5">
              {(['16:9', '9:16'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => props.onAspectRatioChange(r)}
                  className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                    props.aspectRatio === r
                      ? 'bg-[#E5A035] text-[#121418] font-semibold'
                      : 'text-[#C8CFD9] hover:bg-[#272D37]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {props.onToggleLightMode && (
              <button
                type="button"
                onClick={props.onToggleLightMode}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  props.options.lightMode
                    ? 'bg-[#6CC4A1]/25 border border-[#6CC4A1]/60 text-[#9FE4C8]'
                    : 'text-[#8D96A5] hover:bg-[#272D37]'
                }`}
                title="Mode ringan: matikan partikel cuaca & efek ekstra agar lancar di PC lawas (i3 gen 5)"
              >
                Ringan
              </button>
            )}
            {props.onToggleShowFps && (
              <button
                type="button"
                onClick={props.onToggleShowFps}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  props.options.showFps
                    ? 'bg-[#E5A035]/20 border border-[#E5A035]/60 text-[#F2C96B]'
                    : 'text-[#8D96A5] hover:bg-[#272D37]'
                }`}
                title="Tampilkan indikator kecepatan frame (FPS)"
              >
                FPS
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDalangPad((v) => !v)}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                showDalangPad
                  ? 'bg-[#E5A035]/20 border border-[#E5A035]/60 text-[#F2C96B]'
                  : 'text-[#C8CFD9] hover:bg-[#272D37]'
              }`}
              title="Buka atau tutup tombol kendali karakter cepat"
            >
              <Gamepad2 className="w-3 h-3 text-[#E5A035]" />
              <span>Kendali</span>
            </button>

            <div className="h-3.5 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

            <span className="text-[#8D96A5] text-[10px]">Ekspor:</span>
            <button
              type="button"
              disabled={!props.canExportStory}
              onClick={() => props.onExportVideo('story')}
              className="px-1.5 py-0.5 rounded bg-[#4A90D9] text-[#121418] text-[10px] font-semibold disabled:opacity-40 cursor-pointer"
              title="Rekam cerita dari adegan pertama (susun adegan dulu)"
            >
              Cerita
            </button>
            <button
              type="button"
              disabled={props.timeline.keyframes.length === 0}
              onClick={() => props.onExportVideo('timeline')}
              className="px-1.5 py-0.5 rounded bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] text-[10px] disabled:opacity-40 cursor-pointer"
              title="Rekam timeline dari detik 0"
            >
              Timeline
            </button>
            {props.onEnterRecordMode && (
              <button
                type="button"
                onClick={props.onEnterRecordMode}
                className="px-2 py-0.5 rounded bg-[#D94B4B] hover:bg-[#E25E5E] text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                title="Masuk Mode Rekam layar penuh tanpa panel (Spasi mulai/jeda, Esc keluar)"
              >
                Mode Rekam
              </button>
            )}
          </div>
        </div>

        {(props.character.sourceType === 'flat-png' || props.storyControls) && (
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {props.storyControls}
            {props.character.sourceType === 'flat-png' && (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#181B21] border border-[#E5A035]/50 text-[11px] text-[#E6E9EF]">
                <span className="text-[#C8CFD9]">PNG tunggal belum di-rig</span>
                <button
                  type="button"
                  onClick={props.onOpenPrepareRig}
                  className="text-[#E5A035] hover:text-[#F2BD62] font-semibold cursor-pointer"
                >
                  Siapkan Rig
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Bingkai video: hanya isi kanvas ini yang ikut diekspor */}
      <div className={`flex-1 relative min-h-0 flex items-center justify-center ${props.recordMode ? 'p-0 bg-black' : 'p-2'}`}>
        <div ref={areaRef} className="w-full h-full flex items-center justify-center">
          <div className={`relative ${props.recordMode ? '' : 'outline outline-1 outline-[#3B4352]'}`} style={{ width: frame.w, height: frame.h }}>
            <div ref={hostRef} className="w-full h-full overflow-hidden" />
            {props.options.showFps && fpsValue !== null && !props.recordMode && (
              <div className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono font-semibold text-[#9FE4C8] pointer-events-none">
                {fpsValue} FPS
              </div>
            )}
            {/* Garis batas aman (tidak ikut ke video) */}
            {!props.recordMode && (
              <div
                aria-hidden="true"
                className="absolute pointer-events-none border border-dashed border-white/25"
                style={
                  portrait
                    ? { top: '10%', bottom: '20%', left: '5%', right: '14%' }
                    : { inset: '5%' }
                }
              />
            )}
          </div>
        </div>

        {stageError && (
          <div className="absolute inset-0 z-30 bg-[#121418]/95 flex items-center justify-center p-6">
            <div className="max-w-sm w-full rounded-xl bg-[#181B21] border border-[#2A303B] p-5 space-y-3 text-center">
              <div className="text-sm font-semibold text-[#E6E9EF]">
                Panggung Animasi Gagal Dimuat
              </div>
              <div className="text-xs text-[#8D96A5] leading-relaxed">
                {stageError}
              </div>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#E5A035] hover:bg-[#EFB04B] text-[#121418] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Panel Kendali Cepat (tertutup bawaan, melayang di bawah hanya saat tombol Kendali di atas aktif) */}
      {!props.recordMode && showDalangPad && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-2 max-w-[96%] flex justify-center pointer-events-auto">
          <DalangControlPad
            disabled={props.character.sourceType === 'flat-png'}
            actors={props.actors}
            activeActorId={props.activeActorId}
            activeActorLabel={props.activeActorLabel}
            movement={props.movement}
            bones={props.character.rig.bones}
            transform={props.transform}
            pose={props.pose}
            onSelectActor={props.onSelectActor}
            onMovementChange={props.onMovementChange}
            onMoveBody={props.onMoveBody}
            onAdjustArm={props.onAdjustArm}
            onAdjustHead={props.onAdjustHead}
            onCenterHead={props.onCenterHead}
            onResetTransform={props.onResetTransform}
            onResetPose={props.onResetPose}
            onFlipFacing={props.onFlipFacing}
            onClose={() => setShowDalangPad(false)}
          />
        </div>
      )}
    </div>
  );
});

PuppetStageViewport.displayName = 'PuppetStageViewport';
