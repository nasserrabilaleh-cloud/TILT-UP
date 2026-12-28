// Safe navigator.vibrate haptic feedback wrappers

function vibrate(pattern: number | number[]): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Gracefully ignore on unsupported devices (e.g. iOS Safari or desktop)
  }
}

/** One crisp pulse for Correct */
export function hapticCorrect(): void {
  vibrate(55);
}

/** Two short pulses for Pass */
export function hapticPass(): void {
  vibrate([40, 55, 40]);
}

/** One long pulse when Time's Up */
export function hapticTimesUp(): void {
  vibrate(420);
}

/** Light tap for UI toggle */
export function hapticTap(): void {
  vibrate(20);
}
