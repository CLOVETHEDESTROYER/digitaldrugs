import test from 'node:test';
import assert from 'node:assert/strict';
import { strand, windAmount } from '../src/shorts/explainer/wind.ts';
import { restoreActing, natural, actingPose } from '../src/shorts/explainer/acting.ts';
import { restoreCinema, cinematic } from '../src/shorts/explainer/cinema.ts';

test('hair and scarf stay attached and retain their length across wind phases', () => {
  for (const cloth of [true, false])
    for (const side of [-1, 1])
      for (const t of [0, 0.5, 1.8, 5, 120]) {
        const chain = strand(t, 1, 123, 0.4, cloth, side);
        assert.deepEqual(chain[0], { x: 0, y: 0 });
        const arc = chain
          .slice(1)
          .reduce((sum, p, i) => sum + Math.hypot(p.x - chain[i].x, p.y - chain[i].y), 0);
        assert.ok(Math.abs(arc - 123) < 1e-8);
        assert.notDeepEqual(chain.at(-1), strand(t + 0.5, 1, 123, 0.4, cloth, side).at(-1));
        assert.deepEqual(chain, strand(t, 1, 123, 0.4, cloth, side));
      }
});
test('zero wind stops only secondary motion and existing settings are safe', () => {
  assert.deepEqual(strand(1, 0, 50, 0, true), strand(10, 0, 50, 0, true));
  const acting = { ...natural, cloth: false, preparedWind: true, breeze: 88 };
  assert.equal(windAmount({ ...acting, strength: 0 }), 0);
  assert.deepEqual(actingPose(1.8, acting), actingPose(1.8, natural));
  assert.deepEqual(restoreCinema({ ...cinematic, acting }).acting, acting);
  const old = restoreActing({ breathing: true, strength: 55 });
  assert.equal(old.hair, false);
  assert.equal(old.cloth, false);
  assert.equal(old.preparedWind, false);
  assert.equal(restoreActing({ ...acting, breeze: 135 }).breeze, 100);
});
