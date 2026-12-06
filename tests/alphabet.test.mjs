import { test } from 'node:test';
import assert from 'node:assert/strict';
import { games } from '../public/games/catalogue.mjs';
import { alphabet, letterIndex } from '../public/games/alphabet/data.mjs';

test('all 26 letters have a matching word and picture', () => {
  assert.equal(alphabet.length, 26);
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    assert.equal(alphabet[i].word[0], letter);
    assert.ok(alphabet[i].picture);
    assert.equal(letterIndex(letter), i);
    assert.equal(letterIndex(letter.toLowerCase()), i);
  }
  assert.equal(alphabet[0].word, 'Apple');
  assert.equal(alphabet[25].word, 'Zebra');
});

test('non-letter input is ignored', () => {
  for (const key of ['1', 'Enter', ' ', 'ArrowLeft', '', 'AB', 'é']) {
    assert.equal(letterIndex(key), -1);
  }
});

test('alphabet game is registered on the homepage', () => {
  assert.ok(games.some(game => game.url === '/games/alphabet/'));
});
