import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  FlipHorizontal2,
  Gamepad2,
  RotateCcw,
} from 'lucide-react';
import {
  BoneDefinition,
  BoneId,
  MovementId,
  PoseMap,
  RootTransform,
  StageActor,
} from '../types/puppet';
import { clampBoneAngle } from '../engine/skeleton';

interface DalangControlPadProps {
  disabled: boolean;
  actors: StageActor[];
  activeActorId: string;
  activeActorLabel: string;
  movement: MovementId;
  bones: BoneDefinition[];
  transform: RootTransform;
  pose: PoseMap;
  onSelectActor: (instanceId: string) => void;
  onMovementChange: (mov: MovementId) => void;
  onMoveBody: (dx: number, dy: number, commit: boolean) => void;
  onAdjustArm: (side: 'left' | 'right', deltaLift: number, commit: boolean) => void;
  onAdjustHead: (deltaDeg: number, commit: boolean) => void;
  onCenterHead: () => void;
  onResetTransform: () => void;
  onResetPose: () => void;
  onFlipFacing: () => void;
}

interface HoldButtonProps {
  onStep: (commit: boolean, factor: number) => void;
  disabled?: boolean;
  title?: string;
  className?: string;
  children: React.ReactNode;
}

const HoldButton: React.FC<HoldButtonProps> = ({
  onStep,
  disabled,
  title,
  className = '',
  children,
}) => {
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  const stop = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    return () => stop();
  }, []);

  const startLoop = (now: number) => {
    lastTimeRef.current = now;
    const tick = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - lastTimeRef.current) / 1000));
      lastTimeRef.current = t;
      const factor = Math.max(0.15, dt * 20);
      stepRef.current(false, factor);
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onPointerDown={(e) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        stepRef.current(true, 1);
        stop();
        startLoop(performance.now());
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        stop();
      }}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      className={`select-none touch-none cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors ${className}`}
    >
      {children}
    </button>
  );
};

export function applyArmLiftDelta(
  bones: BoneDefinition[],
  pose: PoseMap,
  side: 'left' | 'right',
  deltaLift: number
): PoseMap {
  const isLeft = side === 'left';
  const upperId: BoneId = isLeft ? 'leftUpperArm' : 'rightUpperArm';
  const foreId: BoneId = isLeft ? 'leftForearm' : 'rightForearm';
  // Left arm lifts outward/up with POSITIVE angle; right arm lifts with NEGATIVE angle.
  // Keep forearm gently aligned instead of curling the elbow back downward!
  const upperDelta = isLeft ? deltaLift : -deltaLift;
  const nextUpper = clampBoneAngle(bones, upperId, (pose[upperId] ?? 0) + upperDelta);
  const currentFore = pose[foreId] ?? 0;
  const softenedFore = currentFore * 0.92;
  const nextFore = clampBoneAngle(bones, foreId, softenedFore);
  return {
    ...pose,
    [upperId]: Number(nextUpper.toFixed(1)),
    [foreId]: Number(nextFore.toFixed(1)),
  };
}

const SIMPLE_ACTIONS: Array<{ id: MovementId; label: string }> = [
  { id: 'idle', label: 'Diam' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'jump', label: 'Lompat' },
  { id: 'wave', label: 'Lambai' },
  { id: 'dance', label: 'Joget' },
  { id: 'stop', label: 'Berhenti' },
];

export const DalangControlPad: React.FC<DalangControlPadProps> = ({
  disabled,
  actors,
  activeActorId,
  activeActorLabel,
  movement,
  onSelectActor,
  onMovementChange,
  onMoveBody,
  onAdjustArm,
  onResetTransform,
  onResetPose,
  onFlipFacing,
}) => {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#181B21]/95 hover:bg-[#232833] border border-[#2A303B] text-[10.5px] font-semibold text-[#E6E9EF] shadow-lg backdrop-blur-sm cursor-pointer"
      >
        <Gamepad2 className="w-3 h-3 text-[#E5A035]" />
        <span>Kendali</span>
      </button>
    );
  }

  const moveBtn =
    'inline-flex items-center justify-center gap-0.5 px-1.5 h-6 rounded bg-[#1F242C] hover:bg-[#2A313D] active:bg-[#4A90D9] active:text-[#121418] border border-[#2A303B] text-[10.5px] font-medium text-[#E6E9EF] whitespace-nowrap';

  return (
    <div
      className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 max-w-[97%] rounded-lg bg-[#181B21]/92 border border-[#2A303B] shadow-xl backdrop-blur-sm px-2 py-1.5 space-y-1"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Baris Atas: Karakter aktif & pemilih cepat */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
          <Gamepad2 className="w-3 h-3 text-[#E5A035] shrink-0" />
          <span className="text-[10px] text-[#8D96A5] shrink-0">Atur:</span>
          {actors.length > 1 ? (
            actors.map((a) => {
              const isSel = a.instanceId === activeActorId;
              return (
                <button
                  key={a.instanceId}
                  type="button"
                  onClick={() => onSelectActor(a.instanceId)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-[#E5A035] text-[#121418] font-semibold'
                      : 'bg-[#121418] text-[#C8CFD9] hover:text-white border border-[#2A303B]'
                  }`}
                >
                  {a.label}
                </button>
              );
            })
          ) : (
            <span className="text-[10px] font-semibold text-[#E6E9EF] truncate">
              {activeActorLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-0.5 text-[10px] text-[#8D96A5] hover:text-[#E6E9EF] shrink-0 cursor-pointer"
          title="Sembunyikan tombol kendali"
        >
          <span>Tutup</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Baris Tengah: Gerak Arah Kompak */}
      <div className="flex items-center justify-center flex-wrap gap-1">
        <HoldButton
          onStep={(c, f) => onMoveBody(-11 * f, 0, c)}
          title="Geser / Jalan Kiri (tahan atau pakai A / ←)"
          className={moveBtn}
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Kiri</span>
        </HoldButton>
        <HoldButton
          onStep={(c, f) => onMoveBody(0, -11 * f, c)}
          title="Naik / Lompat (tahan atau pakai W / ↑)"
          className={moveBtn}
        >
          <ArrowUp className="w-3 h-3" />
          <span>Naik</span>
        </HoldButton>
        <HoldButton
          onStep={(c, f) => onMoveBody(0, 11 * f, c)}
          title="Turun (tahan atau pakai S / ↓)"
          className={moveBtn}
        >
          <ArrowDown className="w-3 h-3" />
          <span>Turun</span>
        </HoldButton>
        <HoldButton
          onStep={(c, f) => onMoveBody(11 * f, 0, c)}
          title="Geser / Jalan Kanan (tahan atau pakai D / →)"
          className={moveBtn}
        >
          <span>Kanan</span>
          <ArrowRight className="w-3 h-3" />
        </HoldButton>

        <div className="h-4 w-px bg-[#2A303B] mx-0.5 hidden sm:block" aria-hidden="true" />

        <button
          type="button"
          onClick={onFlipFacing}
          className={`${moveBtn} cursor-pointer`}
          title="Balik arah hadap (F)"
        >
          <FlipHorizontal2 className="w-3 h-3 text-[#E5A035]" />
          <span>Balik</span>
        </button>

        <div className="inline-flex items-center rounded border border-[#2A303B] overflow-hidden">
          <span className="px-1.5 h-6 inline-flex items-center bg-[#14171D] text-[10px] text-[#C8CFD9] whitespace-nowrap">
            Tgn Kr
          </span>
          <HoldButton
            disabled={disabled}
            onStep={(c, f) => onAdjustArm('left', 9 * f, c)}
            title="Angkat tangan kiri (tahan)"
            className="px-1.5 h-6 bg-[#1F242C] hover:bg-[#2A313D] active:bg-[#E5A035] active:text-[#121418] text-[#E6E9EF] border-l border-[#2A303B] flex items-center justify-center"
          >
            <ArrowUp className="w-3 h-3" />
          </HoldButton>
          <HoldButton
            disabled={disabled}
            onStep={(c, f) => onAdjustArm('left', -9 * f, c)}
            title="Turunkan tangan kiri (tahan)"
            className="px-1.5 h-6 bg-[#1F242C] hover:bg-[#2A313D] active:bg-[#4A90D9] active:text-[#121418] text-[#E6E9EF] border-l border-[#2A303B] flex items-center justify-center"
          >
            <ArrowDown className="w-3 h-3" />
          </HoldButton>
        </div>

        <div className="inline-flex items-center rounded border border-[#2A303B] overflow-hidden">
          <span className="px-1.5 h-6 inline-flex items-center bg-[#14171D] text-[10px] text-[#C8CFD9] whitespace-nowrap">
            Tgn Kn
          </span>
          <HoldButton
            disabled={disabled}
            onStep={(c, f) => onAdjustArm('right', 9 * f, c)}
            title="Angkat tangan kanan (tahan)"
            className="px-1.5 h-6 bg-[#1F242C] hover:bg-[#2A313D] active:bg-[#E5A035] active:text-[#121418] text-[#E6E9EF] border-l border-[#2A303B] flex items-center justify-center"
          >
            <ArrowUp className="w-3 h-3" />
          </HoldButton>
          <HoldButton
            disabled={disabled}
            onStep={(c, f) => onAdjustArm('right', -9 * f, c)}
            title="Turunkan tangan kanan (tahan)"
            className="px-1.5 h-6 bg-[#1F242C] hover:bg-[#2A313D] active:bg-[#4A90D9] active:text-[#121418] text-[#E6E9EF] border-l border-[#2A303B] flex items-center justify-center"
          >
            <ArrowDown className="w-3 h-3" />
          </HoldButton>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetTransform();
            if (!disabled) onResetPose();
          }}
          className={`${moveBtn} cursor-pointer text-[#C8CFD9]`}
          title="Kembalikan posisi & pose ke awal"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Baris Bawah: Gerakan Otomatis 1 Klik */}
      <div className="flex items-center justify-center flex-wrap gap-1 pt-1 border-t border-[#2A303B]">
        {SIMPLE_ACTIONS.map((act) => {
          const isActive = movement === act.id;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => onMovementChange(act.id)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? act.id === 'stop'
                    ? 'bg-[#D94B4B]/25 border border-[#D94B4B] text-[#E6E9EF]'
                    : 'bg-[#4A90D9] text-[#121418] font-semibold'
                  : 'bg-[#121418] hover:bg-[#232833] text-[#C8CFD9] border border-[#2A303B]'
              }`}
            >
              {act.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
