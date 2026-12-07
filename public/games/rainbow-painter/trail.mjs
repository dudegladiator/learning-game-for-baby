export const TRAIL_LIFETIME = 3500;
export const MAX_SEGMENTS = 400;

export class Trail {
  segments = [];
  #previous = null;
  #hue = 0;

  move(x, y, time) {
    if (this.#previous?.x === x && this.#previous.y === y) return;
    const previous = this.#previous || { x, y };
    this.#hue = (this.#hue + Math.hypot(x - previous.x, y - previous.y) * 0.6) % 360;
    this.segments.push({
      x1: previous.x, y1: previous.y, x2: x, y2: y, time, hue: this.#hue,
    });
    if (this.segments.length > MAX_SEGMENTS) {
      this.segments.splice(0, this.segments.length - MAX_SEGMENTS);
    }
    this.#previous = { x, y };
  }

  end() {
    this.#previous = null;
  }

  prune(time) {
    this.segments = this.segments.filter(segment => time - segment.time < TRAIL_LIFETIME);
  }

  clear() {
    this.segments.length = 0;
    this.end();
    this.#hue = 0;
  }
}
