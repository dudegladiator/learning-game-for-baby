import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, ItemDeck } from '../public/games/little-catch/items.mjs';

test('the collection has at least 200 distinct labelled pictures and the five basic shapes', () => {
  const shapes = new Set(['circle', 'square', 'triangle', 'star', 'heart']);
  assert.ok(items.length >= 200);
  assert.equal(new Set(items.map(item => item.name.toLowerCase())).size, items.length);
  assert.equal(new Set(items.map(item => item.picture.replaceAll('\uFE0F', ''))).size, items.length);
  for (const item of items) {
    assert.ok(item.name.trim());
    assert.equal(item.name, item.name.trim());
    assert.ok(shapes.has(item.picture) || /\p{Extended_Pictographic}/u.test(item.picture), item.name);
  }
  assert.deepEqual(new Set(items.filter(item => shapes.has(item.picture)).map(item => item.picture)), shapes);
});

test('each shuffled cycle contains every item exactly once', () => {
  const expected = items.map(item => item.name).sort();
  for (const random of [() => 0, () => 0.5, () => 0.999999]) {
    const deck = new ItemDeck(random);
    for (let cycle = 0; cycle < 3; cycle++) {
      const drawn = Array.from({ length: items.length }, () => deck.next());
      assert.ok(drawn.every(item => items.includes(item)));
      assert.equal(new Set(drawn).size, items.length);
      assert.deepEqual(drawn.map(item => item.name).sort(), expected);
    }
  }
});

test('refilling avoids an immediate repeat even when the next shuffle would start with it', () => {
  let calls = 0;
  const deck = new ItemDeck(() => calls++ < items.length - 1 ? 0.999999 : 0);
  const firstCycle = Array.from({ length: items.length }, () => deck.next());
  const secondCycle = Array.from({ length: items.length }, () => deck.next());
  assert.notEqual(secondCycle[0], firstCycle.at(-1));
  assert.equal(new Set(secondCycle).size, items.length);
  assert.deepEqual(new Set(secondCycle), new Set(items));
});

test('different random inputs change the order without mutating the catalogue', () => {
  const original = structuredClone(items);
  const low = new ItemDeck(() => 0);
  const high = new ItemDeck(() => 0.999999);
  assert.notEqual(low.next(), high.next());
  for (let index = 0; index < items.length * 2; index++) {
    low.next();
    high.next();
  }
  assert.deepEqual(items, original);
});

test('separate play sessions have independent decks', () => {
  const first = new ItemDeck(() => 0.5);
  const second = new ItemDeck(() => 0.5);
  assert.equal(first.next(), second.next());
  const expectedSecond = first.next();
  for (let index = 0; index < 20; index++) first.next();
  assert.equal(second.next(), expectedSecond);
});
