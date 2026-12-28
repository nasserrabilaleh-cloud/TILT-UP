import { ArrowLeft, Play, Smartphone } from 'lucide-react';
import { DeckDefinition, GameMode, RoundDuration, SoundPack } from '../types';
import { unlockAudio } from '../utils/audio';
import {
  enterFullscreen,
  requestMotionPermission,
  requestWakeLock,
} from '../utils/device';
import { AudioSettingsControl } from './AudioSettingsControl';

interface ReadyScreenProps {
  deck: DeckDefinition;
  roundDuration: RoundDuration;
  onChangeDuration: (duration: RoundDuration) => void;
  gameMode: GameMode;
  activeTeam: 1 | 2;
  isMuted: boolean;
  onToggleMute: () => void;
  soundPack: SoundPack;
  onChangeSoundPack: (pack: SoundPack) => void;
  onBack: () => void;
  onStartRound: () => void;
}

const DURATIONS: RoundDuration[] = [60, 90, 120];

export function ReadyScreen({
  deck,
  roundDuration,
  onChangeDuration,
  gameMode,
  activeTeam,
  isMuted,
  onToggleMute,
  soundPack,
  onChangeSoundPack,
  onBack,
  onStartRound,
}: ReadyScreenProps) {
  const handleStartClick = async () => {
    // All hardware / gesture-gated permissions MUST run inside the Start Round click handler
    unlockAudio();

    // Fire iOS DeviceOrientation permission, Fullscreen, and Wake Lock inside the user gesture
    const motionPromise = requestMotionPermission();
    const fullscreenPromise = enterFullscreen();
    const wakeLockPromise = requestWakeLock();

    await Promise.allSettled([
      motionPromise,
      fullscreenPromise,
      wakeLockPromise,
    ]);

    onStartRound();
  };

  return (
    <div
      className={`relative flex h-[100dvh] w-[100vw] flex-col justify-between overflow-hidden bg-gradient-to-br ${deck.gradient} text-white select-none touch-none safe-pad`}
    >
      {/* Subtle radial glow for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,255,255,0.22),transparent_60%)]"
      />

      {/* Top Row: Back & Mute */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-6 sm:pt-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-black/25 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm ring-1 ring-white/20 transition hover:bg-black/35 active:scale-95 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Decks
        </button>

        {gameMode === 'teams' && (
          <div className="font-display text-base font-bold tracking-wide text-white drop-shadow-xs sm:text-lg whitespace-nowrap">
            Team {activeTeam}&rsquo;s Turn
          </div>
        )}

        <AudioSettingsControl
          soundPack={soundPack}
          onChangeSoundPack={onChangeSoundPack}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          variant="translucent"
        />
      </header>

      {/* Main Center Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 text-center">
        <div
          aria-hidden="true"
          className="flex h-20 w-20 items-center justify-center rounded-3xl bg-black/20 text-5xl shadow-lg ring-1 ring-white/25 backdrop-blur-xs sm:h-24 sm:w-24 sm:text-6xl"
        >
          {deck.emoji}
        </div>

        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white drop-shadow-sm sm:text-6xl text-balance">
          {deck.title}
        </h1>

        <p className="mt-2 max-w-md text-sm font-semibold text-white/90 sm:text-base">
          {deck.subtitle}
        </p>

        {/* Round Length Selector (60s default / 90s / 120s) */}
        <div className="mt-6 flex flex-col items-center gap-2 sm:mt-7">
          <span className="text-xs font-bold tracking-wide text-white/80">
            Round Length
          </span>
          <div
            role="radiogroup"
            aria-label="Round length"
            className="inline-flex items-center gap-1.5 rounded-full bg-black/25 p-1.5 ring-1 ring-white/20 backdrop-blur-sm"
          >
            {DURATIONS.map((sec) => {
              const active = roundDuration === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeDuration(sec)}
                  className={`min-h-[44px] min-w-[74px] rounded-full px-5 py-2 font-display text-base font-bold tabular-nums transition-all whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950 shadow-md scale-[1.03]'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}
          </div>
        </div>

        {/* Big Start Round CTA */}
        <button
          type="button"
          onClick={handleStartClick}
          className="mt-7 inline-flex min-h-[64px] w-full max-w-xs items-center justify-center gap-3 rounded-3xl bg-white px-8 py-4 font-display text-2xl font-bold text-slate-950 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] sm:mt-8 sm:max-w-sm sm:text-3xl"
        >
          <Play className="h-7 w-7 fill-slate-950" />
          Start Round
        </button>
      </main>

      {/* Bottom Quick Forehead Reminder */}
      <footer className="relative z-10 flex items-center justify-center gap-2 px-4 pb-5 text-center text-xs font-semibold text-white/85 sm:text-sm">
        <Smartphone className="h-4 w-4 -rotate-90 shrink-0" />
        <span>
          Hold to forehead in landscape · Tilt down = Correct · Tilt up = Pass
        </span>
      </footer>
    </div>
  );
}
