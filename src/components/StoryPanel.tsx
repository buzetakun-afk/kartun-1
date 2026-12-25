import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Edit3,
  FileText,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CharacterAsset,
  ExpressionId,
  MovementId,
  StoryActionType,
  StoryStep,
} from '../types/puppet';
import { VoiceRow } from './VoiceRow';
import { EXPRESSION_META, MOVEMENT_META } from '../engine/animations';
import {
  DEFAULT_SAMPLE_STORY,
  estimateStepDuration,
  formatStoryStepSummary,
  getShortCharacterName,
  makeStoryStepId,
  parseStoryScript,
  STORY_ACTION_OPTIONS,
} from '../engine/storyScript';

interface StoryPanelProps {
  characters: CharacterAsset[];
  activeCharacterId: string;
  rawText: string;
  steps: StoryStep[];
  currentStepIndex: number;
  isStoryPlaying: boolean;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onRawTextChange: (text: string) => void;
  onStepsChange: (steps: StoryStep[]) => void;
  onPlayToggle: () => void;
  onNextStep: () => void;
  onStopReset: () => void;
  onJumpToStep: (index: number) => void;
}

export const StoryPanel: React.FC<StoryPanelProps> = ({
  characters,
  activeCharacterId,
  rawText,
  steps,
  currentStepIndex,
  isStoryPlaying,
  voiceEnabled,
  onToggleVoice,
  onRawTextChange,
  onStepsChange,
  onPlayToggle,
  onNextStep,
  onStopReset,
  onJumpToStep,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actorId, setActorId] = useState<string>(
    activeCharacterId || characters[0]?.id || ''
  );
  const [action, setAction] = useState<StoryActionType>('talk');
  const [targetId, setTargetId] = useState<string>(
    characters.find((c) => c.id !== activeCharacterId)?.id ??
      characters[0]?.id ??
      ''
  );
  const [movement, setMovement] = useState<MovementId>('idle');
  const [expression, setExpression] = useState<ExpressionId>('happy');
  const [dialogue, setDialogue] = useState('');
  const [subtitleText, setSubtitleText] = useState('');
  const [autoDuration, setAutoDuration] = useState(true);
  const [manualDuration, setManualDuration] = useState(2.2);

  const handleParseText = () => {
    const parsed = parseStoryScript(rawText, characters, activeCharacterId);
    const unused = [...steps];
    onStepsChange(
      parsed.map((p) => {
        const i = unused.findIndex(
          (s) => s.actorCharacterId === p.actorCharacterId && s.dialogue === p.dialogue
        );
        if (i < 0) return p;
        const [old] = unused.splice(i, 1);
        return {
          ...p,
          audioDataUrl: old.audioDataUrl,
          audioDurationSec: old.audioDurationSec,
          durationSec: old.audioDurationSec ? old.durationSec : p.durationSec,
          sceneBreakBefore: old.sceneBreakBefore,
          subtitleText: old.subtitleText,
        };
      })
    );
  };

  const handleLoadSample = () => {
    onRawTextChange(DEFAULT_SAMPLE_STORY);
    const parsed = parseStoryScript(
      DEFAULT_SAMPLE_STORY,
      characters,
      activeCharacterId
    );
    onStepsChange(parsed);
  };

  const openNewForm = () => {
    setEditingId(null);
    const defaultActor = activeCharacterId || characters[0]?.id || '';
    const defaultTarget =
      characters.find((c) => c.id !== defaultActor)?.id ?? defaultActor;
    setActorId(defaultActor);
    setTargetId(defaultTarget);
    setAction('talk');
    setMovement('idle');
    setExpression('talking');
    setDialogue('');
    setSubtitleText('');
    setAutoDuration(true);
    setManualDuration(2.2);
    setFormOpen(true);
  };

  const openEditForm = (step: StoryStep) => {
    setEditingId(step.id);
    setActorId(step.actorCharacterId);
    setAction(step.action);
    setTargetId(
      step.targetCharacterId ??
        characters.find((c) => c.id !== step.actorCharacterId)?.id ??
        step.actorCharacterId
    );
    setMovement(step.movement ?? 'wave');
    setExpression(step.expression ?? 'happy');
    setDialogue(step.dialogue ?? '');
    setSubtitleText(step.subtitleText ?? '');
    setAutoDuration(step.autoDuration);
    setManualDuration(step.durationSec);
    setFormOpen(true);
  };

  const handleSaveStep = () => {
    const actorChar = characters.find((c) => c.id === actorId) ?? characters[0];
    if (!actorChar) return;
    const targetChar =
      action === 'approach' || action === 'away' || action === 'face'
        ? characters.find((c) => c.id === targetId)
        : undefined;

    const cleanDialogue = dialogue.trim();
    const baseStep: Omit<StoryStep, 'id'> = {
      actorCharacterId: actorChar.id,
      actorLabel: getShortCharacterName(actorChar.name),
      action,
      targetCharacterId: targetChar?.id,
      targetLabel: targetChar ? getShortCharacterName(targetChar.name) : undefined,
      movement: action === 'action' || action === 'talk' ? movement : undefined,
      expression:
        action === 'expression'
          ? expression
          : action === 'talk'
          ? expression
          : undefined,
      dialogue: action === 'talk' ? cleanDialogue || 'Halo!' : undefined,
      subtitleText: action === 'talk' ? subtitleText.trim() || undefined : undefined,
      autoDuration,
      durationSec: autoDuration
        ? estimateStepDuration({
            action,
            dialogue: action === 'talk' ? cleanDialogue || 'Halo!' : undefined,
            movement: action === 'action' || action === 'talk' ? movement : undefined,
          })
        : Math.max(0.5, Math.min(15, Number(manualDuration) || 2)),
      recognized: true,
    };

    const previous = steps.find((s) => s.id === editingId);
    if (previous?.sceneBreakBefore) baseStep.sceneBreakBefore = true;
    if (action === 'talk' && previous?.audioDataUrl && previous.actorCharacterId === actorChar.id) {
      baseStep.audioDataUrl = previous.audioDataUrl;
      baseStep.audioDurationSec = previous.audioDurationSec;
    }

    if (editingId) {
      onStepsChange(
        steps.map((s) => (s.id === editingId ? { ...baseStep, id: editingId } : s))
      );
    } else {
      onStepsChange([...steps, { ...baseStep, id: makeStoryStepId() }]);
    }
    setFormOpen(false);
    setEditingId(null);
    setDialogue('');
    setSubtitleText('');
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onStepsChange(next);
  };

  const deleteStep = (id: string) => {
    onStepsChange(steps.filter((s) => s.id !== id));
  };

  const toggleSceneBreak = (stepId: string) => {
    onStepsChange(steps.map((step) =>
      step.id === stepId
        ? { ...step, sceneBreakBefore: !step.sceneBreakBefore }
        : step
    ));
  };

  const sceneNumberAt = (index: number) =>
    1 + steps.slice(0, index + 1).filter((step, i) => i === 0 || step.sceneBreakBefore).length - 1;

  const totalSec = steps.reduce((acc, s) => acc + s.durationSec, 0);
  const sceneCount = steps.length
    ? 1 + steps.slice(1).filter((step) => step.sceneBreakBefore).length
    : 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 min-h-0">
        {/* Bagian 1: Tulis Naskah Teks Berbaris */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-semibold text-[#E6E9EF] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#E5A035]" />
              <span>Tulis Teks Cerita</span>
            </h3>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10px] font-medium text-[#E5A035] cursor-pointer whitespace-nowrap"
              title="Muat contoh cerita Budi & Sapi Moli"
            >
              <Sparkles className="w-3 h-3" />
              <span>Contoh</span>
            </button>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => onRawTextChange(e.target.value)}
            placeholder={`Budi mendekati Sapi Moli\nBudi: "Halo Sapi!"\nSapi Moli: "Moo! Apa kabar?"\nBudi senang melambai`}
            className="w-full bg-[#121418] border border-[#2A303B] rounded-md px-2.5 py-2 text-[11px] leading-relaxed text-[#E6E9EF] placeholder:text-[#5F6878] focus:outline-none focus:border-[#E5A035] resize-y"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleParseText}
              disabled={!rawText.trim()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#E5A035] hover:bg-[#f0b048] disabled:opacity-40 text-[#121418] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              <span>Susun Adegan</span>
            </button>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#E6E9EF] text-xs font-medium cursor-pointer whitespace-nowrap"
              title="Tambah satu adegan dengan form pilihan"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Form</span>
            </button>
          </div>

          <p className="text-[10px] leading-snug text-[#8D96A5]">
            1 baris = 1 adegan. Pakai nama karakter, kata aksi (mendekati, lompat,
            lambai, senang, marah), atau <span className="text-[#C8CFD9]">Nama: &quot;ucapan&quot;</span>.
          </p>
        </section>

        {/* Bagian 2: Form Tambah / Edit Adegan Manual */}
        {formOpen && (
          <section className="rounded-lg bg-[#121418] border border-[#4A90D9]/60 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold text-[#E6E9EF]">
                {editingId ? 'Edit Adegan' : 'Tambah Adegan Baru'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                }}
                className="text-[10px] text-[#8D96A5] hover:text-[#E6E9EF] cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] text-[#8D96A5]">Karakter</label>
              <select
                value={actorId}
                onChange={(e) => setActorId(e.target.value)}
                className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getShortCharacterName(c.name)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] text-[#8D96A5]">Aksi</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as StoryActionType)}
                className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
              >
                {STORY_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {(action === 'approach' || action === 'away' || action === 'face') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Ke karakter</label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {characters
                    .filter((c) => c.id !== actorId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {getShortCharacterName(c.name)}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {action === 'talk' && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">
                  Kalimat dialog
                </label>
                <textarea
                  rows={2}
                  value={dialogue}
                  onChange={(e) => setDialogue(e.target.value)}
                  placeholder="Tulis ucapan karakter..."
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9] resize-none"
                />
                <label className="block text-[10px] text-[#8D96A5] pt-1">
                  Subtitle video (opsional, kosong = mengikuti dialog)
                </label>
                <textarea
                  rows={2}
                  value={subtitleText}
                  onChange={(e) => setSubtitleText(e.target.value)}
                  placeholder="Teks subtitle yang tampil di video..."
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9] resize-none"
                />
              </div>
            )}

            {(action === 'action' || action === 'talk') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Gerakan tambahan</label>
                <select
                  value={movement}
                  onChange={(e) => setMovement(e.target.value as MovementId)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {MOVEMENT_META.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(action === 'expression' || action === 'talk') && (
              <div className="space-y-1.5">
                <label className="block text-[10px] text-[#8D96A5]">Ekspresi wajah</label>
                <select
                  value={expression}
                  onChange={(e) => setExpression(e.target.value as ExpressionId)}
                  className="w-full bg-[#181B21] border border-[#2A303B] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-[#4A90D9]"
                >
                  {EXPRESSION_META.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[10px] text-[#C8CFD9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDuration}
                  onChange={(e) => setAutoDuration(e.target.checked)}
                  className="accent-[#4A90D9]"
                />
                <span>Durasi otomatis</span>
              </label>
              {!autoDuration && (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.1}
                    value={manualDuration}
                    onChange={(e) => setManualDuration(Number(e.target.value))}
                    className="w-14 bg-[#181B21] border border-[#2A303B] rounded px-1.5 py-0.5 text-[11px] text-[#E6E9EF] tabular-nums"
                  />
                  <span className="text-[10px] text-[#8D96A5]">dtk</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveStep}
              className="w-full py-1.5 rounded bg-[#4A90D9] hover:bg-[#5c9ee2] text-[#121418] text-xs font-semibold cursor-pointer"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Urutan'}
            </button>
          </section>
        )}

        <div className="border-t border-[#2A303B]" />

        {/* Bagian 3: Urutan Kartu Adegan */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
              Urutan Adegan ({steps.length})
            </h3>
            {steps.length > 0 && (
              <span className="text-[10px] text-[#8D96A5] tabular-nums">
                {sceneCount} adegan · Total ~{totalSec.toFixed(1)} dtk
              </span>
            )}
          </div>

          {steps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#2A303B] bg-[#121418]/60 px-3 py-5 text-center space-y-1.5">
              <p className="text-xs text-[#8D96A5]">
                Belum ada urutan adegan.
              </p>
              <p className="text-[10px] text-[#6A7383]">
                Klik <span className="text-[#E5A035]">Contoh</span> atau tulis cerita di atas lalu tekan{' '}
                <span className="text-[#E5A035]">Susun Adegan</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {steps.map((step, idx) => {
                const isActive = idx === currentStepIndex;
                const isWarn = step.recognized === false;
                const startsScene = idx === 0 || !!step.sceneBreakBefore;
                const sceneNo = sceneNumberAt(idx);
                return (
                  <React.Fragment key={step.id}>
                  {startsScene && (
                    <div className="flex items-center gap-2 pt-2 first:pt-0">
                      <div className="h-px flex-1 bg-[#4A90D9]/40" />
                      <span className="text-[10px] font-semibold tracking-wide text-[#7BB6F0]">
                        ADEGAN {sceneNo}
                      </span>
                      <span className="text-[9px] text-[#8D96A5]">
                        {steps.slice(idx).findIndex((candidate, offset) => offset > 0 && candidate.sceneBreakBefore) < 0
                          ? `${steps.slice(idx).reduce((sum, candidate) => sum + candidate.durationSec, 0).toFixed(1)} dtk tersisa`
                          : `${steps.slice(idx, idx + steps.slice(idx).findIndex((candidate, offset) => offset > 0 && candidate.sceneBreakBefore)).reduce((sum, candidate) => sum + candidate.durationSec, 0).toFixed(1)} dtk`}
                      </span>
                      <div className="h-px flex-1 bg-[#4A90D9]/40" />
                    </div>
                  )}
                  <div
                    key={`${step.id}-card`}
                    onClick={() => onJumpToStep(idx)}
                    className={`rounded-md border px-2.5 py-2 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#E5A035]/15 border-[#E5A035]'
                        : isWarn
                        ? 'bg-[#D94B4B]/10 border-[#D94B4B]/50 hover:border-[#D94B4B]'
                        : 'bg-[#1F242C] border-[#2A303B] hover:border-[#4A90D9]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold tabular-nums shrink-0 ${
                              isActive ? 'text-[#E5A035]' : 'text-[#8D96A5]'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-[#E6E9EF] truncate">
                            {step.actorLabel}
                          </span>
                          <span className="text-[10px] text-[#8D96A5] tabular-nums shrink-0">
                            · {step.durationSec.toFixed(1)}d
                          </span>
                        </div>
                        <p className="text-[11px] text-[#C8CFD9] leading-snug break-words">
                          {formatStoryStepSummary(step)}
                        </p>
                        {step.subtitleText && (
                          <p className="text-[10px] text-[#7BB6F0] leading-snug break-words">
                            Subtitle: {step.subtitleText}
                          </p>
                        )}
                        {isWarn && (
                          <p className="text-[10px] text-[#F08A8A] inline-flex items-center gap-1 pt-0.5">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>Pola belum dikenal — klik edit untuk atur.</span>
                          </p>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => moveStep(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-30 cursor-pointer"
                          title="Geser naik"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(idx, 1)}
                          disabled={idx === steps.length - 1}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#E6E9EF] disabled:opacity-30 cursor-pointer"
                          title="Geser turun"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleSceneBreak(step.id)}
                            className={`px-1 py-1 rounded text-[9px] font-semibold cursor-pointer ${
                              step.sceneBreakBefore
                                ? 'text-[#7BB6F0] bg-[#7BB6F0]/10'
                                : 'text-[#8D96A5] hover:bg-[#2A313D]'
                            }`}
                            title={step.sceneBreakBefore ? 'Gabungkan ke adegan sebelumnya' : 'Mulai adegan baru dari sini'}
                          >
                            {step.sceneBreakBefore ? 'Gabung' : 'Pisah'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditForm(step)}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#4A90D9] cursor-pointer"
                          title="Edit adegan"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStep(step.id)}
                          className="p-1 rounded hover:bg-[#2A313D] text-[#8D96A5] hover:text-[#D94B4B] cursor-pointer"
                          title="Hapus adegan"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {step.action === 'talk' && <VoiceRow step={step} />}
                  </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Footer Kontrol Pemutar Cerita + Suara */}
      <div className="p-2 border-t border-[#2A303B] bg-[#14171D] space-y-1.5 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={steps.length === 0}
            onClick={onPlayToggle}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap transition-colors ${
              isStoryPlaying
                ? 'bg-[#E5A035] text-[#121418]'
                : 'bg-[#4A90D9] hover:bg-[#5b9ee2] text-[#121418]'
            }`}
          >
            {isStoryPlaying ? (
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
            disabled={steps.length === 0}
            onClick={onNextStep}
            className="inline-flex items-center justify-center gap-0.5 px-2 py-1.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[10.5px] font-medium text-[#E6E9EF] cursor-pointer disabled:opacity-40 whitespace-nowrap"
            title="Lanjut ke adegan berikutnya"
          >
            <span>Lanjut</span>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            type="button"
            disabled={steps.length === 0 && currentStepIndex < 0}
            onClick={onStopReset}
            className="p-1.5 rounded bg-[#1F242C] hover:bg-[#2A313D] border border-[#2A303B] text-[#C8CFD9] hover:text-white cursor-pointer disabled:opacity-40"
            title="Hentikan & ulang dari awal"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleVoice}
          className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
            voiceEnabled
              ? 'bg-[#4A90D9]/15 border-[#4A90D9]/70 text-[#E6E9EF]'
              : 'bg-[#121418] border-[#2A303B] text-[#8D96A5]'
          }`}
        >
          {voiceEnabled ? (
            <Volume2 className="w-3 h-3 text-[#4A90D9]" />
          ) : (
            <VolumeX className="w-3 h-3" />
          )}
          <span>{voiceEnabled ? 'Suara Karakter: Nyala' : 'Suara Karakter: Mati'}</span>
        </button>
      </div>
    </div>
  );
};
