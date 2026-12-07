import { keyForEvent, surpriseForKey } from './data.mjs';
import { toggleFullscreen } from '../../shared/fullscreen.mjs';
import { protectPlay } from '../../shared/input-guard.mjs';

protectPlay();

const sky = document.querySelector('#sky');
const welcome = document.querySelector('#welcome');
const keyboard = document.querySelector('#keyboard');
const showKeys = document.querySelector('#show-keys');
const full = document.querySelector('#full');
const colors = ['#e6b4ff', '#9de3ee', '#ffe19c', '#b4e5bb', '#ffb8c9'];
const active = new Map();
const previousWords = new Map();
const lifetime = 6500;
const maxObjects = 10;
let lastRegion = -1;
let lastSpawn = -Infinity;

function remove(object) {
  clearTimeout(active.get(object));
  active.delete(object);
  object.remove();
  welcome.hidden = active.size !== 0;
}

function play(object) {
  clearTimeout(active.get(object));
  object.classList.remove('playing');
  void object.offsetWidth;
  object.classList.add('playing');
  active.set(object, setTimeout(() => remove(object), lifetime));
}

function randomPosition() {
  // Move to a different part of the sky with each press.
  lastRegion = (lastRegion + 1 + Math.floor(Math.random() * 5)) % 6;
  return {
    x: ((lastRegion % 3) + .25 + Math.random() * .5) / 3,
    y: (Math.floor(lastRegion / 3) + .3 + Math.random() * .4) / 2,
  };
}

function spawn(key, position = randomPosition()) {
  const previousKey = key.length === 1 ? key.toUpperCase() : key;
  const entry = surpriseForKey(key, previousWords.get(previousKey));
  previousWords.set(previousKey, entry.word);
  if (active.size >= maxObjects) remove(active.keys().next().value);

  const object = document.createElement('button');
  object.className = 'surprise';
  object.type = 'button';
  object.tabIndex = -1;
  object.dataset.motion = entry.motion;
  object.setAttribute('aria-label', `${entry.keyLabel}: ${entry.word}. Play again`);
  object.style.setProperty('--x', `${position.x * 100}%`);
  object.style.setProperty('--y', `${position.y * 100}%`);
  object.style.setProperty('--accent', colors[Math.floor(Math.random() * colors.length)]);

  const label = document.createElement('span');
  label.className = `key-label${entry.keyLabel.length > 2 ? ' long' : ''}`;
  label.textContent = entry.keyLabel;
  const picture = document.createElement('span');
  picture.className = 'picture';
  picture.setAttribute('aria-hidden', 'true');
  if (entry.picture.endsWith('.svg')) {
    const image = document.createElement('img');
    image.src = entry.picture;
    image.alt = '';
    image.draggable = false;
    picture.append(image);
  } else {
    picture.textContent = entry.picture;
  }
  const word = document.createElement('span');
  word.className = 'word';
  word.textContent = entry.word;
  object.append(label, picture, word);
  object.addEventListener('click', event => {
    event.stopPropagation();
    play(object);
  });
  sky.append(object);
  welcome.hidden = true;
  play(object);
  lastSpawn = performance.now();
}

document.addEventListener('keydown', event => {
  if (document.hidden) return;
  const key = keyForEvent(event);
  if (!key) return;
  // Keep keyboard activation of page controls usable.
  if ((key === 'Enter' || key === ' ') && event.target.closest?.('a, button, summary')) return;
  if (!['Tab', 'Escape', 'Control', 'Alt', 'Meta', 'Shift', 'CapsLock', 'NumLock', 'ScrollLock'].includes(key) && !/^F\d+$/.test(key)) {
    event.preventDefault();
  }
  if (event.repeat && performance.now() - lastSpawn < 180) return;
  spawn(key);
});

sky.addEventListener('click', event => {
  const rect = sky.getBoundingClientRect();
  spawn(String.fromCharCode(65 + Math.floor(Math.random() * 26)), {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  });
});

for (const key of '1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ*?! ') {
  const button = document.createElement('button');
  button.className = 'key';
  button.type = 'button';
  button.textContent = key === ' ' ? '␣' : key;
  button.setAttribute('aria-label', key === ' ' ? 'Space' : key);
  button.addEventListener('click', () => spawn(key));
  keyboard.append(button);
}
showKeys.addEventListener('click', () => {
  keyboard.hidden = !keyboard.hidden;
  showKeys.setAttribute('aria-expanded', String(!keyboard.hidden));
  showKeys.lastElementChild.textContent = keyboard.hidden ? 'Show keys' : 'Hide keys';
});

// Keep the whole object visible when the touch keyboard reduces the play area.
new ResizeObserver(() => {
  sky.style.setProperty('--scene-scale', Math.min(1, sky.clientHeight / 200));
}).observe(sky);

if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  });
}

function clearSky() {
  for (const object of active.keys()) remove(object);
}
window.addEventListener('pagehide', clearSky);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearSky();
});
