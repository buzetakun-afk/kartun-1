import assert from 'node:assert/strict';
import test from 'node:test';
import type { CharacterAsset } from '../../types/puppet';
import { computeAutoCameraDirective, frameShot } from '../shotCamera';
import { parseStoryScript } from '../storyScript';

test('frameShot supports top (Atas) angle with full overheadMix and wider framing', () => {
  const frame = frameShot(
    { type: 'top', characterIds: [], slow: false },
    [
      { characterId: 'budi', x: -120, headY: -120 },
      { characterId: 'siti', x: 140, headY: -115 },
    ],
    1280,
    720
  );
  assert.ok(frame);
  assert.equal(frame.overheadMix, 1);
  assert.ok(frame.zoom <= 0.92 && frame.zoom >= 0.56);
  assert.ok(frame.y < 0);
});

test('computeAutoCameraDirective zooms in tightly for high-emotion or spotlight beats', () => {
  const calm = computeAutoCameraDirective({
    designW: 1280,
    weather: 'cerah',
    actors: [
      {
        id: 'a1',
        x: -100,
        y: 24,
        headY: -110,
        facing: 1,
        expression: 'talking',
        movement: 'idle',
        isSpeaking: true,
        isMain: true,
      },
      {
        id: 'a2',
        x: 100,
        y: 24,
        headY: -110,
        facing: -1,
        expression: 'neutral',
        movement: 'listen',
        isSpeaking: false,
        isMain: false,
      },
    ],
  });

  const shocked = computeAutoCameraDirective({
    designW: 1280,
    weather: 'sorot',
    actors: [
      {
        id: 'a1',
        x: -100,
        y: 24,
        headY: -110,
        facing: 1,
        expression: 'surprised',
        movement: 'recoil',
        isSpeaking: true,
        isMain: true,
      },
      {
        id: 'a2',
        x: 100,
        y: 24,
        headY: -110,
        facing: -1,
        expression: 'neutral',
        movement: 'listen',
        isSpeaking: false,
        isMain: false,
      },
    ],
  });

  assert.ok(shocked.targetZoom > calm.targetZoom + 0.15);
  assert.equal(shocked.overheadMix, 0);
});

test('computeAutoCameraDirective adds directional lead room when riding/walking', () => {
  const ridingRight = computeAutoCameraDirective({
    designW: 1280,
    actors: [
      {
        id: 'a1',
        x: 0,
        y: 24,
        headY: -110,
        facing: 1,
        expression: 'happy',
        movement: 'ride_moto',
        isSpeaking: false,
        isMain: true,
        moveSpeedX: 220,
      },
    ],
  });

  const ridingLeft = computeAutoCameraDirective({
    designW: 1280,
    actors: [
      {
        id: 'a1',
        x: 0,
        y: 24,
        headY: -110,
        facing: -1,
        expression: 'happy',
        movement: 'ride_moto',
        isSpeaking: false,
        isMain: true,
        moveSpeedX: -220,
      },
    ],
  });

  assert.ok(ridingRight.leadX > 60);
  assert.ok(ridingLeft.leadX < -60);
  // Camera pans ahead (negative camera X offset shifts world left so right road opens up)
  assert.ok(ridingRight.targetX < ridingLeft.targetX);
});

test('parseStoryScript parses shot: atas and [atas pelan] into top shot directives', () => {
  const dummyChar = {
    id: 'budi',
    name: 'Budi',
    sourceType: 'starter-vector-rig',
    sourceImageDataUrl: null,
    naturalWidth: 400,
    naturalHeight: 600,
    createdAt: 0,
    updatedAt: 0,
    rig: {
      id: 'budi-rig',
      name: 'Budi Rig',
      bones: [],
      faceOverlay: { enabled: false, offsetX: 0, offsetY: 0, scale: 1 },
      referenceHeight: 400,
    },
  } as CharacterAsset;

  const steps = parseStoryScript(
    'shot: atas\nBudi: "Wah rame banget!"\n[atas pelan]\nBudi berjalan ke kanan\nshot: auto\nBudi: "Oke lanjut"',
    [dummyChar]
  );

  assert.equal(steps.length, 3);
  assert.deepEqual(steps[0].shot, { type: 'top', characterIds: [], slow: false });
  assert.deepEqual(steps[1].shot, { type: 'top', characterIds: [], slow: true });
  assert.equal(steps[2].shot, 'auto');
});

test('computeAutoCameraDirective engages high-angle & handheld drift on panic chase and lightning', () => {
  const chase = computeAutoCameraDirective({
    designW: 1280,
    weather: 'petir',
    actors: [
      {
        id: 'a1',
        x: -180,
        y: 24,
        headY: -110,
        facing: 1,
        expression: 'afraid',
        movement: 'panic_run',
        isSpeaking: false,
        isMain: true,
        moveSpeedX: 200,
      },
      {
        id: 'a2',
        x: 160,
        y: 24,
        headY: -110,
        facing: 1,
        expression: 'angry',
        movement: 'chase',
        isSpeaking: false,
        isMain: false,
        moveSpeedX: 200,
      },
    ],
  });

  assert.ok(chase.overheadMix >= 0.85);
  assert.ok(chase.handheldIntensity >= 0.7);
});
