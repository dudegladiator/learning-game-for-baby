import { alphabet, letterIndex } from './data.mjs';
import { speak, stopSpeech } from '../../shared/audio.mjs';
import { toggleFullscreen } from '../../shared/fullscreen.mjs';
import { protectPlay } from '../../shared/input-guard.mjs';

protectPlay();

const letter = document.querySelector('#letter');
const picture = document.querySelector('#picture');
const word = document.querySelector('#word');
const keyboard = document.querySelector('#keyboard');
const sound = document.querySelector('#sound');
const full = document.querySelector('#full');
const colors = ['#287bc2', '#bd615a', '#437cbb', '#9a67b7', '#32988c', '#c07831'];
let current = 0;
let muted = false;

function pronounce() {
  if (!muted) speak(`${letter.textContent} for ${alphabet[current].word}`);
}

function show(index, animate = true) {
  current = index;
  const key = String.fromCharCode(65 + index);
  const entry = alphabet[index];
  letter.textContent = key;
  letter.style.setProperty('--letter-color', colors[index % colors.length]);
  if (entry.picture.endsWith('.svg')) {
    const image = document.createElement('img');
    image.src = entry.picture;
    image.alt = '';
    picture.replaceChildren(image);
  } else {
    picture.textContent = entry.picture;
  }
  word.textContent = entry.word;
  picture.setAttribute('aria-label', `Hear ${key} for ${entry.word}`);
  Array.from(keyboard.children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
  });
  if (animate) {
    for (const element of [letter, picture, word]) {
      element.classList.remove('pop');
      void element.offsetWidth;
      element.classList.add('pop');
    }
    pronounce();
  }
}

alphabet.forEach((_, index) => {
  const button = document.createElement('button');
  button.className = 'key';
  button.textContent = String.fromCharCode(65 + index);
  button.addEventListener('click', () => show(index));
  keyboard.append(button);
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const index = letterIndex(event.key);
  if (index < 0) return;
  event.preventDefault();
  show(index);
});
picture.addEventListener('click', pronounce);
if (globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance) {
  sound.hidden = false;
  sound.addEventListener('click', () => {
    muted = !muted;
    sound.textContent = muted ? '🔇' : '🔊';
    sound.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    if (muted) stopSpeech();
    else pronounce();
  });
  window.addEventListener('pagehide', stopSpeech);
} else {
  picture.setAttribute('aria-disabled', 'true');
}
if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  });
}
show(0, false);
