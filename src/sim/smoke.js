// Chimney smoke rule (D14): only when it is cold outside, smoothly faded.

export const SMOKE_MAX_C = 15;

/** Target emission rate (puffs/s) for temperature and the setting ('auto' | 'on' | 'off'). */
export function smokeTarget(tempC, mode = 'auto') {
  if (mode === 'off') return 0;
  if (mode === 'on') return 3;
  if (tempC >= SMOKE_MAX_C) return 0;
  // colder = a little more smoke: 2 puffs/s just below 15 C, 3.5 at 0 C and below
  return 2 + 1.5 * Math.min(1, (SMOKE_MAX_C - tempC) / SMOKE_MAX_C);
}
