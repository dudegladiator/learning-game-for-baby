import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Trail, TRAIL_LIFETIME, MAX_SEGMENTS } from '../public/games/rainbow-painter/trail.mjs';

test('pointer movement starts with a dot and connects the following points', () => {
  const trail = new Trail();
  trail.move(10, 20, 100);
  trail.move(13, 24, 120);
  const [dot, line] = trail.segments;
  assert.deepEqual([dot.x1, dot.y1, dot.x2, dot.y2, dot.time], [10, 20, 10, 20, 100]);
  assert.deepEqual([line.x1, line.y1, line.x2, line.y2, line.time], [10, 20, 13, 24, 120]);
  assert.ok(Number.isFinite(dot.hue));
  assert.ok(line.hue > dot.hue);
});

test('leaving the drawing area ends the stroke so reentry does not bridge it', () => {
  const trail = new Trail();
  trail.move(10, 20, 100);
  trail.move(20, 30, 120);
  trail.end();
  trail.move(500, 400, 140);
  const segment = trail.segments.at(-1);
  assert.deepEqual([segment.x1, segment.y1, segment.x2, segment.y2], [500, 400, 500, 400]);
  assert.equal(trail.segments.length, 3);
});

test('enthusiastic movement keeps only the newest bounded set of segments', () => {
  const trail = new Trail();
  for (let index = 0; index < MAX_SEGMENTS * 5; index++) {
    trail.move(index, index * 2, index);
    assert.ok(trail.segments.length <= MAX_SEGMENTS);
  }
  assert.equal(trail.segments.length, MAX_SEGMENTS);
  assert.equal(trail.segments[0].time, MAX_SEGMENTS * 4);
  assert.equal(trail.segments.at(-1).time, MAX_SEGMENTS * 5 - 1);
  assert.ok(trail.segments.every(segment => segment.hue >= 0 && segment.hue < 360));
});

test('segments expire exactly at their lifetime while newer paint remains', () => {
  const trail = new Trail();
  trail.move(0, 0, 100);
  trail.move(10, 10, 200);
  trail.move(20, 20, 300);
  trail.prune(100 + TRAIL_LIFETIME - 1);
  assert.equal(trail.segments.length, 3);
  trail.prune(100 + TRAIL_LIFETIME);
  assert.deepEqual(trail.segments.map(segment => segment.time), [200, 300]);
  trail.prune(300 + TRAIL_LIFETIME);
  assert.deepEqual(trail.segments, []);
});

test('clearing removes all paint and starts the next stroke with a dot', () => {
  const trail = new Trail();
  trail.move(10, 20, 100);
  trail.move(20, 30, 120);
  trail.clear();
  assert.deepEqual(trail.segments, []);
  trail.move(70, 80, 140);
  const segment = trail.segments[0];
  assert.deepEqual([segment.x1, segment.y1, segment.x2, segment.y2], [70, 80, 70, 80]);
  assert.equal(trail.segments.length, 1);
});

test('stationary pointer events do not accumulate or keep old paint alive', () => {
  const trail = new Trail();
  for (let time = 0; time < 1000; time++) trail.move(10, 20, time);
  assert.equal(trail.segments.length, 1);
  assert.equal(trail.segments[0].time, 0);
  trail.prune(TRAIL_LIFETIME);
  assert.deepEqual(trail.segments, []);
});
