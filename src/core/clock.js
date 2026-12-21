// Scene time: the real clock, a fixed hour today, or a time-lapse.
// Everything that depends on time asks the clock, never Date.now() directly.

export class Clock {
  constructor(config, nowFn = () => Date.now()) {
    this.config = config;
    this.nowFn = nowFn;
    this.lapseOrigin = null;   // [realMs, sceneMs] when the current lapse started
    this.lastMode = null;
  }

  /** Current scene time as a Date. */
  now() {
    const c = this.config;
    const real = this.nowFn();
    const modeKey = `${c.timeMode}:${c.timeSpeed}:${c.fixedHour}`;
    if (modeKey !== this.lastMode) { this.lastMode = modeKey; this.lapseOrigin = null; }

    if (c.timeMode === 'fixed') {
      const d = new Date(real);
      d.setHours(Math.floor(c.fixedHour), Math.round((c.fixedHour % 1) * 60), 0, 0);
      return d;
    }
    if (c.timeMode === 'lapse') {
      if (!this.lapseOrigin) this.lapseOrigin = [real, real];
      const [r0, s0] = this.lapseOrigin;
      return new Date(s0 + (real - r0) * c.timeSpeed);
    }
    return new Date(real);
  }

  /** How many scene seconds pass per real second (for smoothing). */
  get speed() {
    return this.config.timeMode === 'lapse' ? this.config.timeSpeed : 1;
  }
}
