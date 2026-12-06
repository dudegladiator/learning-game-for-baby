import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { games } from '../public/games/catalogue.mjs';
import { speak, stopSpeech } from '../public/shared/audio.mjs';
import { toggleFullscreen } from '../public/shared/fullscreen.mjs';

test('catalogue entries have unique routes and existing game pages', () => {
  assert.ok(Array.isArray(games));
  const urls = new Set();
  for (const game of games) {
    for (const field of ['name', 'icon', 'color', 'url']) assert.ok(game[field]);
    assert.match(game.url, /^\/games\/[a-z0-9-]+\/$/);
    assert.ok(!urls.has(game.url));
    urls.add(game.url);
    assert.ok(existsSync(new URL('../public' + game.url + 'index.html', import.meta.url)));
  }
});

test('speech replaces previous pronunciation and supports stopping', () => {
  const calls = [];
  globalThis.speechSynthesis = {
    cancel() { calls.push('cancel'); },
    speak(utterance) { calls.push(utterance); },
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  try {
    assert.equal(speak('A for Apple'), true);
    assert.equal(calls[0], 'cancel');
    assert.equal(calls[1].text, 'A for Apple');
    assert.equal(calls[1].lang, 'en');
    assert.ok(calls[1].rate < 1);
    stopSpeech();
    assert.equal(calls[2], 'cancel');
  } finally {
    delete globalThis.speechSynthesis;
    delete globalThis.SpeechSynthesisUtterance;
  }
});

test('speech is optional when the browser does not support it', () => {
  assert.equal(speak('Hello'), false);
  assert.doesNotThrow(stopSpeech);
});

test('fullscreen can enter and exit', async () => {
  const root = { requestFullscreen: async () => { globalThis.document.fullscreenElement = root; } };
  globalThis.document = {
    documentElement: root,
    fullscreenElement: null,
    exitFullscreen: async () => { globalThis.document.fullscreenElement = null; },
  };
  try {
    assert.equal(await toggleFullscreen(), true);
    assert.equal(globalThis.document.fullscreenElement, root);
    assert.equal(await toggleFullscreen(), true);
    assert.equal(globalThis.document.fullscreenElement, null);
  } finally {
    delete globalThis.document;
  }
});

test('fullscreen is optional and a blocked request does not break the game', async () => {
  globalThis.document = { documentElement: {}, fullscreenElement: null };
  try {
    assert.equal(await toggleFullscreen(), false);
    globalThis.document.documentElement.requestFullscreen = async () => { throw new Error('Denied'); };
    assert.equal(await toggleFullscreen(), false);
  } finally {
    delete globalThis.document;
  }
});
