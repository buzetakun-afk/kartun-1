import type { ExpressionId, MovementId, StageActor } from '../types/puppet';

/** Posisi tubuh yang memang bertahan sampai naskah menggantinya. */
const KEEP_MOVEMENTS: ReadonlySet<MovementId> = new Set<MovementId>([
  'sit',
  'sleep',
  'lie_down',
  'dead',
]);

/**
 * Dipanggil di awal setiap adegan: bersihkan sisa gerak dan reaksi adegan sebelumnya.
 * Ekspresi/gerak untuk adegan baru diterapkan setelahnya oleh executeStoryStep.
 */
export function resetTransientState(actor: StageActor): StageActor {
  const keepBody = KEEP_MOVEMENTS.has(actor.movement);
  return {
    ...actor,
    showSpeechBubble: false,
    isTalking: false,
    movement: keepBody ? actor.movement : ('idle' as MovementId),
    // Karakter tidur/pingsan tetap memakai wajahnya
    expression: keepBody && actor.movement !== 'sit' ? actor.expression : ('neutral' as ExpressionId),
  };
}
