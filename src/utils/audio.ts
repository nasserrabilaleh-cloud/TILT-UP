import { SoundPack } from '../types';

// Pure Web Audio API synthesizer with 3 distinct sound packs: Party, Arcade, Retro

let audioCtx: AudioContext | null = null;
let muted = false;
let currentPack: SoundPack = 'party';

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function isAudioMuted(): boolean {
  return muted;
}

export function setSoundPack(pack: SoundPack): void {
  currentPack = pack;
}

export function getSoundPack(): SoundPack {
  return currentPack;
}

/**
 * Call inside a user gesture (e.g. clicking "Start Round" or previewing a sound pack).
 */
export function unlockAudio(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore audio unlock errors gracefully
  }
}

/**
 * Plays a quick signature sample of the selected sound pack when switching settings.
 */
export function playPackPreview(pack: SoundPack): void {
  if (muted) return;
  unlockAudio();
  const prev = currentPack;
  currentPack = pack;
  playCorrectSound(2);
  currentPack = prev;
}

/**
 * Countdown tick for 3, 2, 1 and celebratory chime for GO!
 */
export function playCountdownTick(isGo = false): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (currentPack === 'retro') {
    if (!isGo) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
      gain.gain.setValueAtTime(0.14, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }
    // 8-bit race-start GO fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.055;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + (i === notes.length - 1 ? 0.28 : 0.08)
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
    return;
  }

  if (currentPack === 'arcade') {
    if (!isGo) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.07);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }
    const notes = [587.33, 880, 1174.66, 1760];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.035;
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, start);
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
    return;
  }

  // Party pack (default)
  if (!isGo) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
    return;
  }

  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + i * 0.045;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.22, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

/**
 * Cheerful Correct chime that pitch-shifts slightly higher on consecutive streaks (resets on Pass).
 */
export function playCorrectSound(streak = 1): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const semitoneShift = Math.min(Math.max(streak - 1, 0), 10);
  const multiplier = Math.pow(2, semitoneShift / 12);

  if (currentPack === 'retro') {
    // Classic 8-bit coin/power-up square-wave leap
    const coinNotes = [987.77, 1318.51]; // B5 -> E6
    coinNotes.forEach((baseFreq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;
      osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq * multiplier, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + (idx === 1 ? 0.28 : 0.065)
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
    return;
  }

  if (currentPack === 'arcade') {
    // Sparkling 3-note neon arcade synth arpeggio
    const arpNotes = [523.25, 659.25, 1046.5]; // C5 -> E5 -> C6
    arpNotes.forEach((baseFreq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      const freq = baseFreq * multiplier;

      osc.type = idx === 2 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.16);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(idx === 2 ? 0.24 : 0.14, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + (idx === 2 ? 0.32 : 0.12)
      );

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
    return;
  }

  // Party pack (default): warm joyful D5 -> A5 bell chime
  const baseNotes = [587.33, 880.0];
  baseNotes.forEach((baseFreq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.075;
    const freq = baseFreq * multiplier;

    osc.type = idx === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, start + 0.14);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.3, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      start + (idx === 1 ? 0.34 : 0.18)
    );

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}

/**
 * Distinct low buzz for Pass.
 */
export function playPassSound(): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (currentPack === 'retro') {
    // Crunchy 8-bit 2-step descending square boop
    const steps = [240, 150];
    steps.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.095;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
    return;
  }

  if (currentPack === 'arcade') {
    // Punchy arcade downward synth zap
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
    return;
  }

  // Party pack (default)
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(215, now);
  osc.frequency.linearRampToValueAtTime(145, now + 0.22);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(680, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

/**
 * Urgent tick for the final 5 seconds.
 */
export function playUrgentTick(secondsLeft: number): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const urgencyStep = 5 - Math.min(5, Math.max(1, secondsLeft));

  if (currentPack === 'retro') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880 + urgencyStep * 110, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
    return;
  }

  if (currentPack === 'arcade') {
    // Double high-tech blip
    [0, 0.06].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + offset;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1040 + urgencyStep * 120, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.05);
    });
    return;
  }

  // Party pack (default)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = 720 + urgencyStep * 85;
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

/**
 * Game-show / arcade / retro Time's Up finish sound.
 */
export function playTimesUpBuzzer(): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (currentPack === 'retro') {
    // Classic 8-bit 4-note descending game-over motif
    const notes = [392.0, 369.99, 349.23, 293.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.14;
      const dur = i === 3 ? 0.38 : 0.13;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);
      if (i === 3) {
        osc.frequency.linearRampToValueAtTime(freq * 0.9, start + dur);
      }
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
    return;
  }

  if (currentPack === 'arcade') {
    // Classic arcade power-down siren sweep
    [1, 1.5].forEach((mult) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420 * mult, now);
      osc.frequency.exponentialRampToValueAtTime(85 * mult, now + 0.65);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.65);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.72);
    });
    return;
  }

  // Party pack (default): detuned classic game-show buzzer
  const freqs = [148, 156, 222];
  freqs.forEach((freq) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.linearRampToValueAtTime(freq * 0.92, now + 0.65);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.setValueAtTime(0.16, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  });
}

/**
 * Subtle UI click for Tap-to-Fix on Results screen.
 */
export function playToggleClick(isNowCorrect: boolean): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type =
    currentPack === 'retro'
      ? 'square'
      : currentPack === 'arcade'
        ? 'triangle'
        : 'sine';
  osc.frequency.setValueAtTime(isNowCorrect ? 640 : 320, now);
  osc.frequency.exponentialRampToValueAtTime(
    isNowCorrect ? 880 : 240,
    now + 0.07
  );

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(
    currentPack === 'retro' ? 0.11 : 0.16,
    now + 0.008
  );
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}
