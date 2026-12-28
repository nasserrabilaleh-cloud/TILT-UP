import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import {
  Pause,
  Play,
  Check,
  SkipForward,
  LogOut,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { DeckDefinition, PlayedCard, RoundDuration } from '../types';
import { useTiltControls } from '../hooks/useTiltControls';
import {
  playCorrectSound,
  playCountdownTick,
  playPassSound,
  playTimesUpBuzzer,
  playUrgentTick,
} from '../utils/audio';
import {
  hapticCorrect,
  hapticPass,
  hapticTap,
  hapticTimesUp,
} from '../utils/haptics';
import {
  isViewportPortrait,
  releaseWakeLock,
  requestWakeLock,
} from '../utils/device';
import {
  buildDeckQueue,
  markCardSeen,
  resetSeenCards,
  shuffleArray,
} from '../utils/storage';
import { RotateOverlay } from './RotateOverlay';

interface ActiveRoundScreenProps {
  deck: DeckDefinition;
  duration: RoundDuration;
  onFinishRound: (cards: PlayedCard[]) => void;
  onAbortRound: () => void;
}

type FeedbackState = 'correct' | 'pass' | 'timesup' | null;

function getPromptFontSize(prompt: string): string {
  const len = prompt.length;
  const longestWord = prompt
    .split(/\s+/)
    .reduce((max, word) => Math.max(max, word.length), 0);

  if (len <= 9 && longestWord <= 9) {
    return 'text-[clamp(3.75rem,14vw,8.75rem)] leading-[1.04]';
  }
  if (len <= 16 && longestWord <= 12) {
    return 'text-[clamp(3rem,11vw,7.25rem)] leading-[1.06]';
  }
  if (len <= 26 && longestWord <= 14) {
    return 'text-[clamp(2.35rem,8.5vw,5.75rem)] leading-[1.08]';
  }
  return 'text-[clamp(1.9rem,6.8vw,4.5rem)] leading-[1.12]';
}

export function ActiveRoundScreen({
  deck,
  duration,
  onFinishRound,
  onAbortRound,
}: ActiveRoundScreenProps) {
  // Phase: 3-2-1 countdown -> playing -> finished
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'finished'>(
    'countdown'
  );
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    isViewportPortrait()
  );
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Timer in ms for smooth edge-to-edge bar animation
  const totalMs = duration * 1000;
  const [remainingMs, setRemainingMs] = useState<number>(totalMs);

  // Deck queue & played cards
  const queueRef = useRef<string[]>([]);
  const queueIndexRef = useRef<number>(0);
  const shownThisRoundRef = useRef<Set<string>>(new Set());
  const playedCardsRef = useRef<PlayedCard[]>([]);
  const streakRef = useRef<number>(0);
  const lastUrgentSecRef = useRef<number>(6);
  const roundEndedRef = useRef<boolean>(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const multiTouchGuardRef = useRef<number>(0);

  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [cardKey, setCardKey] = useState<number>(0);

  // Helper to deal the next card from the queue (reshuffling cleanly with zero repeats)
  const drawNextPrompt = useCallback((): string => {
    if (queueIndexRef.current >= queueRef.current.length) {
      resetSeenCards(deck.id);
      const freshPool = deck.prompts.filter(
        (p) => !shownThisRoundRef.current.has(p)
      );
      queueRef.current = shuffleArray(
        freshPool.length > 0 ? freshPool : deck.prompts
      );
      queueIndexRef.current = 0;
    }
    const next = queueRef.current[queueIndexRef.current] ?? 'Charades!';
    queueIndexRef.current += 1;
    shownThisRoundRef.current.add(next);
    markCardSeen(deck.id, next);
    return next;
  }, [deck.id, deck.prompts]);

  // Initialize shuffled unseen queue on mount
  useEffect(() => {
    const initialQueue = buildDeckQueue(deck.id, deck.prompts);
    queueRef.current =
      initialQueue.length > 0 ? initialQueue : shuffleArray(deck.prompts);
    queueIndexRef.current = 0;

    // Re-acquire Wake Lock if tab visibility returns during round
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !roundEndedRef.current) {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      releaseWakeLock();
    };
  }, [deck.id, deck.prompts]);

  // Watch portrait vs landscape orientation
  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(isViewportPortrait());
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  // Core card answer handler (Correct or Pass)
  const handleCardDecision = useCallback(
    (decision: 'correct' | 'pass') => {
      if (
        phase !== 'playing' ||
        isPaused ||
        isPortrait ||
        feedback !== null ||
        roundEndedRef.current
      ) {
        return;
      }

      const cardId = `${Date.now()}-${playedCardsRef.current.length}`;
      playedCardsRef.current.push({
        id: cardId,
        prompt: currentPrompt,
        outcome: decision,
      });

      if (decision === 'correct') {
        streakRef.current += 1;
        setCorrectCount((c) => c + 1);
        playCorrectSound(streakRef.current);
        hapticCorrect();
      } else {
        streakRef.current = 0;
        playPassSound();
        hapticPass();
      }

      setFeedback(decision);

      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }

      feedbackTimerRef.current = window.setTimeout(() => {
        if (roundEndedRef.current) return;
        const nextPrompt = drawNextPrompt();
        setCurrentPrompt(nextPrompt);
        setCardKey((k) => k + 1);
        setFeedback(null);
      }, 620);
    },
    [phase, isPaused, isPortrait, feedback, currentPrompt, drawNextPrompt]
  );

  // Tilt Controls Hook (enabled strictly when playing, unpaused, landscape, and not flashing)
  const { calibrate } = useTiltControls({
    enabled:
      phase === 'playing' && !isPaused && !isPortrait && feedback === null,
    onCorrect: () => handleCardDecision('correct'),
    onPass: () => handleCardDecision('pass'),
  });

  // 3-2-1 Countdown Effect (pauses if phone is held in portrait!)
  useEffect(() => {
    if (phase !== 'countdown' || isPortrait) return;

    playCountdownTick(false);

    const timerId = window.setTimeout(() => {
      if (countdownNum > 1) {
        setCountdownNum((n) => n - 1);
      } else {
        // Countdown complete! Calibrate current orientation and start playing
        calibrate();
        playCountdownTick(true);
        const firstPrompt = drawNextPrompt();
        setCurrentPrompt(firstPrompt);
        setCardKey(1);
        setPhase('playing');
      }
    }, 950);

    return () => window.clearTimeout(timerId);
  }, [phase, countdownNum, isPortrait, calibrate, drawNextPrompt]);

  // End-of-round trigger
  const completeRound = useCallback(
    (includeTimeoutCard: boolean) => {
      if (roundEndedRef.current) return;
      roundEndedRef.current = true;

      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }

      if (includeTimeoutCard && currentPrompt && feedback === null) {
        playedCardsRef.current.push({
          id: `timeout-${Date.now()}`,
          prompt: currentPrompt,
          outcome: 'timeout',
        });
      }

      playTimesUpBuzzer();
      hapticTimesUp();
      setFeedback('timesup');
      setPhase('finished');
      releaseWakeLock();

      window.setTimeout(() => {
        onFinishRound([...playedCardsRef.current]);
      }, 900);
    },
    [currentPrompt, feedback, onFinishRound]
  );

  // Smooth high-precision timer loop during active play
  useEffect(() => {
    if (phase !== 'playing' || isPaused || isPortrait) return;

    let lastTimestamp = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = now - lastTimestamp;
      lastTimestamp = now;

      setRemainingMs((prev) => {
        const next = Math.max(0, prev - dt);
        const secCeil = Math.ceil(next / 1000);

        // Urgent ticks for final 5 seconds (5, 4, 3, 2, 1)
        if (secCeil >= 1 && secCeil <= 5 && secCeil < lastUrgentSecRef.current) {
          lastUrgentSecRef.current = secCeil;
          playUrgentTick(secCeil);
        }

        if (next <= 0) {
          return 0;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isPaused, isPortrait]);

  // Trigger Time's Up once remainingMs hits 0
  useEffect(() => {
    if (phase === 'playing' && remainingMs <= 0 && !roundEndedRef.current) {
      completeRound(true);
    }
  }, [phase, remainingMs, completeRound]);

  // Keyboard fallback controls (Left = Pass, Right = Correct, Space/Escape = Pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' || isPortrait) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleCardDecision('correct');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleCardDecision('pass');
      } else if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isPortrait, handleCardDecision]);

  // Two-finger tap anywhere on screen toggles pause
  const handleScreenTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (phase !== 'playing' || isPortrait) return;
    if (e.touches.length >= 2) {
      e.preventDefault();
      multiTouchGuardRef.current = performance.now();
      hapticTap();
      setIsPaused((prev) => !prev);
    }
  };

  const handleTapZone = (decision: 'correct' | 'pass') => {
    // Prevent accidental single-tap right after a two-finger pause gesture
    if (performance.now() - multiTouchGuardRef.current < 450) return;
    handleCardDecision(decision);
  };

  const handleEndEarly = () => {
    if (roundEndedRef.current) return;
    roundEndedRef.current = true;
    releaseWakeLock();
    onFinishRound([...playedCardsRef.current]);
  };

  const handleAbort = () => {
    roundEndedRef.current = true;
    releaseWakeLock();
    onAbortRound();
  };

  // Visual calculations for progress bar & timer
  const secondsDisplay = Math.ceil(remainingMs / 1000);
  const progressRatio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const isFinalTen = phase === 'playing' && remainingMs <= 10000 && remainingMs > 0;
  const isAmberZone =
    phase === 'playing' && remainingMs > 10000 && progressRatio <= 0.5;

  const barColorClass = isFinalTen
    ? 'bg-red-500 shadow-[0_0_28px_rgba(239,68,68,1)] animate-pulse'
    : isAmberZone
      ? 'bg-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
      : 'bg-emerald-400 shadow-[0_0_22px_rgba(74,222,128,0.85)]';

  // Full-screen background class switches vividly on feedback flash
  const stageBgClass =
    feedback === 'correct'
      ? 'bg-emerald-500'
      : feedback === 'pass'
        ? 'bg-orange-600'
        : feedback === 'timesup'
          ? 'bg-rose-700'
          : `bg-gradient-to-br ${deck.gradient}`;

  return (
    <div
      onTouchStart={handleScreenTouchStart}
      className={`relative flex h-[100dvh] w-[100vw] flex-col overflow-hidden ${stageBgClass} text-white select-none touch-none transition-colors duration-150`}
    >
      {/* Portrait Guard Overlay */}
      {isPortrait && phase !== 'finished' && (
        <RotateOverlay onExit={handleAbort} />
      )}

      {/* Subtle Red Edge Glow in Final 10 Seconds */}
      {isFinalTen && !isPaused && feedback === null && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 shadow-[inset_0_0_80px_rgba(239,68,68,0.92)] animate-red-edge-pulse"
        />
      )}

      {/* Edge-to-Edge Thick Glowing Countdown Bar (Top Edge) */}
      <div
        aria-hidden="true"
        className="relative z-30 h-3.5 w-full bg-black/30 sm:h-4"
      >
        <div
          className={`h-full w-full origin-left transition-colors duration-300 ${barColorClass}`}
          style={{
            transform: `scaleX(${phase === 'countdown' ? 1 : progressRatio})`,
          }}
        />
      </div>

      {/* HUD Row: Live Score | Numeric Timer | Subtle Corner Pause */}
      <div className="relative z-30 flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4">
        {/* Left: Current Deck & Live Correct Tally */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-2xl bg-black/25 px-3.5 py-1.5 font-display text-lg font-bold tabular-nums text-white backdrop-blur-xs ring-1 ring-white/15">
            <Check className="h-4 w-4 text-emerald-300 stroke-[3]" />
            {correctCount}
          </span>
          <span className="hidden text-sm font-bold text-white/80 sm:inline">
            {deck.title}
          </span>
        </div>

        {/* Center: Big Crisp Numeric Timer */}
        {phase !== 'countdown' && (
          <div
            aria-live="off"
            className={`font-display text-3xl font-bold tabular-nums tracking-tight drop-shadow-sm sm:text-5xl ${
              isFinalTen ? 'text-red-100 scale-110 transition-transform' : 'text-white'
            }`}
          >
            {secondsDisplay}
          </div>
        )}

        {/* Right: Subtle Corner Pause Button */}
        <div className="flex items-center justify-end">
          {phase === 'playing' ? (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setIsPaused(true);
              }}
              aria-label="Pause round"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-black/25 text-white/90 backdrop-blur-xs ring-1 ring-white/15 transition hover:bg-black/40 active:scale-95"
            >
              <Pause className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAbort}
              aria-label="Cancel round"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-black/25 text-white/90 backdrop-blur-xs ring-1 ring-white/15 transition hover:bg-black/40 active:scale-95"
            >
              <LogOut className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Play Stage */}
      <div className="relative flex flex-1 items-center justify-center px-8 pb-6 sm:px-16">
        {/* 3-2-1 Countdown View */}
        {phase === 'countdown' && (
          <div className="flex flex-col items-center text-center">
            <p className="font-display text-xl font-semibold text-white/90 sm:text-2xl">
              Hold phone to your forehead!
            </p>
            <div
              key={countdownNum}
              className="mt-2 font-display text-[clamp(7rem,26vw,13rem)] font-bold leading-none tabular-nums text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.3)] animate-countdown-pop"
            >
              {countdownNum}
            </div>
            <p className="mt-2 text-sm font-semibold text-white/80">
              Calibrating tilt angle…
            </p>
          </div>
        )}

        {/* Feedback Flash Overlays (CORRECT! / PASS! / TIME'S UP!) */}
        {phase !== 'countdown' && feedback === 'correct' && (
          <div className="flex flex-col items-center text-center animate-flash-pop">
            <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-white/25 ring-4 ring-white/40 sm:h-24 sm:w-24">
              <Check className="h-12 w-12 text-white stroke-[3.5] sm:h-14 sm:w-14" />
            </div>
            <div className="font-display text-[clamp(3.75rem,14vw,8rem)] font-bold leading-none tracking-tight text-white drop-shadow-md">
              CORRECT!
            </div>
          </div>
        )}

        {phase !== 'countdown' && feedback === 'pass' && (
          <div className="flex flex-col items-center text-center animate-flash-pop">
            <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/35 sm:h-24 sm:w-24">
              <SkipForward className="h-12 w-12 text-white stroke-[2.5] sm:h-14 sm:w-14" />
            </div>
            <div className="font-display text-[clamp(3.75rem,14vw,8rem)] font-bold leading-none tracking-tight text-white drop-shadow-md">
              PASS!
            </div>
          </div>
        )}

        {feedback === 'timesup' && (
          <div className="flex flex-col items-center text-center animate-flash-pop">
            <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/35 sm:h-24 sm:w-24">
              <Clock className="h-12 w-12 text-white stroke-[2.5] sm:h-14 sm:w-14" />
            </div>
            <div className="font-display text-[clamp(3.5rem,13vw,7.5rem)] font-bold leading-none tracking-tight text-white drop-shadow-md">
              TIME&rsquo;S UP!
            </div>
          </div>
        )}

        {/* Active Prompt Display */}
        {phase === 'playing' && feedback === null && !isPaused && (
          <>
            {/* Invisible Fallback Tap Zones (Left = Pass, Right = Correct) */}
            <button
              type="button"
              aria-label="Pass card"
              onClick={() => handleTapZone('pass')}
              className="group absolute inset-y-0 left-0 z-10 flex w-1/2 items-center justify-start pl-3 sm:pl-6 focus:outline-none"
            >
              <span className="inline-flex items-center gap-1 rounded-2xl bg-black/15 px-2.5 py-1.5 text-xs font-bold tracking-wide text-white/45 transition group-hover:bg-black/25 group-hover:text-white/80">
                <ChevronLeft className="h-4 w-4" />
                PASS
              </span>
            </button>

            <button
              type="button"
              aria-label="Mark correct"
              onClick={() => handleTapZone('correct')}
              className="group absolute inset-y-0 right-0 z-10 flex w-1/2 items-center justify-end pr-3 sm:pr-6 focus:outline-none"
            >
              <span className="inline-flex items-center gap-1 rounded-2xl bg-black/15 px-2.5 py-1.5 text-xs font-bold tracking-wide text-white/45 transition group-hover:bg-black/25 group-hover:text-white/80">
                CORRECT
                <ChevronRight className="h-4 w-4" />
              </span>
            </button>

            {/* Massive Auto-Scaling Prompt */}
            <div
              key={cardKey}
              className="pointer-events-none relative z-20 max-w-[82vw] text-center animate-pop-in"
            >
              <h2
                className={`font-display font-bold tracking-tight text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.34)] text-balance ${getPromptFontSize(
                  currentPrompt
                )}`}
              >
                {currentPrompt}
              </h2>
            </div>
          </>
        )}
      </div>

      {/* Paused Overlay (hides current word completely until resumed) */}
      {isPaused && phase === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Round paused"
          className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/92 px-6 text-center backdrop-blur-md"
        >
          <p className="text-sm font-bold tracking-wide text-slate-400">
            Timer Frozen · Prompt Hidden
          </p>
          <h2 className="mt-2 font-display text-5xl font-bold text-white sm:text-6xl">
            Paused
          </h2>
          <p className="mt-2 text-base font-semibold tabular-nums text-slate-300">
            {secondsDisplay}s remaining · {correctCount} correct
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setIsPaused(false);
              }}
              className="inline-flex min-h-[54px] items-center gap-2 rounded-2xl bg-white px-7 py-3 font-display text-xl font-bold text-slate-950 shadow-lg transition hover:scale-[1.03] active:scale-95 whitespace-nowrap"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              Resume
            </button>

            <button
              type="button"
              onClick={handleEndEarly}
              className="inline-flex min-h-[54px] items-center gap-2 rounded-2xl bg-white/10 px-6 py-3 font-display text-lg font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 active:scale-95 whitespace-nowrap"
            >
              End Round
            </button>
          </div>

          <p className="mt-6 text-xs font-medium text-slate-400">
            Tip: Tap with two fingers anytime to pause or resume
          </p>
        </div>
      )}
    </div>
  );
}
