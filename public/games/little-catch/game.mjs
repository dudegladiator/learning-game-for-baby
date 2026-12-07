import { ItemDeck } from './items.mjs';
import { CatchRound, MISS_PAUSE } from './round.mjs';
import { protectPlay } from '../../shared/input-guard.mjs';
import { toggleFullscreen } from '../../shared/fullscreen.mjs';

protectPlay();

const field = document.querySelector('#field');
const bucket = document.querySelector('#bucket');
const mouth = document.querySelector('#bucket-mouth');
const drop = document.querySelector('#drop');
const label = document.querySelector('#drop-label');
const picture = document.querySelector('#drop-picture');
const full = document.querySelector('#full');
const deck = new ItemDeck();
const shapes = new Set(['circle', 'square', 'triangle', 'star', 'heart']);
const held = new Set();
let round;
let frame = 0;
let previousTime = null;
let pageActive = true;
let keyboardInput = false;
let lastPointerX = null;
let fallEnd = 10;
let labelEdge = 0;

function measureFall() {
  const bounds = field.getBoundingClientRect();
  const rim = mouth.getBoundingClientRect();
  fallEnd = Math.max(10, rim.top - bounds.top - field.clientTop + rim.height / 2 - drop.offsetHeight);
  labelEdge = Math.min(round.width / 2, label.offsetWidth / 2 + 8);
}

function nextItem() {
  if (!round.start()) return;
  const item = deck.next();
  label.textContent = item.name;
  label.classList.toggle('long-name', item.name.length > 9);
  picture.className = shapes.has(item.picture) ? `picture shape shape-${item.picture}` : 'picture';
  picture.textContent = shapes.has(item.picture) ? '' : item.picture;
  field.dataset.state = 'falling';
  measureFall();
}

function render() {
  bucket.style.left = `${round.bucketX}px`;
  if (field.dataset.state !== round.phase) field.dataset.state = round.phase;
  const x = round.phase === 'caught' ? round.bucketX : round.itemX;
  let y = 10 + (fallEnd - 10) * round.progress;
  if (round.phase === 'missed') {
    y += round.elapsed / MISS_PAUSE * (field.clientHeight - fallEnd + drop.offsetHeight);
  }
  // Pictures can reach the edges without clipping their wider name labels.
  const labelX = Math.max(labelEdge, Math.min(x, round.width - labelEdge));
  label.style.transform = `translateX(${labelX - x}px)`;
  drop.style.transform = `translate(${x}px, ${y}px)`;
}

function tick(now) {
  frame = 0;
  const seconds = previousTime === null ? 0 : (now - previousTime) / 1000;
  previousTime = now;
  const direction = keyboardInput ? Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft')) : 0;
  round.step(seconds, direction);
  if (round.phase === 'ready') nextItem();
  render();
  frame = requestAnimationFrame(tick);
}

function pause() {
  held.clear();
  keyboardInput = false;
  previousTime = null;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
}

function resume() {
  if (round && !frame && pageActive && !document.hidden) {
    previousTime = null;
    frame = requestAnimationFrame(tick);
  }
}

function resize() {
  if (!field.clientWidth || !field.clientHeight) return;
  drop.hidden = false;
  if (round) round.resize(field.clientWidth, bucket.offsetWidth, picture.offsetWidth);
  else round = new CatchRound(field.clientWidth, bucket.offsetWidth, picture.offsetWidth);
  if (round.phase === 'ready') nextItem();
  measureFall();
  lastPointerX = null;
  render();
  resume();
}

function movePointer(event) {
  if (!round || !event.isPrimary) return;
  if (event.type === 'pointermove' && event.clientX === lastPointerX) return;
  const bounds = field.getBoundingClientRect();
  lastPointerX = event.clientX;
  keyboardInput = false;
  held.clear();
  round.moveBucket(event.clientX - bounds.left - field.clientLeft);
  render();
}

field.addEventListener('pointermove', movePointer);
field.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  field.focus({ preventScroll: true });
  movePointer(event);
});
document.addEventListener('keydown', event => {
  if (document.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  // A mouse movement takes over until the next fresh arrow press.
  if (event.repeat && !keyboardInput) return;
  keyboardInput = true;
  held.add(event.key);
});
// Clear a held arrow even when a modifier makes the shared guard intercept keyup.
window.addEventListener('keyup', event => held.delete(event.key), true);
window.addEventListener('blur', () => { pageActive = false; pause(); });
window.addEventListener('focus', () => { pageActive = true; resume(); });
window.addEventListener('pagehide', () => { pageActive = false; pause(); });
window.addEventListener('pageshow', () => { pageActive = true; resume(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else resume();
});

if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  });
}

resize();
new ResizeObserver(resize).observe(field);
