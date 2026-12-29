import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateKuntilanakFloat,
  evaluatePocongHop,
  getGhostLocomotionMode,
  resolveTransformEffect,
} from '../transformFx.ts';
import { createBuiltinCharacters, getPostureMetrics } from '../characterCatalog.ts';
import { formatStoryStepSummary, parseStoryScript } from '../storyScript.ts';

describe('ghost locomotion & child Tuyul metrics', () => {
  it('assigns hop to Pocong, float to Kuntilanak, and null to normal characters', () => {
    assert.equal(getGhostLocomotionMode('pocong'), 'hop');
    assert.equal(getGhostLocomotionMode('starter-pocong'), 'hop');
    assert.equal(getGhostLocomotionMode('kuntilanak'), 'float');
    assert.equal(getGhostLocomotionMode('starter-kuntilanak'), 'float');
    assert.equal(getGhostLocomotionMode('budi'), null);
    assert.equal(getGhostLocomotionMode('tuyul'), null);
  });

  it('makes Pocong hop vertically with squash/stretch while moving and stay near ground when idle', () => {
    const idle = evaluatePocongHop(0.5, 'idle', 0);
    assert.ok(idle.offsetY <= 0 && idle.offsetY >= -3);

    const walkOffsets: number[] = [];
    const runOffsets: number[] = [];
    for (let i = 0; i < 20; i++) {
      const p = i * 0.12;
      walkOffsets.push(evaluatePocongHop(p, 'walk', 0).offsetY);
      runOffsets.push(evaluatePocongHop(p, 'run', 0).offsetY);
    }
    const maxWalkHop = Math.abs(Math.min(...walkOffsets));
    const maxRunHop = Math.abs(Math.min(...runOffsets));
    assert.ok(maxWalkHop > 35, `Expected clear walk hop, got ${maxWalkHop}`);
    assert.ok(maxRunHop > maxWalkHop, `Expected run hop higher than walk hop`);
  });

  it('makes Kuntilanak float smoothly above ground both idle and moving', () => {
    const idle = evaluateKuntilanakFloat(0.2, 'idle', 0);
    assert.ok(idle.offsetY <= -9, `Expected Kuntilanak hovering on idle, got ${idle.offsetY}`);
    assert.ok(idle.shadowAlphaMul < 0.8);

    const move = evaluateKuntilanakFloat(0.2, 'walk', 0);
    assert.ok(move.offsetY < idle.offsetY, 'Expected higher glide while moving');
    assert.ok(move.tiltDeg > 0, 'Expected forward floating lean while gliding');
  });

  it('gives Tuyul child-like short heightScale and bigger cute head ratio', () => {
    const chars = createBuiltinCharacters();
    const tuyul = chars.find((c) => c.id === 'starter-tuyul');
    assert.ok(tuyul, 'Expected starter-tuyul in builtin catalog');
    assert.ok(tuyul.rig.name.includes('Pendek'), `Expected child label, got ${tuyul.rig.name}`);
    const bocil = getPostureMetrics('bocil');
    assert.ok((bocil.heightScale ?? 1) < 0.7, 'Expected Tuyul heightScale under 0.7');
    assert.ok(bocil.headScaleX > 1.05, 'Expected larger child head ratio');
  });
});

describe('character transformation VFX resolver & story parser', () => {
  it('picks distinct automatic VFX based on target category/species', () => {
    const ghostFx = resolveTransformEffect({
      category: 'hantu',
      style: 'kuntilanak',
    });
    assert.equal(ghostFx.kind, 'ghost_mist_lightning');
    assert.equal(ghostFx.popText, 'HIHII!');

    const pocongFx = resolveTransformEffect({
      category: 'hantu',
      style: 'pocong',
    });
    assert.equal(pocongFx.kind, 'ghost_mist_lightning');
    assert.equal(pocongFx.popText, 'WUUUSH!');

    const animalFx = resolveTransformEffect({
      category: 'hewan',
      species: 'cow',
    });
    assert.equal(animalFx.kind, 'animal_poof');
    assert.equal(animalFx.popText, 'POOF!');

    const humanFx = resolveTransformEffect({
      category: 'warga',
      species: 'human',
      style: 'budi',
    });
    assert.equal(humanFx.kind, 'cartoon_poof');
    assert.equal(humanFx.popText, 'TRING!');
  });

  it('parses transformation lines cleanly without confusing emotion sentences', () => {
    const chars = createBuiltinCharacters();
    const script = [
      'Biduan berubah jadi Kuntilanak',
      'Budi jadi Pocong',
      'Budi jadi marah',
      'Biduan berubah balik',
    ].join('\n');
    const steps = parseStoryScript(script, chars);
    assert.equal(steps.length, 4);

    assert.equal(steps[0].action, 'transform');
    assert.equal(steps[0].actorCharacterId, 'starter-biduan');
    assert.equal(steps[0].targetCharacterId, 'starter-kuntilanak');
    assert.ok(formatStoryStepSummary(steps[0]).includes('Berubah jadi Kuntilanak'));

    assert.equal(steps[1].action, 'transform');
    assert.equal(steps[1].actorCharacterId, 'starter-budi');
    assert.equal(steps[1].targetCharacterId, 'starter-pocong');

    // "Budi jadi marah" must remain an expression step, NOT a transform!
    assert.equal(steps[2].action, 'expression');
    assert.equal(steps[2].expression, 'angry');

    assert.equal(steps[3].action, 'transform');
    assert.equal(steps[3].actorCharacterId, 'starter-biduan');
    assert.equal(steps[3].transformBack, true);
    assert.ok(formatStoryStepSummary(steps[3]).includes('Berubah balik'));
  });
});
