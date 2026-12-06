import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { letters, surpriseForKey, keyForEvent } from '../public/games/night-sky/data.mjs';

const motions = new Set(['fall', 'swim', 'fly', 'rise', 'bounce', 'flutter', 'spin', 'sway', 'twinkle']);

test('every letter has several matching pictures and supported animations', () => {
  assert.deepEqual(Object.keys(letters), Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  for (const [key, entries] of Object.entries(letters)) {
    assert.ok(entries.length >= 2 && entries.length <= 3);
    assert.equal(new Set(entries.map(entry => entry.word)).size, entries.length);
    for (const entry of entries) {
      assert.equal(entry.word[0], key);
      assert.ok(entry.picture);
      assert.ok(motions.has(entry.motion));
      if (entry.picture.endsWith('.svg')) {
        assert.ok(existsSync(new URL('../public/games/night-sky/' + entry.picture, import.meta.url)));
      }
    }
  }
  assert.equal(letters.A.find(entry => entry.word === 'Apple').motion, 'fall');
  assert.equal(letters.F.find(entry => entry.word === 'Fish').motion, 'swim');
});

test('repeated letters vary without immediately repeating the previous object', () => {
  for (const key of Object.keys(letters)) {
    const first = surpriseForKey(key, undefined, () => 0);
    const next = surpriseForKey(key, first.word, () => 0);
    assert.notEqual(next.word, first.word);
    assert.deepEqual(surpriseForKey(key.toLowerCase(), undefined, () => 0), first);
    assert.equal(first.keyLabel, key);
    assert.equal(surpriseForKey(key, undefined, () => 0.999).word, letters[key].at(-1).word);
  }
});

test('digits display their own number and name', () => {
  const names = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  names.forEach((name, index) => {
    const result = surpriseForKey(String(index));
    assert.equal(result.keyLabel, String(index));
    assert.equal(result.word, name);
    assert.ok(result.picture);
    assert.ok(motions.has(result.motion));
  });
});

test('punctuation, named keys, and non-English characters all produce surprises', () => {
  const keys = [
    ...Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)),
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Backspace', 'Tab',
    'Escape', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'CapsLock',
    'Control', 'Alt', 'Meta', 'Shift', 'NumLock', 'F1', 'F12', 'é', 'अ', '猫', '😀',
  ];
  for (const key of keys) {
    const result = surpriseForKey(key);
    assert.ok(result.keyLabel.trim(), key);
    assert.ok(result.word, key);
    assert.ok(result.picture, key);
    assert.ok(motions.has(result.motion), key);
  }
  assert.equal(surpriseForKey('*').word, 'Star');
  assert.equal(surpriseForKey('@').word, 'Snail');
  assert.equal(surpriseForKey(' ').keyLabel, 'Space');
});

test('ordinary and held keys reach the game, including standalone modifiers', () => {
  for (const key of ['a', 'A', '1', '?', ' ', 'ArrowLeft', 'Enter', 'Backspace', 'Tab', 'Escape', 'F1']) {
    assert.equal(keyForEvent({ key }), key);
    assert.equal(keyForEvent({ key, repeat: true }), key);
  }
  assert.equal(keyForEvent({ key: 'A', shiftKey: true }), 'A');
  assert.equal(keyForEvent({ key: 'Control', ctrlKey: true }), 'Control');
  assert.equal(keyForEvent({ key: 'Alt', altKey: true }), 'Alt');
  assert.equal(keyForEvent({ key: 'Meta', metaKey: true }), 'Meta');
  assert.equal(keyForEvent({ key: 'Shift', shiftKey: true }), 'Shift');
});

test('browser shortcuts and incomplete composition stay outside the game', () => {
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
    assert.equal(keyForEvent({ key: 'r', [modifier]: true }), null);
    assert.equal(keyForEvent({ key: 'ArrowLeft', [modifier]: true }), null);
  }
  for (const key of ['', 'Dead', 'Process', 'Unidentified']) {
    assert.equal(keyForEvent({ key }), null);
  }
  assert.equal(keyForEvent({ key: 'a', isComposing: true }), null);
  assert.equal(keyForEvent({ key: '@', ctrlKey: true, altKey: true, getModifierState: key => key === 'AltGraph' }), '@');
  assert.equal(keyForEvent({ key: 'ArrowLeft', ctrlKey: true, altKey: true, getModifierState: () => true }), null);
});
