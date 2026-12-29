import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateFacingTurn, evaluateProfileSwapScale } from '../turnaround';

test('evaluateFacingTurn never collapses character width near zero on front flip', () => {
  for (const isStarter of [true, false]) {
    for (let i = 0; i <= 20; i += 1) {
      const u = i / 20;
      const res = evaluateFacingTurn(1, -1, u, isStarter, 'front');
      assert.ok(res.widthScale >= 0.56, `widthScale ${res.widthScale} dropped below 0.56 at u=${u}`);
      assert.ok(res.widthScale <= 1.0001);
      assert.ok(res.facingSign === 1 || res.facingSign === -1);
    }
  }
});

test('evaluateFacingTurn passes smoothly through front profile when reversing in side view', () => {
  const mid = evaluateFacingTurn(1, -1, 0.5, true, 'side');
  assert.equal(mid.transientView, 'front');
  assert.ok(mid.widthScale >= 0.9, `expected wide front midpoint, got ${mid.widthScale}`);

  const end = evaluateFacingTurn(1, -1, 1, true, 'side');
  assert.equal(end.done, true);
  assert.equal(end.facingSign, -1);
  assert.equal(end.widthScale, 1);
  assert.equal(end.transientView, null);
});

test('evaluateProfileSwapScale maintains at least 72% width during profile swap', () => {
  for (let i = 0; i <= 20; i += 1) {
    const { widthScale } = evaluateProfileSwapScale(i / 20);
    assert.ok(widthScale >= 0.7199, `expected >= 0.72, got ${widthScale}`);
  }
});
