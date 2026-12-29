import type { ExpressionId, MovementId, StageActor } from '../types/puppet';

/** Posisi tubuh yang memang bertahan sampai naskah menggantinya. */
const KEEP_MOVEMENTS: ReadonlySet<MovementId> = new Set<MovementId>([
  'sit',
  'sleep',
  'lie_down',
  'dead',
]);

export interface ResetTransientOptions {
  preserveReactionExpression?: boolean;
}

/**
 * Dipanggil di awal setiap adegan: bersihkan sisa gerak dan reaksi adegan sebelumnya.
 * Pada giliran dialog, pertahankan ekspresi reaksi pendengar agar emosi tidak patah datar.
 */
export function resetTransientState(
  actor: StageActor,
  options?: ResetTransientOptions
): StageActor {
  const keepBody = KEEP_MOVEMENTS.has(actor.movement);
  const keepReactionExpr =
    Boolean(options?.preserveReactionExpression) &&
    actor.expression !== 'talking' &&
    actor.expression !== 'neutral';
  return {
    ...actor,
    showSpeechBubble: false,
    isTalking: false,
    movement: keepBody ? actor.movement : ('idle' as MovementId),
    // Karakter tidur/pingsan atau pendengar dengan emosi tetap mempertahankan ekspresinya
    expression:
      (keepBody && actor.movement !== 'sit') || keepReactionExpr
        ? actor.expression
        : ('neutral' as ExpressionId),
  };
}
