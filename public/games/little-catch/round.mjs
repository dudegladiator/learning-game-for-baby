export const FALL_DURATION = 6.5;
export const CATCH_PAUSE = 1.4;
export const MISS_PAUSE = .65;

function clampCenter(x, width, size) {
  const edge = Math.min(width / 2, size / 2 + 8);
  return Math.max(edge, Math.min(x, width - edge));
}

export class CatchRound {
  width = 0;
  bucketX = 0;
  itemX = 0;
  progress = 0;
  elapsed = 0;
  phase = 'ready';

  constructor(width, bucketWidth, itemWidth) {
    this.resize(width, bucketWidth, itemWidth);
  }

  resize(width, bucketWidth, itemWidth) {
    const bucketX = this.width ? this.bucketX / this.width * width : width / 2;
    const itemX = this.width ? this.itemX / this.width * width : width / 2;
    this.width = width;
    this.bucketWidth = bucketWidth;
    this.itemWidth = itemWidth;
    this.moveBucket(bucketX);
    this.itemX = clampCenter(itemX, width, itemWidth);
  }

  moveBucket(x) {
    this.bucketX = clampCenter(x, this.width, this.bucketWidth);
  }

  start(random = Math.random) {
    if (this.phase !== 'ready') return false;
    const edge = Math.min(this.width / 2, this.itemWidth / 2 + 8);
    this.itemX = edge + random() * (this.width - edge * 2);
    this.progress = 0;
    this.elapsed = 0;
    this.phase = 'falling';
    return true;
  }

  step(seconds, direction = 0) {
    const dt = Math.min(seconds, .05);
    this.moveBucket(this.bucketX + direction * Math.max(220, this.width * .45) * dt);
    if (this.phase === 'falling') {
      this.elapsed += dt;
      this.progress = Math.min(1, this.elapsed / FALL_DURATION);
      // Allow for rounding when adding fractional frame times.
      if (this.elapsed >= FALL_DURATION - 1e-9) {
        const overlap = this.bucketWidth / 2 + this.itemWidth / 8;
        this.phase = Math.abs(this.itemX - this.bucketX) <= overlap ? 'caught' : 'missed';
        this.progress = 1;
        this.elapsed = 0;
      }
    } else if (this.phase === 'caught' || this.phase === 'missed') {
      this.elapsed += dt;
      const pause = this.phase === 'caught' ? CATCH_PAUSE : MISS_PAUSE;
      if (this.elapsed >= pause - 1e-9) {
        this.phase = 'ready';
        this.elapsed = 0;
      }
    }
    return this.phase;
  }
}
