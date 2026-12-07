import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatchRound, FALL_DURATION, CATCH_PAUSE, MISS_PAUSE } from '../public/games/little-catch/round.mjs';

function advance(round, seconds, direction = 0) {
  while (seconds > 1e-10) {
    const step = Math.min(seconds, .05);
    round.step(step, direction);
    seconds -= step;
  }
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should equal ${expected}`);
}

test('a round starts only when ready and never replaces an active item', () => {
  const round = new CatchRound(600, 120, 48);
  assert.equal(round.phase, 'ready');
  assert.equal(round.bucketX, 300);
  assert.equal(round.progress, 0);
  assert.equal(round.elapsed, 0);
  assert.equal(round.start(() => .25), true);
  const itemX = round.itemX;
  round.step(.05);
  assert.equal(round.start(() => .75), false);
  assert.equal(round.phase, 'falling');
  assert.equal(round.itemX, itemX);
  close(round.progress, .05 / FALL_DURATION);
  round.moveBucket(itemX);
  advance(round, FALL_DURATION - .05);
  assert.equal(round.phase, 'caught');
  assert.equal(round.start(() => .75), false);
  assert.equal(round.itemX, itemX);
});

test('edge items stay inside the paper and remain reachable by the bucket', () => {
  for (const random of [0, .999999]) {
    const round = new CatchRound(320, 120, 52);
    round.moveBucket(-1000);
    assert.equal(round.bucketX, 68);
    round.moveBucket(1000);
    assert.equal(round.bucketX, 252);
    round.start(() => random);
    assert.ok(round.itemX >= 34 && round.itemX <= 286);
    round.moveBucket(round.itemX);
    advance(round, FALL_DURATION);
    assert.equal(round.phase, 'caught');
  }
  const tiny = new CatchRound(60, 100, 80);
  tiny.moveBucket(-1000);
  tiny.start(() => 0);
  assert.equal(tiny.bucketX, 30);
  assert.equal(tiny.itemX, 30);
  tiny.moveBucket(1000);
  assert.equal(tiny.bucketX, 30);
});

test('edge pictures on a narrow screen require moving the bucket to catch them', () => {
  for (const random of [0, .999999]) {
    const centered = new CatchRound(294, 112, 70);
    centered.start(() => random);
    advance(centered, FALL_DURATION);
    assert.equal(centered.phase, 'missed');

    const moved = new CatchRound(294, 112, 70);
    moved.start(() => random);
    moved.moveBucket(moved.itemX);
    advance(moved, FALL_DURATION);
    assert.equal(moved.phase, 'caught');
  }
});

test('falling and success feedback keep their fixed duration across rounds', () => {
  const round = new CatchRound(600, 120, 48);
  for (let count = 0; count < 2; count++) {
    assert.equal(round.start(() => .5), true);
    assert.equal(round.progress, 0);
    assert.equal(round.elapsed, 0);
    advance(round, FALL_DURATION - .01);
    assert.equal(round.phase, 'falling');
    close(round.progress, (FALL_DURATION - .01) / FALL_DURATION);
    assert.equal(round.step(.01), 'caught');
    assert.equal(round.progress, 1);
    assert.equal(round.elapsed, 0);
    advance(round, CATCH_PAUSE - .01);
    assert.equal(round.phase, 'caught');
    assert.equal(round.step(.01), 'ready');
    assert.equal(round.elapsed, 0);
    round.step(.05);
    assert.equal(round.phase, 'ready');
  }
});

test('partial overlap counts as a catch, while a miss gets a shorter pause', () => {
  const caught = new CatchRound(600, 100, 40);
  caught.start(() => .5);
  caught.moveBucket(245);
  advance(caught, FALL_DURATION);
  assert.equal(caught.phase, 'caught');

  const missed = new CatchRound(600, 100, 40);
  missed.start(() => .5);
  missed.moveBucket(244.99);
  advance(missed, FALL_DURATION);
  assert.equal(missed.phase, 'missed');
  assert.equal(missed.start(() => .5), false);
  advance(missed, MISS_PAUSE - .01);
  assert.equal(missed.phase, 'missed');
  assert.equal(missed.step(.01), 'ready');
  assert.ok(MISS_PAUSE < CATCH_PAUSE);
});

test('resizing preserves horizontal proportions and the current round timing', () => {
  const round = new CatchRound(800, 120, 64);
  round.moveBucket(200);
  round.start(() => .75);
  const originalItemX = round.itemX;
  advance(round, 2);
  const progress = round.progress;
  round.resize(400, 100, 48);
  assert.equal(round.width, 400);
  assert.equal(round.bucketWidth, 100);
  assert.equal(round.itemWidth, 48);
  assert.equal(round.bucketX, 100);
  assert.equal(round.itemX, originalItemX / 2);
  assert.equal(round.phase, 'falling');
  assert.equal(round.progress, progress);
  close(round.elapsed, 2);
  round.resize(80, 120, 96);
  assert.equal(round.bucketX, 40);
  assert.equal(round.itemX, 40);
  assert.equal(round.progress, progress);
  advance(round, FALL_DURATION - 2);
  round.step(.05);
  round.resize(400, 100, 48);
  assert.equal(round.phase, 'caught');
  close(round.elapsed, .05);
});

test('held arrows move the bucket in either direction, including during feedback', () => {
  const round = new CatchRound(800, 120, 48);
  const distance = Math.max(220, round.width * .45) * .05;
  round.step(.05, -1);
  close(round.bucketX, 400 - distance);
  round.step(.05, 1);
  close(round.bucketX, 400);
  round.step(.05, 0);
  close(round.bucketX, 400);
  round.start(() => .5);
  advance(round, FALL_DURATION);
  round.step(.05, 1);
  close(round.bucketX, 400 + distance);
  assert.equal(round.phase, 'caught');
  advance(round, 5, 1);
  assert.equal(round.bucketX, 732);
  advance(round, 5, -1);
  assert.equal(round.bucketX, 68);
});

test('a long frame advances only 50ms and cannot skip falling or feedback', () => {
  const round = new CatchRound(600, 120, 48);
  round.start(() => .5);
  assert.equal(round.step(1000, 1), 'falling');
  close(round.elapsed, .05);
  close(round.progress, .05 / FALL_DURATION);
  close(round.bucketX, 300 + Math.max(220, 600 * .45) * .05);
  advance(round, FALL_DURATION - .05);
  assert.equal(round.phase, 'caught');
  assert.equal(round.step(1000), 'caught');
  close(round.elapsed, .05);
});
