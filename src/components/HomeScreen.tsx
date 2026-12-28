import {
  Maximize2,
  Minimize2,
  Users,
  Sparkles,
  RotateCcw,
  ArrowLeftRight,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CustomDeckData,
  DeckDefinition,
  DeckId,
  GameMode,
  SoundPack,
  TeamScoreState,
} from '../types';
import { ALL_DECK_LIST } from '../data/decks';
import { getSeenCount } from '../utils/storage';
import { AudioSettingsControl } from './AudioSettingsControl';

interface HomeScreenProps {
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  teamState: TeamScoreState;
  onResetTeams: () => void;
  onSwapActiveTeam: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  soundPack: SoundPack;
  onChangeSoundPack: (pack: SoundPack) => void;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  customDeck: CustomDeckData;
  sharedNotice: string | null;
  onDismissSharedNotice: () => void;
  onSelectDeck: (deck: DeckDefinition) => void;
  onOpenCustomModal: () => void;
}

export function HomeScreen({
  gameMode,
  onChangeGameMode,
  teamState,
  onResetTeams,
  onSwapActiveTeam,
  isMuted,
  onToggleMute,
  soundPack,
  onChangeSoundPack,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  customDeck,
  sharedNotice,
  onDismissSharedNotice,
  onSelectDeck,
  onOpenCustomModal,
}: HomeScreenProps) {
  return (
    <div className="min-h-[100dvh] w-full bg-[#0b1120] text-white safe-pad">
      {/* Subtle radial stage lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-violet-600/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-96 rounded-full bg-amber-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col px-4 pb-10 pt-4 sm:px-6 sm:pt-6">
        {/* Top Bar: Brand + Mode Toggle + Audio/Fullscreen Controls */}
        <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-pink-500 to-amber-400 text-xl shadow-md shadow-pink-500/20"
            >
              🎉
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl whitespace-nowrap">
              Tilt Up!
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Free Play / 2 Teams Segmented Toggle */}
            <div
              role="group"
              aria-label="Game mode"
              className="flex items-center rounded-2xl bg-slate-800/90 p-1 ring-1 ring-white/10"
            >
              <button
                type="button"
                onClick={() => onChangeGameMode('free')}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                  gameMode === 'free'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Free Play
              </button>
              <button
                type="button"
                onClick={() => onChangeGameMode('teams')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                  gameMode === 'teams'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4" />
                2 Teams
              </button>
            </div>

            {/* Audio Settings (Sound Pack + Mute Toggle) */}
            <AudioSettingsControl
              soundPack={soundPack}
              onChangeSoundPack={onChangeSoundPack}
              isMuted={isMuted}
              onToggleMute={onToggleMute}
              variant="dark"
            />

            {/* Fullscreen Toggle */}
            {canFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={
                  isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                }
                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-800/90 text-slate-200 ring-1 ring-white/10 transition hover:bg-slate-700 hover:text-white active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-5 w-5 text-sky-400" />
                ) : (
                  <Maximize2 className="h-5 w-5" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* 1-Line How to Play Banner */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/90 px-4 py-3 ring-1 ring-white/10">
          <p className="text-sm font-medium text-slate-200 sm:text-base">
            <span className="font-bold text-amber-400">How to Play:</span> Hold
            phone to forehead in landscape{' '}
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>{' '}
            <span className="font-semibold text-emerald-400">Tilt Down</span>{' '}
            for Correct{' '}
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>{' '}
            <span className="font-semibold text-orange-400">Tilt Up</span> to
            Pass
          </p>
        </div>

        {/* Shared Deck Loaded Banner */}
        {sharedNotice && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-pink-600/30 to-violet-600/30 px-4 py-3 ring-1 ring-pink-400/40 animate-pop-in">
            <div className="flex items-center gap-2 text-sm font-semibold text-pink-100">
              <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
              <span>{sharedNotice}</span>
            </div>
            <button
              type="button"
              onClick={onDismissSharedNotice}
              className="text-xs font-bold text-pink-200 underline-offset-4 hover:underline whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 2 Teams Running Scoreboard */}
        {gameMode === 'teams' && (
          <section
            aria-label="2 Teams Scoreboard"
            className="mt-4 rounded-3xl bg-slate-900/95 p-4 ring-1 ring-white/10 animate-pop-in"
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {/* Team 1 */}
              <div
                className={`flex items-center justify-between rounded-2xl px-4 py-3 transition ${
                  teamState.activeTeam === 1
                    ? 'bg-sky-500/20 ring-2 ring-sky-400'
                    : 'bg-slate-800/70 ring-1 ring-white/5'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold text-white sm:text-xl">
                      Team 1
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-sky-300">
                    {teamState.activeTeam === 1 ? 'Up Next' : 'Waiting'}
                  </p>
                </div>
                <span className="font-display text-3xl font-bold tabular-nums text-white sm:text-4xl">
                  {teamState.team1}
                </span>
              </div>

              {/* Team 2 */}
              <div
                className={`flex items-center justify-between rounded-2xl px-4 py-3 transition ${
                  teamState.activeTeam === 2
                    ? 'bg-amber-500/20 ring-2 ring-amber-400'
                    : 'bg-slate-800/70 ring-1 ring-white/5'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold text-white sm:text-xl">
                      Team 2
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-amber-300">
                    {teamState.activeTeam === 2 ? 'Up Next' : 'Waiting'}
                  </p>
                </div>
                <span className="font-display text-3xl font-bold tabular-nums text-white sm:text-4xl">
                  {teamState.team2}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onSwapActiveTeam}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white whitespace-nowrap"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Switch Turn
              </button>
              <button
                type="button"
                onClick={onResetTeams}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-rose-300 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Scores
              </button>
            </div>
          </section>
        )}

        {/* Section Heading */}
        <div className="mt-6 mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Pick a Deck
          </h2>
          <span className="text-xs font-medium text-slate-400 sm:text-sm">
            {ALL_DECK_LIST.length} party categories · No repeats per session
          </span>
        </div>

        {/* 7 Deck Cards Grid */}
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ALL_DECK_LIST.map((deck) => {
            const isCustom = deck.id === 'custom';
            const effectivePrompts = isCustom
              ? customDeck.prompts
              : deck.prompts;
            const totalCount = effectivePrompts.length;
            const seenCount = Math.min(
              getSeenCount(deck.id as DeckId),
              totalCount
            );
            const remainingCount =
              totalCount > 0 ? totalCount - seenCount : 0;

            const displayTitle =
              isCustom && customDeck.prompts.length > 0
                ? customDeck.title
                : deck.title;

            const handleCardClick = () => {
              if (isCustom) {
                onOpenCustomModal();
              } else {
                onSelectDeck(deck);
              }
            };

            return (
              <div
                key={deck.id}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br ${deck.gradient} p-5 shadow-xl ${deck.borderGlow} transition-transform duration-150 hover:-translate-y-1 active:scale-[0.98]`}
              >
                {/* Decorative glossy radial sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-xl transition-transform duration-300 group-hover:scale-125"
                />

                <button
                  type="button"
                  onClick={handleCardClick}
                  className="flex h-full w-full flex-col justify-between text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80 rounded-2xl"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/20 text-3xl backdrop-blur-xs ring-1 ring-white/20"
                      >
                        {deck.emoji}
                      </span>
                      {isCustom && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-white/90">
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Edit &amp; Share
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 font-display text-2xl font-bold leading-tight text-white drop-shadow-xs">
                      {displayTitle}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-white/90">
                      {deck.subtitle}
                    </p>
                  </div>

                  {/* Clean unboxed card count metadata */}
                  <div className="mt-5 flex items-center justify-between border-t border-white/20 pt-3 text-xs font-bold text-white/90 tabular-nums">
                    {isCustom && totalCount === 0 ? (
                      <span>Tap to create or paste prompts</span>
                    ) : (
                      <>
                        <span>{totalCount} prompts</span>
                        <span>
                          {remainingCount === 0
                            ? 'Fresh reshuffle ready'
                            : `${remainingCount} fresh`}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
}
