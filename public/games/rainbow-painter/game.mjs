import { Trail, TRAIL_LIFETIME } from './trail.mjs';
import { toggleFullscreen } from '../../shared/fullscreen.mjs';
import { protectPlay } from '../../shared/input-guard.mjs';

protectPlay();

const playground = document.querySelector('#playground');
const canvas = document.querySelector('#paint');
const context = canvas.getContext('2d');
const stamps = document.querySelector('#stamps');
const welcome = document.querySelector('#welcome');
const brush = document.querySelector('#brush');
const full = document.querySelector('#full');
const trail = new Trail();
const pictures = [['flower', '🌼'], ['butterfly', '🦋'], ['star', '⭐']];
const activeStamps = [];
let lastStamp = -1;
let frame = 0;
let width = 0;
let height = 0;
let pixelRatio = 1;

function draw(now) {
  frame = 0;
  trail.prune(now);
  context.clearRect(0, 0, width, height);
  context.lineCap = 'round';
  context.lineWidth = Math.min(28, Math.max(18, width / 40));
  for (const segment of trail.segments) {
    context.globalAlpha = Math.min(1, (TRAIL_LIFETIME - (now - segment.time)) / 1200);
    const color = `hsl(${segment.hue} 82% 61%)`;
    context.strokeStyle = color;
    context.fillStyle = color;
    context.beginPath();
    if (segment.x1 === segment.x2 && segment.y1 === segment.y2) {
      context.arc(segment.x1, segment.y1, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(segment.x1, segment.y1);
      context.lineTo(segment.x2, segment.y2);
      context.stroke();
    }
  }
  while (activeStamps.length && activeStamps[0].until <= now) {
    activeStamps.shift().element.remove();
  }
  welcome.hidden = trail.segments.length > 0 || activeStamps.length > 0;
  if (welcome.hidden) frame = requestAnimationFrame(draw);
}

function requestDraw() {
  welcome.hidden = true;
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}

function addStamp(x, y) {
  lastStamp = lastStamp < 0 ? Math.floor(Math.random() * pictures.length)
    : (lastStamp + 1 + Math.floor(Math.random() * (pictures.length - 1))) % pictures.length;
  const [kind, picture] = pictures[lastStamp];
  const element = document.createElement('span');
  element.className = 'stamp';
  element.dataset.kind = kind;
  element.style.setProperty('--x', `${x}px`);
  element.style.setProperty('--y', `${y}px`);
  element.style.setProperty('--tilt', `${Math.random() * 24 - 12}deg`);
  const image = document.createElement('span');
  image.className = 'picture';
  image.textContent = picture;
  element.append(image);
  if (activeStamps.length === 10) activeStamps.shift().element.remove();
  stamps.append(element);
  activeStamps.push({ element, until: performance.now() + 3500 });
  requestDraw();
}

function endStroke() {
  trail.end();
  brush.hidden = true;
}

function clearPlayground() {
  cancelAnimationFrame(frame);
  frame = 0;
  trail.clear();
  for (const stamp of activeStamps) stamp.element.remove();
  activeStamps.length = 0;
  context.clearRect(0, 0, width, height);
  brush.hidden = true;
  welcome.hidden = false;
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(bounds.width * ratio);
  const pixelHeight = Math.round(bounds.height * ratio);
  if (canvas.width === pixelWidth && canvas.height === pixelHeight && pixelRatio === ratio) return;
  width = bounds.width;
  height = bounds.height;
  pixelRatio = ratio;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  clearPlayground();
}

function position(event) {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function paint(event) {
  if (!event.isPrimary) return;
  const { x, y } = position(event);
  if (x < 0 || y < 0 || x > width || y > height) {
    endStroke();
    return;
  }
  trail.move(x, y, performance.now());
  brush.hidden = event.pointerType !== 'mouse';
  brush.style.left = `${x}px`;
  brush.style.top = `${y}px`;
  brush.style.setProperty('--brush-color', `hsl(${trail.segments.at(-1)?.hue ?? 0} 82% 61%)`);
  requestDraw();
}

playground.addEventListener('pointermove', paint);
playground.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  playground.focus({ preventScroll: true });
  paint(event);
  const { x, y } = position(event);
  addStamp(x, y);
});
playground.addEventListener('pointerup', event => {
  if (event.pointerType !== 'mouse') endStroke();
});
playground.addEventListener('pointerleave', endStroke);
playground.addEventListener('pointercancel', endStroke);
playground.addEventListener('lostpointercapture', endStroke);
playground.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  addStamp(width / 2, height / 2);
});

if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  });
}

new ResizeObserver(resize).observe(playground);
window.addEventListener('resize', resize);
window.addEventListener('pagehide', clearPlayground);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearPlayground();
});
resize();
