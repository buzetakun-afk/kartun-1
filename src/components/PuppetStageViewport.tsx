import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { FlipHorizontal2, RotateCcw } from 'lucide-react';
import {
  BoneId,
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
import { DalangControlPad } from './DalangControlPad';

export interface PuppetStageHandle {
  resetCamera: () => void;
  startCapture: (width: number, height: number) => HTMLCanvasElement;
  stopCapture: () => void;
  setZoom: (zoom: number) => void;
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
  playheadTime: number;
  timeline: TimelineClip;
  isRecording: boolean;
  onTransformChange: (transform: RootTransform, commit: boolean) => void;
  onPoseChange: (pose: PoseMap, changedBone: BoneId, commit: boolean) => void;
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
  onMoveProp: (propId: string, x: number, y: number, commit: boolean) => void;
  onZoomChange: (zoom: number) => void;
  onTimeTick: (nextTime: number, wrapped: boolean) => void;
  onOpenPrepareRig: () => void;
  onCameraViewChange: (view: CameraViewId) => void;
  onFlipFacing: () => void;
  onControlModeChange: (mode: ControlMode) => void;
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
    startCapture: (w: number, h: number) => {
      if (!stageRef.current) throw new Error('Panggung belum siap.');
      return stageRef.current.startCapture(w, h);
    },
    stopCapture: () => stageRef.current?.stopCapture(),
    setZoom: (z: number) => stageRef.current?.setZoom(z),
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
    };

    const stage = new PixiPuppetStage(el, initial, {
      onTransformChange: (t, commit) =>
        callbacksRef.current.onTransformChange(t, commit),
      onPoseChange: (p, bone, commit) =>
        callbacksRef.current.onPoseChange(p, bone, commit),
      onSelectBone: (id) => callbacksRef.current.onSelectBone(id),
      onSelectCharacter: (sel) => callbacksRef.current.onSelectCharacter(sel),
      onSelectActor: (id) => callbacksRef.current.onSelectActor(id),
      onSelectProp: (id) => callbacksRef.current.onSelectProp(id),
      onMoveProp: (id, x, y, commit) =>
        callbacksRef.current.onMoveProp(id, x, y, commit),
      onZoomChange: (z) => callbacksRef.current.onZoomChange(z),
      onTimeTick: (nt, wrapped) => callbacksRef.current.onTimeTick(nt, wrapped),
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
  ]);

  return (
    <div className="flex-1 relative min-w-0 min-h-0 bg-[#121418] overflow-hidden">
      {/* Bingkai video: hanya isi kanvas ini yang ikut diekspor */}
      <div ref={areaRef} className="absolute inset-x-2 top-24 bottom-11 flex items-center justify-center">
        <div className="relative outline outline-1 outline-[#3B4352]" style={{ width: frame.w, height: frame.h }}>
          <div ref={hostRef} className="w-full h-full overflow-hidden" />
          {/* Garis batas aman (tidak ikut ke video) */}
          <div
            aria-hidden="true"
            className="absolute pointer-events-none border border-dashed border-white/25"
            style={
              portrait
                ? { top: '10%', bottom: '20%', left: '5%', right: '14%' }
                : { inset: '5%' }
            }
          />
        </div>
      </div>

      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1 rounded-lg bg-[#181B21]/92 border border-[#2A303B] whitespace-nowrap text-xs">
        {(['16:9', '9:16'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => props.onAspectRatioChange(r)}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              props.aspectRatio === r ? 'bg-[#E5A035] text-[#121418] font-semibold' : 'text-[#C8CFD9] hover:bg-[#272D37]'
            }`}
          >
            {r}
          </button>
        ))}
        <span className="text-[#8D96A5] pl-2">Ekspor video:</span>
        <button
          type="button"
          disabled={!props.canExportStory}
          onClick={() => props.onExportVideo('story')}
          className="px-2 py-0.5 rounded bg-[#4A90D9] text-[#121418] font-semibold disabled:opacity-40 cursor-pointer"
          title="Rekam cerita dari adegan pertama (susun adegan dulu)"
        >
          Cerita
        </button>
        <button
          type="button"
          disabled={props.timeline.keyframes.length === 0}
          onClick={() => props.onExportVideo('timeline')}
          className="px-2 py-0.5 rounded bg-[#1F242C] border border-[#2A303B] text-[#E6E9EF] disabled:opacity-40 cursor-pointer"
          title="Rekam timeline dari detik 0"
        >
          Timeline
        </button>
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

      {/* Floating Director Bar: Kamera (Depan/Samping/Wajah), Balik Arah & Mode Kontrol */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#181B21]/92 border border-[#2A303B] shadow-lg backdrop-blur-sm">
        <span className="text-[11px] text-[#8D96A5] pl-1 pr-0.5 whitespace-nowrap">
          Kamera
        </span>
        {(
          [
            { id: 'front', label: 'Depan' },
            { id: 'side', label: 'Samping' },
            { id: 'face', label: 'Wajah' },
          ] as const
        ).map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => props.onCameraViewChange(cam.id)}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              props.cameraView === cam.id
                ? 'bg-[#4A90D9] text-[#121418] font-semibold'
                : 'text-[#C8CFD9] hover:bg-[#272D37]'
            }`}
          >
            {cam.label}
          </button>
        ))}

        <div className="h-4 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={props.onFlipFacing}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-[#E6E9EF] hover:bg-[#272D37] transition-colors cursor-pointer whitespace-nowrap"
          title="Balik arah hadap karakter (F)"
        >
          <FlipHorizontal2 className="w-3 h-3 text-[#E5A035]" />
          <span>{props.facing === 1 ? 'Hadap Kanan' : 'Hadap Kiri'}</span>
        </button>

        <div className="h-3.5 w-px bg-[#2A303B] mx-0.5" aria-hidden="true" />

        <div className="flex items-center rounded bg-[#121418] p-0.5">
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

      {/* Rekaman & status karakter */}
      {props.isRecording && (
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#D94B4B] text-white text-[10px] font-semibold pointer-events-none">
          Merekam Langsung
        </div>
      )}

      {/* Penanda jujur PNG datar belum di-rig */}
      {props.character.sourceType === 'flat-png' && (
        <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#181B21]/95 border border-[#E5A035]/50 text-xs text-[#E6E9EF]">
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

      {/* Kontrol Tombol Dalang Mudah (1 Klik & Multi-Karakter) */}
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
      />

      {/* Info ringkas kiri atas */}
      {!props.isRecording && (
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#121418]/75 text-[10px] text-[#E6E9EF]/90 pointer-events-none backdrop-blur-xs">
          {props.actors.length > 1
            ? `${props.actors.length} karakter di panggung · Klik karakter untuk memilih`
            : `${props.character.name} · ${getRigStatusLabel(props.character)}`}
        </div>
      )}
    </div>
  );
});

PuppetStageViewport.displayName = 'PuppetStageViewport';
