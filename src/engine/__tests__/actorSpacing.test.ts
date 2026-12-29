import assert from 'node:assert/strict';
import test from 'node:test';
import type { StageActor, StageProp } from '../../types/puppet';
import {
  DEFAULT_MIN_ACTOR_GAP,
  deOverlapStageActors,
  getRequiredActorGap,
  pickFreeSpawnAndRebalanceActors,
  resolveNonOverlappingPosition,
  spreadActorsEvenly,
} from '../actorSpacing';
import { createZeroPose } from '../skeleton';

function makeActor(id: string, x: number, scale = 1): StageActor {
  return {
    instanceId: id,
    characterId: id,
    label: id,
    transform: { x, y: 24, scale, rotation: 0 },
    facing: 1,
    pose: createZeroPose(),
    expression: 'neutral',
    movement: 'idle',
    movementSpeed: 1,
    speechText: '',
    showSpeechBubble: false,
  };
}

test('getRequiredActorGap widens automatically for vehicles and large scale', () => {
  const normalA = makeActor('a', 0, 1);
  const normalB = makeActor('b', 100, 1);
  assert.equal(getRequiredActorGap(normalA, normalB, []), DEFAULT_MIN_ACTOR_GAP);

  const motoProp: StageProp = {
    id: 'p1',
    name: 'Sepeda Motor',
    kind: 'builtin',
    builtinId: 'sepeda_motor',
    x: 0,
    y: 120,
    scale: 1.1,
    rotation: 0,
    layer: 'back',
    attachedToActorId: 'a',
    attachMode: 'ride',
  };
  const riderGap = getRequiredActorGap(normalA, normalB, [motoProp]);
  assert.ok(riderGap >= 220, `expected >= 220 for moto rider, got ${riderGap}`);
});

test('resolveNonOverlappingPosition never lands inside occupied actors', () => {
  const a = makeActor('a', 0);
  const b = makeActor('b', 200);
  const pos = resolveNonOverlappingPosition(10, makeActor('c', -300), [a, b], []);
  assert.ok(Math.abs(pos - a.transform.x) >= DEFAULT_MIN_ACTOR_GAP);
  assert.ok(Math.abs(pos - b.transform.x) >= DEFAULT_MIN_ACTOR_GAP);
});

test('deOverlapStageActors separates stacked characters while preserving anchor actor', () => {
  const stacked = [makeActor('a', 0), makeActor('b', 20), makeActor('c', 35)];
  const fixed = deOverlapStageActors(stacked, [], 'b');
  const sortedXs = fixed.map((x) => x.transform.x).sort((x, y) => x - y);
  assert.equal(fixed[1].transform.x, 20);
  assert.ok(sortedXs[1] - sortedXs[0] >= DEFAULT_MIN_ACTOR_GAP - 1);
  assert.ok(sortedXs[2] - sortedXs[1] >= DEFAULT_MIN_ACTOR_GAP - 1);
});

test('spreadActorsEvenly arranges all characters symmetrically without overlap', () => {
  const crowd = [
    makeActor('a', 15),
    makeActor('b', 25),
    makeActor('c', 30),
    makeActor('d', 40),
  ];
  const tidied = spreadActorsEvenly(crowd, []);
  const xs = tidied.map((a) => a.transform.x).sort((x, y) => x - y);
  for (let i = 0; i < xs.length - 1; i += 1) {
    assert.ok(xs[i + 1] - xs[i] >= DEFAULT_MIN_ACTOR_GAP);
  }
  const avg = (xs[0] + xs[xs.length - 1]) * 0.5;
  assert.ok(Math.abs(avg) <= 4);
});

test('pickFreeSpawnAndRebalanceActors guarantees generous spacing even when crowding existing actors', () => {
  const crowded = [makeActor('a', -60), makeActor('b', 0), makeActor('c', 60)];
  const { spawnX, adjustedExisting } = pickFreeSpawnAndRebalanceActors(crowded, []);
  const allXs = [...adjustedExisting.map((a) => a.transform.x), spawnX].sort((x, y) => x - y);
  for (let i = 0; i < allXs.length - 1; i += 1) {
    assert.ok(
      allXs[i + 1] - allXs[i] >= DEFAULT_MIN_ACTOR_GAP,
      `gap ${allXs[i + 1] - allXs[i]} < ${DEFAULT_MIN_ACTOR_GAP}`
    );
  }
});
