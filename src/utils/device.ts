// Fullscreen, Wake Lock, iOS DeviceOrientation Permission, and Orientation Helpers

let wakeLockSentinel: WakeLockSentinel | null = null;

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(
    document.fullscreenEnabled ||
      (document as Document & { webkitFullscreenEnabled?: boolean })
        .webkitFullscreenEnabled ||
      docEl.requestFullscreen ||
      docEl.webkitRequestFullscreen
  );
}

export function isDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (isDocumentFullscreen()) return;
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (docEl.requestFullscreen) {
      await docEl.requestFullscreen();
    } else if (docEl.webkitRequestFullscreen) {
      await docEl.webkitRequestFullscreen();
    }
  } catch {
    // Gracefully ignore on iOS Safari or blocked iframe contexts
  }
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (!isDocumentFullscreen()) return;
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Gracefully ignore
  }
}

export async function toggleFullscreen(): Promise<boolean> {
  if (isDocumentFullscreen()) {
    await exitFullscreen();
    return false;
  } else {
    await enterFullscreen();
    return isDocumentFullscreen();
  }
}

export async function requestWakeLock(): Promise<void> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      'wakeLock' in navigator &&
      navigator.wakeLock &&
      typeof navigator.wakeLock.request === 'function'
    ) {
      if (wakeLockSentinel && !wakeLockSentinel.released) return;
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
    }
  } catch {
    // Ignore Wake Lock rejections gracefully
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    if (wakeLockSentinel && !wakeLockSentinel.released) {
      await wakeLockSentinel.release();
    }
  } catch {
    // Ignore release errors
  } finally {
    wakeLockSentinel = null;
  }
}

/**
 * Must be invoked directly inside a user click gesture (e.g. Start Round button).
 */
export async function requestMotionPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return 'unsupported';
  }
  const DOE = DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof DOE.requestPermission === 'function') {
    try {
      const result = await DOE.requestPermission();
      return result === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}

export function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  const legacyOrientation = (window as unknown as { orientation?: number }).orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

export function isViewportPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}
