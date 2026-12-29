import assert from 'node:assert/strict';
import test from 'node:test';
import { createBuiltinCharacters } from '../characterCatalog';
import {
  formatStoryStepActorsLabel,
  formatStoryStepSummary,
  parseStoryScript,
} from '../storyScript';
import { computeGroupFormationTargets } from '../groupFormation';
import { DEFAULT_MIN_ACTOR_GAP, getRequiredActorGap } from '../actorSpacing';
import { StageActor } from '../../types/puppet';
import { DEFAULT_TRANSFORM, createZeroPose } from '../skeleton';

function makeActor(id: string, x: number, facing: 1 | -1 = 1): StageActor {
  return {
    instanceId: id,
    characterId: id,
    label: id,
    transform: { ...DEFAULT_TRANSFORM, x },
    facing,
    pose: createZeroPose(),
    expression: 'neutral',
    movement: 'idle',
    movementSpeed: 1,
    speechText: '',
    showSpeechBubble: false,
  };
}

test('parseStoryScript parses "Budi dan Sari berlari bareng" into one simultaneous step', () => {
  const chars = createBuiltinCharacters();
  const steps = parseStoryScript('Budi dan Sari berlari bareng ke kanan', chars);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].action, 'move-right');
  assert.equal(steps[0].movement, 'run');
  assert.equal(steps[0].actorLabel, 'Budi');
  assert.deepEqual(steps[0].extraActorLabels, ['Sari']);
  assert.equal(formatStoryStepActorsLabel(steps[0]), 'Budi + Sari');
  assert.match(formatStoryStepSummary(steps[0]), /\(bareng\)/);
});

test('parseStoryScript parses "Budi berlari bareng Sari" and 3-actor lists into simultaneous steps', () => {
  const chars = createBuiltinCharacters();
  const s1 = parseStoryScript('Budi berlari bareng Sari', chars);
  assert.equal(s1.length, 1);
  assert.equal(s1[0].action, 'action');
  assert.equal(s1[0].movement, 'run');
  assert.deepEqual(s1[0].extraActorLabels, ['Sari']);

  const s2 = parseStoryScript('Budi, Sari, dan Sapi Moli berlari bersama', chars);
  assert.equal(s2.length, 1);
  assert.equal(s2[0].movement, 'run');
  assert.deepEqual(s2[0].extraActorLabels, ['Sari', 'Sapi Moli']);
});

test('parseStoryScript parses "Semua berlari bareng" and "Mereka lari ke kiri" as groupAction', () => {
  const chars = createBuiltinCharacters();
  const s1 = parseStoryScript('Semua berlari bareng', chars);
  assert.equal(s1.length, 1);
  assert.equal(s1[0].groupAction, true);
  assert.equal(s1[0].movement, 'run');
  assert.equal(formatStoryStepActorsLabel(s1[0]), 'Semua');

  const s2 = parseStoryScript('Mereka lari ke kiri', chars);
  assert.equal(s2.length, 1);
  assert.equal(s2[0].groupAction, true);
  assert.equal(s2[0].action, 'move-left');
  assert.equal(s2[0].movement, 'run');
});

test('parseStoryScript keeps directional 1-on-1 lines single-actor', () => {
  const chars = createBuiltinCharacters();
  const s1 = parseStoryScript('Budi mendekati Sari', chars);
  assert.equal(s1.length, 1);
  assert.equal(s1[0].action, 'approach');
  assert.equal(s1[0].actorLabel, 'Budi');
  assert.equal(s1[0].targetLabel, 'Sari');
  assert.equal(s1[0].extraActorCharacterIds, undefined);
  assert.equal(s1[0].groupAction, undefined);

  const s2 = parseStoryScript('Budi melambai ke Sari', chars);
  assert.equal(s2.length, 1);
  assert.equal(s2[0].extraActorCharacterIds, undefined);
  assert.equal(s2[0].targetLabel, 'Sari');
});

test('parseStoryScript supports multi-actor approach toward a third character', () => {
  const chars = createBuiltinCharacters();
  const steps = parseStoryScript('Budi dan Sari mendekati Sapi Moli', chars);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].action, 'approach');
  assert.equal(steps[0].actorLabel, 'Budi');
  assert.deepEqual(steps[0].extraActorLabels, ['Sari']);
  assert.equal(steps[0].targetLabel, 'Sapi Moli');
});

test('computeGroupFormationTargets moves actors together in order without overlap', () => {
  const a = makeActor('a', -220, 1);
  const b = makeActor('b', -20, 1);
  const c = makeActor('c', 180, 1);
  const res = computeGroupFormationTargets({
    actingActors: [a, b, c],
    staticActors: [],
    props: [],
    mode: 'right',
    travelDist: 360,
    preferredDir: 1,
  });
  const xa = res.targetXs.get('a')!;
  const xb = res.targetXs.get('b')!;
  const xc = res.targetXs.get('c')!;
  assert.equal(res.facing, 1);
  assert.ok(xa > a.transform.x, `expected a to move right (${xa} > ${a.transform.x})`);
  assert.ok(xb > b.transform.x, `expected b to move right (${xb} > ${b.transform.x})`);
  assert.ok(xc > c.transform.x, `expected c to move right (${xc} > ${c.transform.x})`);
  assert.ok(xb - xa >= getRequiredActorGap(a, b, []), `gap ab ${xb - xa} < ${DEFAULT_MIN_ACTOR_GAP}`);
  assert.ok(xc - xb >= getRequiredActorGap(b, c, []), `gap bc ${xc - xb} < ${DEFAULT_MIN_ACTOR_GAP}`);
});

test('computeGroupFormationTargets aligns group safely beside approach target', () => {
  const a = makeActor('a', -420, 1);
  const b = makeActor('b', -220, 1);
  const target = makeActor('target', 280, -1);
  const res = computeGroupFormationTargets({
    actingActors: [a, b],
    staticActors: [target],
    props: [],
    mode: 'approach',
    travelDist: 280,
    targetActor: target,
  });
  const xa = res.targetXs.get('a')!;
  const xb = res.targetXs.get('b')!;
  assert.ok(xb - xa >= DEFAULT_MIN_ACTOR_GAP, `gap ab ${xb - xa}`);
  assert.ok(target.transform.x - xb >= DEFAULT_MIN_ACTOR_GAP, `gap bt ${target.transform.x - xb}`);
});
