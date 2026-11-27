// Pure rule helpers: precision tokens, areas, home detection.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRECISION_POINTS, INSPECTION_POINTS } from '../../src/game/scoring.js';
import { inHome, inLaunchArea, LAUNCH, MAT, TABLE, STORAGE_W, START } from '../../src/field/layout.js';
import { pointInRect, anyIn, allIn } from '../../src/missions/areas.js';

test('precision tokens follow the rulebook table', () => {
  // RGR p.8: 1:10, 2:15, 3:25, 4:35, 5:50, 6:50
  assert.deepEqual(PRECISION_POINTS, [0, 10, 15, 25, 35, 50, 50]);
  assert.equal(INSPECTION_POINTS, 20);
});

test('mat and storage strips match the rulebook dimensions', () => {
  assert.equal(Math.round(STORAGE_W * 1000), 171);
  assert.equal(MAT.d, TABLE.innerD);
});

test('start poses are inside the launch areas, field centre is not home', () => {
  for (const side of ['left', 'right']) {
    assert.ok(inLaunchArea(side, START[side].x, START[side].z), side);
    assert.ok(inHome(side, START[side].x, START[side].z), side);
  }
  assert.ok(!inHome('left', 0, 0) && !inHome('right', 0, 0));
  assert.ok(inHome('left', -1.1, 0), 'storage strip belongs to home');
  assert.ok(!inLaunchArea('left', -1.1, 0), 'storage strip is not a launch area');
  assert.ok(inHome('left', LAUNCH.left.cx + 0.3, LAUNCH.left.cz - 0.3));
});

test('rotated rectangle tests', () => {
  const r = { x: 1, z: 1, w: 0.2, d: 0.1, ry: Math.PI / 2 };
  assert.ok(pointInRect(1, 1.09, r));          // rotated: width now along z
  assert.ok(!pointInRect(1.09, 1, r));
  assert.ok(anyIn([[5, 5], [1, 1]], r));
  assert.ok(!allIn([[5, 5], [1, 1]], r));
});
