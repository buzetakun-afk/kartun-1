import type { StoryStep } from '../types/puppet';

export interface StoryStepSnapshot {
  id: string;
  actorCharacterId: string;
  dialogue: string;
  expression?: string;
}

export function createStepSnapshot(step: StoryStep): StoryStepSnapshot {
  return {
    id: step.id,
    actorCharacterId: step.actorCharacterId,
    dialogue: (step.dialogue ?? '').trim(),
    expression: step.expression,
  };
}

/**
 * Hanya tempelkan audio hasil Auto TTS bila baris belum diubah pengguna
 * dan tidak menimpa rekaman mikrofon / unggahan file yang baru ditambahkan.
 */
export function applyTtsAudioIfUnchanged(
  currentSteps: StoryStep[],
  snapshot: StoryStepSnapshot,
  patch: Partial<StoryStep>,
  allowOverwriteTts: boolean
): { steps: StoryStep[]; applied: boolean; reason?: 'missing' | 'edited' | 'protected' } {
  const idx = currentSteps.findIndex((s) => s.id === snapshot.id);
  if (idx < 0) {
    return { steps: currentSteps, applied: false, reason: 'missing' };
  }
  const current = currentSteps[idx];
  const sameActor = current.actorCharacterId === snapshot.actorCharacterId;
  const sameDialogue = (current.dialogue ?? '').trim() === snapshot.dialogue;
  if (!sameActor || !sameDialogue) {
    return { steps: currentSteps, applied: false, reason: 'edited' };
  }
  if (
    current.audioDataUrl &&
    (current.audioSource === 'mic' || current.audioSource === 'upload')
  ) {
    return { steps: currentSteps, applied: false, reason: 'protected' };
  }
  if (current.audioDataUrl && !allowOverwriteTts) {
    return { steps: currentSteps, applied: false, reason: 'protected' };
  }

  const next = currentSteps.slice();
  next[idx] = { ...current, ...patch };
  return { steps: next, applied: true };
}
