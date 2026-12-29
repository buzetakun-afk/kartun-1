import { StageActor, StageProp } from '../types/puppet';
import {
  STAGE_WORLD_HALF,
  deOverlapStageActors,
  getActorHalfFootprint,
  getRequiredActorGap,
} from './actorSpacing';

export interface GroupFormationResult {
  /** Peta instanceId -> koordinat X tujuan */
  targetXs: Map<string, number>;
  /** Arah hadap bersama saat bergerak */
  facing: 1 | -1;
}

function clampFormationToBounds(
  xs: number[],
  actors: StageActor[],
  props: StageProp[],
  maxBound: number
): number[] {
  if (xs.length === 0) return [];
  const out = [...xs];

  // Jaga jarak antar aktor berurutan kiri -> kanan
  for (let i = 1; i < out.length; i += 1) {
    const minGap = getRequiredActorGap(actors[i - 1], actors[i], props);
    if (out[i] - out[i - 1] < minGap) {
      out[i] = out[i - 1] + minGap;
    }
  }

  // Hitung batas kiri dan kanan kelompok
  const leftMargin = getActorHalfFootprint(actors[0], props);
  const rightMargin = getActorHalfFootprint(actors[out.length - 1], props);
  const minAllowed = -maxBound + Math.max(0, leftMargin - 40);
  const maxAllowed = maxBound - Math.max(0, rightMargin - 40);

  const overRight = out[out.length - 1] - maxAllowed;
  if (overRight > 0) {
    for (let i = 0; i < out.length; i += 1) out[i] -= overRight;
  }
  const underLeft = minAllowed - out[0];
  if (underLeft > 0) {
    for (let i = 0; i < out.length; i += 1) out[i] += underLeft;
  }

  // Final clamp safety
  return out.map((x) => Math.round(Math.max(-maxBound, Math.min(maxBound, x))));
}

/**
 * Hitung koordinat tujuan X formasi kelompok (2+ aktor bergerak serentak)
 * agar tetap berurutan kiri-ke-kanan, tidak pernah bertumpuk, dan tidak menembus batas panggung.
 */
export function computeGroupFormationTargets(params: {
  actingActors: StageActor[];
  staticActors: StageActor[];
  props: StageProp[];
  mode: 'left' | 'right' | 'center' | 'travel' | 'approach' | 'away';
  travelDist: number;
  preferredDir?: 1 | -1;
  targetActor?: StageActor | null;
  maxBound?: number;
}): GroupFormationResult {
  const {
    actingActors,
    staticActors,
    props,
    mode,
    travelDist,
    preferredDir = 1,
    targetActor,
    maxBound = STAGE_WORLD_HALF,
  } = params;

  const targetXs = new Map<string, number>();
  if (actingActors.length === 0) return { targetXs, facing: preferredDir };

  // Urutkan kiri-ke-kanan agar karakter tidak saling menyilang canggung
  const sorted = [...actingActors].sort((a, b) => a.transform.x - b.transform.x);
  const currentXs = sorted.map((a) => a.transform.x);

  // Hitung jarak aman yang sudah dirapikan untuk formasi saat ini
  const baseXs = clampFormationToBounds(currentXs, sorted, props, maxBound);
  const groupCenter =
    baseXs.reduce((sum, x) => sum + x, 0) / Math.max(1, baseXs.length);

  let facing: 1 | -1 = preferredDir;
  let desiredXs = [...baseXs];

  if (mode === 'left') {
    facing = -1;
    desiredXs = baseXs.map((x) => x - travelDist);
  } else if (mode === 'right') {
    facing = 1;
    desiredXs = baseXs.map((x) => x + travelDist);
  } else if (mode === 'center') {
    const shift = -groupCenter;
    facing = shift >= 0 ? 1 : -1;
    desiredXs = baseXs.map((x) => x + shift);
  } else if (mode === 'approach' && targetActor) {
    const side: 1 | -1 = groupCenter <= targetActor.transform.x ? -1 : 1;
    facing = side === -1 ? 1 : -1;
    if (side === -1) {
      // Baris di sebelah kiri target, anggota paling kanan menghadap langsung ke target
      const rightIdx = sorted.length - 1;
      const gapToTarget = Math.max(
        184,
        getRequiredActorGap(sorted[rightIdx], targetActor, props) + 4
      );
      desiredXs[rightIdx] = targetActor.transform.x - gapToTarget;
      for (let i = rightIdx - 1; i >= 0; i -= 1) {
        const g = getRequiredActorGap(sorted[i], sorted[i + 1], props);
        desiredXs[i] = desiredXs[i + 1] - g;
      }
    } else {
      // Baris di sebelah kanan target, anggota paling kiri menghadap langsung ke target
      const gapToTarget = Math.max(
        184,
        getRequiredActorGap(targetActor, sorted[0], props) + 4
      );
      desiredXs[0] = targetActor.transform.x + gapToTarget;
      for (let i = 1; i < sorted.length; i += 1) {
        const g = getRequiredActorGap(sorted[i - 1], sorted[i], props);
        desiredXs[i] = desiredXs[i - 1] + g;
      }
    }
  } else if (mode === 'away' && targetActor) {
    const awayDir: 1 | -1 = groupCenter <= targetActor.transform.x ? -1 : 1;
    facing = awayDir;
    desiredXs = baseXs.map((x) => x + awayDir * travelDist);
  } else {
    // Free travel ("Budi dan Siti berlari bareng"): ikuti arah preferredDir,
    // balik arah jika hampir mentok dinding sementara sisi lawan lebih lega.
    let dir: 1 | -1 = preferredDir;
    const trialForward = clampFormationToBounds(
      baseXs.map((x) => x + dir * travelDist),
      sorted,
      props,
      maxBound
    );
    const forwardMove = Math.abs(
      trialForward[0] - baseXs[0]
    );
    if (forwardMove < Math.min(80, travelDist * 0.35)) {
      const altDir: 1 | -1 = dir === 1 ? -1 : 1;
      const trialAlt = clampFormationToBounds(
        baseXs.map((x) => x + altDir * travelDist),
        sorted,
        props,
        maxBound
      );
      const altMove = Math.abs(trialAlt[0] - baseXs[0]);
      if (altMove > forwardMove) {
        dir = altDir;
        desiredXs = trialAlt;
      } else {
        desiredXs = trialForward;
      }
    } else {
      desiredXs = trialForward;
    }
    facing = dir;
  }

  const boundedXs = clampFormationToBounds(desiredXs, sorted, props, maxBound);

  // Pastikan formasi tujuan tidak bertumpuk dengan aktor yang sedang diam / target
  const actingIds = new Set(sorted.map((a) => a.instanceId));
  const projectedActing: StageActor[] = sorted.map((a, idx) => ({
    ...a,
    transform: { ...a.transform, x: boundedXs[idx] },
  }));
  const anchorId =
    targetActor?.instanceId ??
    staticActors[0]?.instanceId;

  const settled = deOverlapStageActors(
    [...projectedActing, ...staticActors],
    props,
    anchorId,
    maxBound
  );

  for (const a of settled) {
    if (actingIds.has(a.instanceId)) {
      targetXs.set(a.instanceId, a.transform.x);
    }
  }

  return { targetXs, facing };
}
