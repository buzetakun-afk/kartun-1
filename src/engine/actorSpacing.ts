import type { StageActor, StageProp } from '../types/puppet';

export const DEFAULT_MIN_ACTOR_GAP = 182;
export const STAGE_WORLD_HALF = 1180;

const WIDE_VEHICLES = new Set<string>([
  'mobil',
  'sepeda_motor',
  'sepeda',
  'gerobak',
  'perahu',
]);

const WIDE_HELD_PROPS = new Set<string>([
  'banner_demo',
  'spanduk',
  'payung',
]);

/**
 * Hitung setengah lebar ruang pribadi karakter (dalam piksel dunia) berdasarkan skala dan properti yang dipakai.
 */
export function getActorHalfFootprint(
  actor: Pick<StageActor, 'instanceId' | 'transform'>,
  props: StageProp[] = []
): number {
  const actorScale = Number.isFinite(actor.transform.scale)
    ? Math.max(0.75, Math.min(2.2, actor.transform.scale))
    : 1;
  let halfW = 91 * actorScale;

  for (const p of props) {
    if (p.attachedToActorId !== actor.instanceId) continue;
    const pScale = Number.isFinite(p.scale) ? Math.max(0.5, Math.min(2.5, p.scale)) : 1;
    if (p.attachMode === 'ride' || (p.builtinId && WIDE_VEHICLES.has(p.builtinId))) {
      const vehicleHalf =
        p.builtinId === 'mobil'
          ? 152
          : p.builtinId === 'gerobak' || p.builtinId === 'perahu'
          ? 132
          : 122;
      halfW = Math.max(halfW, vehicleHalf * pScale);
    } else if (
      p.attachMode === 'hold' &&
      (p.kind === 'text' || (p.builtinId && WIDE_HELD_PROPS.has(p.builtinId)))
    ) {
      halfW = Math.max(halfW, 114 * Math.max(actorScale, pScale));
    }
  }

  return halfW;
}

export function getRequiredActorGap(
  a: Pick<StageActor, 'instanceId' | 'transform'>,
  b: Pick<StageActor, 'instanceId' | 'transform'>,
  props: StageProp[] = []
): number {
  return Math.round(getActorHalfFootprint(a, props) + getActorHalfFootprint(b, props));
}

/**
 * Cari posisi X terdekat dari desiredX agar tidak bertumpuk dengan karakter lain.
 */
export function resolveNonOverlappingPosition(
  desiredX: number,
  actor: Pick<StageActor, 'instanceId' | 'transform'>,
  others: Array<Pick<StageActor, 'instanceId' | 'transform'>>,
  props: StageProp[] = [],
  maxBound = STAGE_WORLD_HALF,
  minGapOverride = 0
): number {
  const clampedDesired = Math.max(-maxBound, Math.min(maxBound, desiredX));
  if (others.length === 0) return clampedDesired;

  const requirements = others.map((o) => ({
    x: o.transform.x,
    gap: Math.max(minGapOverride, getRequiredActorGap(actor, o, props)),
  }));

  const isFree = (x: number) =>
    requirements.every((r) => Math.abs(r.x - x) >= r.gap);

  if (isFree(clampedDesired)) return clampedDesired;

  for (let delta = 16; delta <= maxBound * 2; delta += 16) {
    const right = clampedDesired + delta;
    const left = clampedDesired - delta;
    const rightOk = right <= maxBound && isFree(right);
    const leftOk = left >= -maxBound && isFree(left);
    if (rightOk && leftOk) {
      return Math.abs(right - clampedDesired) <= Math.abs(left - clampedDesired)
        ? right
        : left;
    }
    if (rightOk) return right;
    if (leftOk) return left;
  }

  // Fallback jika panggung sangat penuh: pilih titik dengan selisih terkecil paling lapang
  let bestX = clampedDesired;
  let bestScore = -Infinity;
  for (let x = -maxBound; x <= maxBound; x += 20) {
    const clearance = Math.min(...requirements.map((r) => Math.abs(r.x - x) - r.gap));
    if (clearance > bestScore) {
      bestScore = clearance;
      bestX = x;
    }
  }
  return bestX;
}

/**
 * Pilih posisi spawn paling lapang tanpa menutupi karakter lain.
 * Bila panggung padat, geser posisi karakter lama agar berjajar lega.
 */
export function pickFreeSpawnAndRebalanceActors(
  rawExisting: StageActor[],
  props: StageProp[] = [],
  preferredSide?: 'left' | 'right',
  candidateScale = 1
): { spawnX: number; adjustedExisting: StageActor[] } {
  if (rawExisting.length === 0) {
    return {
      spawnX: preferredSide === 'right' ? 220 : -220,
      adjustedExisting: rawExisting,
    };
  }

  const existing = deOverlapStageActors(rawExisting, props);

  const dummyNew: Pick<StageActor, 'instanceId' | 'transform'> = {
    instanceId: '__spawn_candidate__',
    transform: { x: 0, y: 24, scale: candidateScale, rotation: 0 },
  };
  const requirements = existing.map((e) => ({
    x: e.transform.x,
    gap: getRequiredActorGap(dummyNew, e, props),
  }));

  const totalCount = existing.length + 1;
  const localRadius = Math.min(720, Math.max(420, totalCount * 118));
  const occupiedXs = existing.map((e) => e.transform.x);
  const groupAnchorX = Math.max(
    -STAGE_WORLD_HALF + 360,
    Math.min(
      STAGE_WORLD_HALF - 360,
      (Math.min(...occupiedXs) + Math.max(...occupiedXs)) * 0.5
    )
  );
  const minScanX = Math.max(-STAGE_WORLD_HALF, Math.round(groupAnchorX - localRadius));
  const maxScanX = Math.min(STAGE_WORLD_HALF, Math.round(groupAnchorX + localRadius));

  let bestX = groupAnchorX;
  let bestScore = -Infinity;
  for (let cx = minScanX; cx <= maxScanX; cx += 24) {
    const minMargin = Math.min(...requirements.map((r) => Math.abs(r.x - cx) - r.gap));
    const sideBonus =
      preferredSide === 'left'
        ? cx < groupAnchorX
          ? 28
          : -28
        : preferredSide === 'right'
        ? cx > groupAnchorX
          ? 28
          : -28
        : 0;
    const centerBonus = -Math.abs(cx - groupAnchorX) * 0.06;
    const score = Math.min(minMargin, 48) + sideBonus + centerBonus;
    if (score > bestScore) {
      bestScore = score;
      bestX = cx;
    }
  }

  const bestMargin = Math.min(...requirements.map((r) => Math.abs(r.x - bestX) - r.gap));
  if (bestMargin >= 0) {
    return { spawnX: bestX, adjustedExisting: existing };
  }

  // Panggung padat: sebar ulang seluruh slot agar tiap karakter tetap lega (>= 176 px)
  const sorted = [...existing].sort((a, b) => a.transform.x - b.transform.x);
  const gap = Math.max(
    182,
    Math.min(235, (localRadius * 2) / Math.max(1, totalCount - 1))
  );
  const span = gap * (totalCount - 1);
  const startX = Math.max(
    -STAGE_WORLD_HALF + 80,
    Math.min(STAGE_WORLD_HALF - 80 - span, groupAnchorX - span / 2)
  );
  const leftCount = existing.filter((e) => e.transform.x < groupAnchorX).length;
  const rightCount = existing.length - leftCount;
  const insertAtStart =
    preferredSide === 'left' || (!preferredSide && leftCount < rightCount);

  const slots = Array.from({ length: totalCount }, (_, i) =>
    Math.max(-STAGE_WORLD_HALF, Math.min(STAGE_WORLD_HALF, Math.round(startX + i * gap)))
  );
  const spawnSlot = insertAtStart ? 0 : totalCount - 1;
  const adjustedById = new Map<string, number>();
  let sIdx = 0;
  for (let i = 0; i < totalCount; i++) {
    if (i === spawnSlot) continue;
    adjustedById.set(sorted[sIdx].instanceId, slots[i]);
    sIdx += 1;
  }

  const adjustedExisting = existing.map((a) => {
    const nextX = adjustedById.get(a.instanceId);
    if (nextX === undefined) return a;
    return {
      ...a,
      transform: { ...a.transform, x: nextX },
    };
  });

  return {
    spawnX: slots[spawnSlot],
    adjustedExisting,
  };
}

/**
 * Dorong pisah karakter yang terlanjur bertumpuk/berhimpitan agar tidak saling menutupi.
 * Jika anchorActorId diisi, posisi karakter tersebut dipertahankan sementara yang lain digeser halus.
 */
export function deOverlapStageActors(
  actors: StageActor[],
  props: StageProp[] = [],
  anchorActorId?: string,
  maxBound = STAGE_WORLD_HALF
): StageActor[] {
  if (actors.length <= 1) return actors;

  const sorted = [...actors]
    .map((a) => ({ ...a, transform: { ...a.transform } }))
    .sort((a, b) => a.transform.x - b.transform.x);

  let anchorIdx = anchorActorId
    ? sorted.findIndex((a) => a.instanceId === anchorActorId)
    : -1;

  if (anchorIdx < 0) {
    // Pertahankan titik tengah kelompok, dorong pasangan dari tengah ke luar
    const xs = sorted.map((a) => a.transform.x);
    const origCenter = (xs[0] + xs[xs.length - 1]) * 0.5;
    for (let pass = 0; pass < sorted.length * 2 + 6; pass += 1) {
      let changed = false;
      for (let i = 0; i < sorted.length - 1; i += 1) {
        const a = sorted[i];
        const b = sorted[i + 1];
        const need = getRequiredActorGap(a, b, props);
        const dist = b.transform.x - a.transform.x;
        if (dist < need - 0.1) {
          const push = (need - dist) * 0.5;
          a.transform.x -= push;
          b.transform.x += push;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const newCenter = (sorted[0].transform.x + sorted[sorted.length - 1].transform.x) * 0.5;
    const recenter = origCenter - newCenter;
    for (const a of sorted) {
      a.transform.x = Math.round(
        Math.max(-maxBound, Math.min(maxBound, a.transform.x + recenter))
      );
    }
    for (let i = 1; i < sorted.length; i += 1) {
      const need = getRequiredActorGap(sorted[i - 1], sorted[i], props);
      if (sorted[i].transform.x - sorted[i - 1].transform.x < need) {
        sorted[i].transform.x = Math.min(maxBound, sorted[i - 1].transform.x + need);
      }
    }
  } else {
    // Kunci posisi anchor, dorong tetangga kanan ke kanan dan tetangga kiri ke kiri
    for (let i = anchorIdx + 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const need = getRequiredActorGap(prev, curr, props);
      if (curr.transform.x - prev.transform.x < need) {
        curr.transform.x = Math.min(maxBound, Math.round(prev.transform.x + need));
      }
    }
    for (let i = anchorIdx - 1; i >= 0; i -= 1) {
      const next = sorted[i + 1];
      const curr = sorted[i];
      const need = getRequiredActorGap(curr, next, props);
      if (next.transform.x - curr.transform.x < need) {
        curr.transform.x = Math.max(-maxBound, Math.round(next.transform.x - need));
      }
    }
    // Sapuan pengaman bila ujung terkena batas panggung
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      const curr = sorted[i];
      const next = sorted[i + 1];
      const need = getRequiredActorGap(curr, next, props);
      if (next.transform.x - curr.transform.x < need) {
        curr.transform.x = Math.max(-maxBound, Math.round(next.transform.x - need));
      }
    }
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const need = getRequiredActorGap(prev, curr, props);
      if (curr.transform.x - prev.transform.x < need) {
        curr.transform.x = Math.min(maxBound, Math.round(prev.transform.x + need));
      }
    }
  }

  const byId = new Map(sorted.map((a) => [a.instanceId, a]));
  return actors.map((orig) => byId.get(orig.instanceId) ?? orig);
}

/**
 * Rapikan formasi seluruh karakter di panggung dalam jarak seimbang dan saling menghadap pusat.
 */
export function spreadActorsEvenly(
  actors: StageActor[],
  props: StageProp[] = [],
  centerX = 0,
  maxBound = STAGE_WORLD_HALF
): StageActor[] {
  if (actors.length === 0) return actors;
  if (actors.length === 1) {
    const a = actors[0];
    return [
      {
        ...a,
        transform: { ...a.transform, x: Math.max(-maxBound, Math.min(maxBound, Math.round(centerX))) },
      },
    ];
  }

  const sorted = [...actors].sort((a, b) => a.transform.x - b.transform.x);
  const gaps: number[] = [];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    gaps.push(Math.max(DEFAULT_MIN_ACTOR_GAP + 14, getRequiredActorGap(sorted[i], sorted[i + 1], props)));
  }
  const totalSpan = gaps.reduce((sum, g) => sum + g, 0);
  const clampedCenter = Math.max(
    -maxBound + totalSpan * 0.5,
    Math.min(maxBound - totalSpan * 0.5, centerX)
  );
  let cursorX = clampedCenter - totalSpan * 0.5;
  const nextById = new Map<string, { x: number; facing: 1 | -1 }>();
  sorted.forEach((actor, idx) => {
    const targetX = Math.max(-maxBound, Math.min(maxBound, Math.round(cursorX)));
    const nextFacing: 1 | -1 = targetX > clampedCenter + 12 ? -1 : targetX < clampedCenter - 12 ? 1 : actor.facing;
    nextById.set(actor.instanceId, { x: targetX, facing: nextFacing });
    if (idx < gaps.length) cursorX += gaps[idx];
  });

  return actors.map((actor) => {
    const next = nextById.get(actor.instanceId);
    if (!next) return actor;
    return {
      ...actor,
      facing: next.facing,
      transform: { ...actor.transform, x: next.x },
    };
  });
}
