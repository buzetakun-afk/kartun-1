import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMovement, evaluateTalkMicroMotion } from '../animations';
import type { ExpressionId, MovementId } from '../../types/puppet';

const EXPRESSIONS: ExpressionId[] = [
  'talking',
  'happy',
  'smile',
  'laughing',
  'angry',
  'disgusted',
  'proud',
  'afraid',
  'surprised',
  'pain',
  'confused',
  'thinking',
  'sad',
  'crying',
  'shy',
  'sleepy',
];

test('evaluateTalkMicroMotion opens arms outward symmetrically in front view', () => {
  for (const expr of EXPRESSIONS) {
    for (const t of [0.3, 0.9, 1.7, 2.5]) {
      const motion = evaluateTalkMicroMotion(t, 0.7, expr, 0, 'front');
      const left = motion.armPose.leftUpperArm ?? 0;
      const right = motion.armPose.rightUpperArm ?? 0;
      assert.ok(
        left >= 0,
        `Front view ${expr} at t=${t}: leftUpperArm must be >= 0 (got ${left})`
      );
      assert.ok(
        right <= 0,
        `Front view ${expr} at t=${t}: rightUpperArm must be <= 0 (got ${right})`
      );
    }
  }
});

test('evaluateTalkMicroMotion gestures both arms forward in side view', () => {
  for (const expr of EXPRESSIONS) {
    for (const t of [0.3, 0.9, 1.7, 2.5]) {
      const motion = evaluateTalkMicroMotion(t, 0.7, expr, 0, 'side');
      const left = motion.armPose.leftUpperArm ?? 0;
      const right = motion.armPose.rightUpperArm ?? 0;
      assert.ok(
        left <= 0,
        `Side view ${expr} at t=${t}: leftUpperArm must be <= 0 (got ${left})`
      );
      assert.ok(
        right <= 0,
        `Side view ${expr} at t=${t}: rightUpperArm must be <= 0 (got ${right})`
      );
    }
  }
});

test('symmetric front-view movements never cross inverted arms through torso/head', () => {
  const symmetricMoves: Array<{ id: MovementId; t: number }> = [
    { id: 'cheer', t: 0.5 },
    { id: 'flex', t: 0.5 },
    { id: 'scream_up', t: 0.5 },
    { id: 'yawn', t: 1.5 },
    { id: 'panic_run', t: 0.5 },
    { id: 'flee', t: 0.5 },
    { id: 'jump', t: 0.35 },
    { id: 'shrug', t: 0.5 },
    { id: 'hands_hips', t: 0.5 },
    { id: 'slip', t: 0.5 },
    { id: 'fall', t: 0.6 },
  ];

  for (const { id, t } of symmetricMoves) {
    const m = evaluateMovement(id, t);
    assert.ok(
      m.poseOffset.leftUpperArm > 0,
      `Movement ${id} leftUpperArm should open left (> 0), got ${m.poseOffset.leftUpperArm}`
    );
    assert.ok(
      m.poseOffset.rightUpperArm < 0,
      `Movement ${id} rightUpperArm should open right (< 0), got ${m.poseOffset.rightUpperArm}`
    );
  }
});
