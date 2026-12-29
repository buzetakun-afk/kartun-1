import React, { useRef, useState } from 'react';
import { MessageSquare, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  BoneId,
  CharacterAsset,
  ControlMode,
  ExpressionId,
  MoodMusicId,
  MovementId,
  PoseMap,
  RootTransform,
  StoryStep,
} from '../types/puppet';
import { EXPRESSION_META, MOVEMENT_META } from '../engine/animations';
import { clampBoneAngle } from '../engine/skeleton';
import { StoryPanel } from './StoryPanel';

interface ControlsPanelProps {
  character: CharacterAsset;
  activeActorLabel?: string;
  controlMode: ControlMode;
  transform: RootTransform;
  pose: PoseMap;
  selectedBoneId: BoneId | null;
  expression: ExpressionId;
  movement: MovementId;
  movementSpeed: number;
  speechText: string;
  showSpeechBubble: boolean;
  onTransformChange: (transform: RootTransform, commit: boolean, skipHistory?: boolean) => void;
  onResetTransform: () => void;
  onPoseChange: (pose: PoseMap, changedBone: BoneId, commit: boolean, skipHistory?: boolean) => void;
  onInteractionStart?: () => void;
  onSelectBone: (boneId: BoneId) => void;
  onResetPose: () => void;
  onExpressionChange: (expr: ExpressionId) => void;
  onMovementChange: (mov: MovementId) => void;
  onMovementSpeedChange: (speed: number) => void;
  onSpeechTextChange: (text: string) => void;
  onToggleSpeechBubble: (show: boolean) => void;
  onToggleFaceOverlay: (enabled: boolean) => void;
  characters: CharacterAsset[];
  activeStageCharacterIds?: string[];
  storyRawText: string;
  storySteps: StoryStep[];
  storyStepIndex: number;
  isStoryPlaying: boolean;
  storySpeed: number;
  onStorySpeedChange: (speed: number) => void;
  onStoryRawTextChange: (text: string) => void;
  onStoryStepsChange: (steps: StoryStep[]) => void;
  onStoryPlayToggle: () => void;
  onStoryNextStep: () => void;
  onStoryStopReset: () => void;
  onNewVideo: () => void;
  onStoryJumpToStep: (index: number) => void;
  onSyncStoryTimeline?: (steps: StoryStep[]) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  bgmEnabled: boolean;
  bgmVolume: number;
  onToggleBgm: () => void;
  onBgmVolumeChange: (volume: number) => void;
  onPreviewBgm: (mood: MoodMusicId) => void;
  onSpeakNow: (text: string) => void;
  batchTts?: {
    busy: boolean;
    done: number;
    total: number;
    failed: number;
    skipped: number;
    current: string;
    message: string;
    onRun: (mode: 'missing' | 'regenerate-tts') => void;
    onCancel: () => void;
  };
  controlledTab?: 'dalang' | 'naskah' | 'detail';
  onControlledTabChange?: (tab: 'dalang' | 'naskah' | 'detail') => void;
  hideTabBar?: boolean;
}

const JOINT_ORDER: Array<{ id: BoneId; label: string }> = [
  { id: 'head', label: 'Kepala' },
  { id: 'body', label: 'Tubuh / Badan' },
  { id: 'leftUpperArm', label: 'Lengan Kiri' },
  { id: 'leftForearm', label: 'Siku Kiri' },
  { id: 'leftHand', label: 'Pergelangan Kiri' },
  { id: 'rightUpperArm', label: 'Lengan Kanan' },
  { id: 'rightForearm', label: 'Siku Kanan' },
  { id: 'rightHand', label: 'Pergelangan Kanan' },
  { id: 'leftThigh', label: 'Kaki Kiri' },
  { id: 'leftShin', label: 'Lutut Kiri' },
  { id: 'leftFoot', label: 'Telapak Kiri' },
  { id: 'rightThigh', label: 'Kaki Kanan' },
  { id: 'rightShin', label: 'Lutut Kanan' },
  { id: 'rightFoot', label: 'Telapak Kanan' },
];

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  character,
  activeActorLabel,
  transform,
  pose,
  selectedBoneId,
  expression,
  movement,
  movementSpeed,
  speechText,
  showSpeechBubble,
  onTransformChange,
  onResetTransform,
  onPoseChange,
  onInteractionStart,
  onSelectBone,
  onResetPose,
  onExpressionChange,
  onMovementChange,
  onMovementSpeedChange,
  onSpeechTextChange,
  onToggleSpeechBubble,
  onToggleFaceOverlay,
  characters,
  activeStageCharacterIds,
  storyRawText,
  storySteps,
  storyStepIndex,
  isStoryPlaying,
  storySpeed,
  onStorySpeedChange,
  onStoryRawTextChange,
  onStoryStepsChange,
  onStoryPlayToggle,
  onStoryNextStep,
  onStoryStopReset,
  onNewVideo,
  onStoryJumpToStep,
  onSyncStoryTimeline,
  voiceEnabled,
  onToggleVoice,
  bgmEnabled,
  bgmVolume,
  onToggleBgm,
  onBgmVolumeChange,
  onPreviewBgm,
  onSpeakNow,
  batchTts,
  controlledTab,
  onControlledTabChange,
  hideTabBar = false,
}) => {
  const [internalTab, setInternalTab] = useState<'dalang' | 'naskah' | 'detail'>('naskah');
  const [showMore, setShowMore] = useState(false);
  const tab = controlledTab ?? internalTab;
  const setTab = (next: 'dalang' | 'naskah' | 'detail') => {
    if (onControlledTabChange) onControlledTabChange(next);
    else setInternalTab(next);
  };
  const isFlatPng = character.sourceType === 'flat-png';
  const latestTransformRef = useRef(transform);
  latestTransformRef.current = transform;
  const latestPoseRef = useRef(pose);
  latestPoseRef.current = pose;

  const updateBone = (boneId: BoneId, rawDeg: number, commit: boolean, skipHistory = false) => {
    const clamped = Number(
      clampBoneAngle(character.rig.bones, boneId, rawDeg).toFixed(1)
    );
    const nextPose = { ...latestPoseRef.current, [boneId]: clamped };
    latestPoseRef.current = nextPose;
    onPoseChange(nextPose, boneId, commit, skipHistory);
  };

  return (
    <aside
      className={
        hideTabBar
          ? 'w-full flex-1 bg-[#181B21] flex flex-col min-h-0'
          : 'w-[340px] shrink-0 bg-[#181B21] border-l border-[#2A303B] flex flex-col min-h-0'
      }
    >
      {/* Mode Dalang, Naskah Cerita, dan Detail 14 Sendi */}
      {!hideTabBar ? (
        <div className="p-1.5 border-b border-[#2A303B]">
          <div className="flex gap-0.5 p-0.5 rounded bg-[#121418]">
            {showMore && (
            <button
              type="button"
              onClick={() => setTab('dalang')}
              className={`px-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'dalang'
                  ? 'bg-[#1F242C] text-[#E6E9EF]'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              Dalang
            </button>
            )}
            <button
              type="button"
              onClick={() => setTab('naskah')}
              className={`flex-1 px-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'naskah'
                  ? 'bg-[#E5A035] text-[#121418] font-semibold'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              Naskah
            </button>
            {showMore && (
            <button
              type="button"
              onClick={() => setTab('detail')}
              className={`px-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'detail'
                  ? 'bg-[#1F242C] text-[#E6E9EF]'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              Sendi
            </button>
            )}
            <button
              type="button"
              aria-expanded={showMore}
              onClick={() => {
                setShowMore((v) => !v);
                setTab('naskah');
              }}
              className="px-2 py-1 rounded text-[10px] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer whitespace-nowrap"
            >
              {showMore ? 'Ringkas ▴' : 'Lainnya ▾'}
            </button>
          </div>
        </div>
      ) : tab !== 'naskah' ? (
        <div className="p-1.5 border-b border-[#2A303B]">
          <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded bg-[#121418]">
            <button
              type="button"
              onClick={() => setTab('dalang')}
              className={`px-2 py-1 rounded text-[10.5px] font-medium transition-colors cursor-pointer ${
                tab === 'dalang'
                  ? 'bg-[#E5A035] text-[#121418] font-semibold'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              Ekspresi & Gerak
            </button>
            <button
              type="button"
              onClick={() => setTab('detail')}
              className={`px-2 py-1 rounded text-[10.5px] font-medium transition-colors cursor-pointer ${
                tab === 'detail'
                  ? 'bg-[#E5A035] text-[#121418] font-semibold'
                  : 'text-[#8D96A5] hover:text-[#E6E9EF]'
              }`}
            >
              14 Sendi & Suara
            </button>
          </div>
        </div>
      ) : null}

      {tab === 'naskah' ? (
        <div className="flex-1 min-h-0">
          <StoryPanel
            characters={characters}
            activeCharacterId={character.id}
            activeStageCharacterIds={activeStageCharacterIds}
            rawText={storyRawText}
            steps={storySteps}
            currentStepIndex={storyStepIndex}
            isStoryPlaying={isStoryPlaying}
            storySpeed={storySpeed}
            onStorySpeedChange={onStorySpeedChange}
            voiceEnabled={voiceEnabled}
            onToggleVoice={onToggleVoice}
            bgmEnabled={bgmEnabled}
            bgmVolume={bgmVolume}
            onToggleBgm={onToggleBgm}
            onBgmVolumeChange={onBgmVolumeChange}
            onPreviewBgm={onPreviewBgm}
            onRawTextChange={onStoryRawTextChange}
            onStepsChange={onStoryStepsChange}
            onPlayToggle={onStoryPlayToggle}
            onNextStep={onStoryNextStep}
            onStopReset={onStoryStopReset}
            onNewVideo={onNewVideo}
            onJumpToStep={onStoryJumpToStep}
            onSyncTimeline={onSyncStoryTimeline}
            batchTts={batchTts}
          />
        </div>
      ) : (
        <>
          <div className="px-2.5 py-1.5 border-b border-[#2A303B] bg-[#14171D] flex items-center justify-between text-[10px]">
            <span className="text-[#8D96A5]">Karakter</span>
            <span className="font-semibold text-[#E5A035] truncate max-w-[125px]">
              {activeActorLabel ?? character.name}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-3 min-h-0">
        {tab === 'dalang' && (
          <>
            {/* Ekspresi Wajah */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
                  Ekspresi Wajah
                </h3>
                {character.sourceType === 'cutout-rig' && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#8D96A5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={character.rig.faceOverlay.enabled}
                      onChange={(e) => onToggleFaceOverlay(e.target.checked)}
                      className="accent-[#E5A035]"
                    />
                    <span>Lapisan Wajah</span>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1">
                {EXPRESSION_META.map((item) => {
                  const isActive = expression === item.id;
                  const canStop = isActive && item.id !== 'neutral';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onExpressionChange(item.id)}
                      title={
                        canStop
                          ? `Klik lagi untuk menghentikan ${item.label.toLowerCase()}`
                          : item.label
                      }
                      className={`px-2 py-1.5 rounded border text-[10.5px] font-medium flex items-center justify-between gap-1 text-left transition-colors cursor-pointer ${
                        isActive
                          ? item.id === 'neutral'
                            ? 'bg-[#4A90D9] border-[#4A90D9] text-[#121418] font-semibold'
                            : 'bg-[#E5A035] border-[#E5A035] text-[#121418] font-semibold'
                          : 'bg-[#1F242C] hover:bg-[#272D37] border-[#2A303B] text-[#E6E9EF]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {canStop && (
                        <span className="text-[9px] font-normal opacity-80 shrink-0">
                          Stop
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {expression !== 'neutral' && (
                <p className="text-[10px] text-[#8D96A5]">
                  Klik lagi atau pilih Normal untuk berhenti.
                </p>
              )}
            </section>

            <div className="border-t border-[#2A303B]" />

            {/* Balon Kata / Dialog Cepat + Suara */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[11px] font-semibold text-[#E6E9EF] inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3 text-[#4A90D9]" />
                  <span>Balon Dialog</span>
                </h3>
                <label className="inline-flex items-center gap-1 text-[10px] text-[#8D96A5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSpeechBubble}
                    onChange={(e) => onToggleSpeechBubble(e.target.checked)}
                    className="accent-[#4A90D9]"
                  />
                  <span>Tampil</span>
                </label>
              </div>
              <textarea
                rows={2}
                placeholder="Tulis ucapan karakter..."
                value={speechText}
                onChange={(e) => onSpeechTextChange(e.target.value)}
                className="w-full bg-[#121418] border border-[#2A303B] rounded px-2 py-1 text-[11px] text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9] resize-none"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleVoice}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                    voiceEnabled
                      ? 'bg-[#4A90D9]/20 border-[#4A90D9] text-[#E6E9EF]'
                      : 'bg-[#121418] border-[#2A303B] text-[#8D96A5]'
                  }`}
                  title="Nyalakan atau matikan suara karakter"
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-3 h-3 text-[#4A90D9]" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                  <span>{voiceEnabled ? 'Suara On' : 'Suara Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSpeakNow(speechText || 'Halo!')}
                  className="flex-1 px-2 py-1 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] font-medium text-[#E5A035] cursor-pointer whitespace-nowrap"
                >
                  Ucapkan
                </button>
              </div>
            </section>

            <div className="border-t border-[#2A303B]" />

            {/* Aksi / Gerakan Otomatis */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
                  Aksi Cepat
                </h3>
                <button
                  type="button"
                  onClick={onResetPose}
                  disabled={isFlatPng}
                  className="inline-flex items-center gap-1 text-[11px] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-40 cursor-pointer"
                  title="Reset pose (R)"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Pose</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {MOVEMENT_META.map((item) => {
                  const isActive = movement === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onMovementChange(item.id)}
                      className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors cursor-pointer ${
                        isActive
                          ? item.id === 'stop'
                            ? 'bg-[#D94B4B]/20 border-[#D94B4B] text-[#E6E9EF]'
                            : 'bg-[#4A90D9] border-[#4A90D9] text-[#121418] font-semibold'
                          : 'bg-[#1F242C] hover:bg-[#272D37] border-[#2A303B] text-[#E6E9EF]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8D96A5]">Kecepatan</span>
                  <span className="font-mono tabular-nums text-[#C8CFD9]">
                    {movementSpeed.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2.2}
                  step={0.05}
                  value={movementSpeed}
                  onChange={(e) => onMovementSpeedChange(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </section>

            <div className="border-t border-[#2A303B]" />

            {/* Posisi & Skala ringkas */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
                  Posisi & Ukuran
                </h3>
                <button
                  type="button"
                  onClick={onResetTransform}
                  className="inline-flex items-center gap-1 text-[11px] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8D96A5]">Skala</span>
                  <span className="font-mono tabular-nums text-[#C8CFD9]">
                    {transform.scale.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={2.4}
                  step={0.01}
                  value={transform.scale}
                  onPointerDown={() => onInteractionStart?.()}
                  onKeyDown={(e) => {
                    if (
                      !e.repeat &&
                      (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End')
                    ) {
                      onInteractionStart?.();
                    }
                  }}
                  onChange={(e) => {
                    const next = { ...latestTransformRef.current, scale: Number(e.target.value) };
                    latestTransformRef.current = next;
                    onTransformChange(next, false, true);
                  }}
                  onPointerUp={() => onTransformChange(latestTransformRef.current, true, true)}
                  className="w-full studio-slider"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8D96A5] block">Posisi X</span>
                  <input
                    type="number"
                    value={Math.round(transform.x)}
                    onChange={(e) =>
                      onTransformChange(
                        { ...transform, x: Number(e.target.value) || 0 },
                        true
                      )
                    }
                    className="w-full bg-[#121418] border border-[#2A303B] rounded px-2 py-1 text-xs font-mono tabular-nums text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8D96A5] block">Posisi Y</span>
                  <input
                    type="number"
                    value={Math.round(transform.y)}
                    onChange={(e) =>
                      onTransformChange(
                        { ...transform, y: Number(e.target.value) || 0 },
                        true
                      )
                    }
                    className="w-full bg-[#121418] border border-[#2A303B] rounded px-2 py-1 text-xs font-mono tabular-nums text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                  />
                </label>
              </div>
            </section>
          </>
        )}

        {tab === 'detail' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
                Kontrol 14 Sendi
              </h3>
              <button
                type="button"
                onClick={onResetPose}
                disabled={isFlatPng}
                className="inline-flex items-center gap-1 text-[11px] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Pose</span>
              </button>
            </div>

            {isFlatPng ? (
              <div className="rounded-md bg-[#121418] border border-[#2A303B] p-3 text-xs text-[#8D96A5] leading-relaxed">
                Gambar ini masih berupa PNG datar tunggal. Buka{' '}
                <span className="text-[#E5A035] font-medium">Siapkan Rig</span>{' '}
                di panel kiri untuk memotong bagian tubuh.
              </div>
            ) : (
              <div className="space-y-2">
                {JOINT_ORDER.map((item) => {
                  const bone = character.rig.bones.find((b) => b.id === item.id);
                  if (!bone) return null;
                  const value = pose[item.id] ?? 0;
                  const isSelected = selectedBoneId === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectBone(item.id)}
                      className={`rounded px-2 py-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1F242C] ring-1 ring-[#E5A035]/50'
                          : 'hover:bg-[#1C2027]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className={isSelected ? 'text-[#E5A035] font-medium' : 'text-[#C8CFD9]'}>
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums text-[#8D96A5]">
                          {value.toFixed(0)}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={bone.minDeg}
                        max={bone.maxDeg}
                        step={1}
                        value={value}
                        onPointerDown={() => onInteractionStart?.()}
                        onKeyDown={(e) => {
                          if (
                            !e.repeat &&
                            (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End')
                          ) {
                            onInteractionStart?.();
                          }
                        }}
                        onChange={(e) => updateBone(item.id, Number(e.target.value), false, true)}
                        onPointerUp={() =>
                          updateBone(item.id, latestPoseRef.current[item.id] ?? 0, true, true)
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
        </>
      )}
    </aside>
  );
};
