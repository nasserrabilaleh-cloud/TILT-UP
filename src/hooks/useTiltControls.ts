import { useEffect, useRef, useCallback } from 'react';
import { getScreenOrientationAngle } from '../utils/device';

interface UseTiltControlsOptions {
  enabled: boolean;
  onCorrect: () => void;
  onPass: () => void;
}

const DEG_TO_RAD = Math.PI / 180;
const TILT_TRIGGER_DEG = 38; // ~35–45° from calibrated neutral
const NEUTRAL_RESET_DEG = 15; // Must return within ~15° of upright before next trigger

/**
 * Computes the screen's world-vertical elevation angle in degrees:
 *   0°  = screen held vertically upright (perpendicular to floor)
 *  -90° = screen facing straight down toward the floor (tilted forward -> CORRECT)
 *  +90° = screen facing straight up toward the ceiling (tilted backward -> PASS)
 *
 * Using the screen-normal Z component: nz = cos(beta) * cos(gamma)
 * This is completely continuous and gimbal-lock free across both
 * landscape-left (angle 90) and landscape-right (angle 270 / -90) orientations!
 */
export function computeScreenPitchDegrees(
  beta: number,
  gamma: number
): number {
  const nz = Math.cos(beta * DEG_TO_RAD) * Math.cos(gamma * DEG_TO_RAD);
  const clamped = Math.max(-1, Math.min(1, nz));
  return Math.asin(clamped) * (180 / Math.PI);
}

export function useTiltControls({
  enabled,
  onCorrect,
  onPass,
}: UseTiltControlsOptions) {
  const latestPitchRef = useRef<number | null>(null);
  const calibratedPitchRef = useRef<number>(0);
  const calibratedAngleRef = useRef<number>(getScreenOrientationAngle());
  const armedRef = useRef<boolean>(true);
  const lastTriggerTimeRef = useRef<number>(0);

  const onCorrectRef = useRef(onCorrect);
  const onPassRef = useRef(onPass);
  onCorrectRef.current = onCorrect;
  onPassRef.current = onPass;

  /**
   * Captures the phone's current resting forehead pitch and screen.orientation.angle
   * right as the 3-2-1 countdown finishes.
   */
  const calibrate = useCallback(() => {
    calibratedAngleRef.current = getScreenOrientationAngle();
    if (latestPitchRef.current !== null) {
      // Clamp resting calibration to a sensible forehead range (-22° to +22°)
      calibratedPitchRef.current = Math.max(
        -22,
        Math.min(22, latestPitchRef.current)
      );
    } else {
      calibratedPitchRef.current = 0;
    }
    armedRef.current = true;
  }, []);

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;

      const currentAngle = getScreenOrientationAngle();
      // If user flipped landscape side mid-round, re-anchor angle reference smoothly
      if (currentAngle !== calibratedAngleRef.current) {
        calibratedAngleRef.current = currentAngle;
      }

      const pitch = computeScreenPitchDegrees(event.beta, event.gamma);
      latestPitchRef.current = pitch;

      if (!enabled) return;

      const delta = pitch - calibratedPitchRef.current;

      // Require returning into the neutral zone (~15° of calibrated upright) before firing again
      if (!armedRef.current) {
        if (Math.abs(delta) <= NEUTRAL_RESET_DEG) {
          armedRef.current = true;
        }
        return;
      }

      // Guard against tiny jitter bursts right after a card change
      const now = performance.now();
      if (now - lastTriggerTimeRef.current < 450) return;

      if (delta <= -TILT_TRIGGER_DEG) {
        // Tilted forward (screen facing down toward floor) -> CORRECT
        armedRef.current = false;
        lastTriggerTimeRef.current = now;
        onCorrectRef.current();
      } else if (delta >= TILT_TRIGGER_DEG) {
        // Tilted backward (screen facing up toward ceiling) -> PASS
        armedRef.current = false;
        lastTriggerTimeRef.current = now;
        onPassRef.current();
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [enabled]);

  return { calibrate };
}
