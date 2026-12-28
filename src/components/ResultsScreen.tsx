import { useEffect, useRef } from 'react';
import {
  Check,
  SkipForward,
  Clock,
  RotateCw,
  LayoutGrid,
  Trophy,
  Flame,
  Star,
} from 'lucide-react';
import {
  DeckDefinition,
  GameMode,
  PlayedCard,
  TeamScoreState,
} from '../types';
import { ConfettiCanvas } from './ConfettiCanvas';
import { playToggleClick } from '../utils/audio';
import { hapticTap } from '../utils/haptics';

interface ResultsScreenProps {
  deck: DeckDefinition;
  cards: PlayedCard[];
  gameMode: GameMode;
  roundTeam: 1 | 2;
  teamState: TeamScoreState;
  onToggleCardOutcome: (cardId: string) => void;
  onPlayAgain: () => void;
  onChangeCategory: () => void;
}

function getRankInfo(score: number): {
  label: string;
  Icon: typeof Trophy;
  colorClass: string;
} {
  if (score >= 10) {
    return {
      label: 'Absolute Legend',
      Icon: Trophy,
      colorClass: 'text-amber-300',
    };
  }
  if (score >= 5) {
    return {
      label: 'Crowd Pleaser',
      Icon: Star,
      colorClass: 'text-sky-300',
    };
  }
  return {
    label: 'Warming Up',
    Icon: Flame,
    colorClass: 'text-orange-300',
  };
}

export function ResultsScreen({
  deck,
  cards,
  gameMode,
  roundTeam,
  teamState,
  onToggleCardOutcome,
  onPlayAgain,
  onChangeCategory,
}: ResultsScreenProps) {
  const correctCount = cards.filter((c) => c.outcome === 'correct').length;
  const passedCount = cards.filter((c) => c.outcome === 'pass').length;
  const { label: rankLabel, Icon: RankIcon, colorClass } =
    getRankInfo(correctCount);

  // Trigger confetti burst when score is 10+ (or if Tap-to-Fix bumps it to 10+)
  const celebratedRef = useRef<boolean>(false);
  const showConfetti = correctCount >= 10;

  useEffect(() => {
    if (correctCount >= 10) {
      celebratedRef.current = true;
    }
  }, [correctCount]);

  const handleCardTap = (card: PlayedCard) => {
    const nextIsCorrect = card.outcome !== 'correct';
    playToggleClick(nextIsCorrect);
    hapticTap();
    onToggleCardOutcome(card.id);
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-[#0b1120] text-white safe-pad">
      <ConfettiCanvas active={showConfetti} />

      {/* Top Celebratory Hero Banner tinted by the played deck */}
      <header
        className={`relative overflow-hidden bg-gradient-to-br ${deck.gradient} px-4 pb-6 pt-6 shadow-xl sm:px-6 sm:pb-8 sm:pt-8`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.22),transparent_65%)]"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="flex items-center gap-2 text-sm font-bold text-white/90">
            <span>{deck.emoji}</span>
            <span>{deck.title}</span>
            {gameMode === 'teams' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Team {roundTeam} Round</span>
              </>
            )}
          </div>

          <div className="mt-2 font-display text-7xl font-bold leading-none tabular-nums text-white drop-shadow-md sm:text-8xl">
            {correctCount}
          </div>

          <div className="mt-2 flex items-center gap-2">
            <RankIcon className={`h-5 w-5 ${colorClass}`} />
            <span className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {rankLabel}
            </span>
          </div>

          <p className="mt-1.5 text-sm font-semibold text-white/85 tabular-nums">
            {correctCount} Correct{' '}
            <span aria-hidden="true">·</span> {passedCount} Passed{' '}
            <span aria-hidden="true">·</span> {cards.length} Total Seen
          </p>

          {/* 2 Teams Scoreboard Summary */}
          {gameMode === 'teams' && (
            <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-3 rounded-2xl bg-black/25 p-3 backdrop-blur-sm ring-1 ring-white/20">
              <div
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 ${
                  teamState.activeTeam === 1 ? 'bg-white/15 ring-1 ring-white/40' : ''
                }`}
              >
                <div className="text-left">
                  <div className="font-display text-base font-bold text-white">
                    Team 1
                  </div>
                  <div className="text-[11px] font-semibold text-white/75">
                    {teamState.activeTeam === 1 ? 'Up Next' : 'Played'}
                  </div>
                </div>
                <span className="font-display text-2xl font-bold tabular-nums text-white">
                  {teamState.team1}
                </span>
              </div>

              <div
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 ${
                  teamState.activeTeam === 2 ? 'bg-white/15 ring-1 ring-white/40' : ''
                }`}
              >
                <div className="text-left">
                  <div className="font-display text-base font-bold text-white">
                    Team 2
                  </div>
                  <div className="text-[11px] font-semibold text-white/75">
                    {teamState.activeTeam === 2 ? 'Up Next' : 'Played'}
                  </div>
                </div>
                <span className="font-display text-2xl font-bold tabular-nums text-white">
                  {teamState.team2}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Scrollable Tap-to-Fix Card List */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-28 pt-5 sm:px-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-white">
            Round Breakdown
          </h2>
          <p className="text-xs font-semibold text-slate-400">
            Tap any card to toggle Correct / Passed
          </p>
        </div>

        {cards.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-slate-900/80 py-12 text-center ring-1 ring-white/10">
            <p className="font-display text-xl font-bold text-slate-300">
              No cards played this round
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Hit Play Again to jump straight back in!
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {cards.map((card) => {
              const isCorrect = card.outcome === 'correct';
              const isPass = card.outcome === 'pass';

              const rowStyle = isCorrect
                ? 'bg-emerald-500/15 ring-emerald-400/40 hover:bg-emerald-500/20'
                : isPass
                  ? 'bg-orange-500/15 ring-orange-400/40 hover:bg-orange-500/20'
                  : 'bg-slate-800/80 ring-white/15 hover:bg-slate-800';

              const iconBoxStyle = isCorrect
                ? 'bg-emerald-500 text-slate-950'
                : isPass
                  ? 'bg-orange-500 text-slate-950'
                  : 'bg-slate-600 text-white';

              const statusText = isCorrect
                ? 'Correct'
                : isPass
                  ? 'Passed'
                  : "Time's Up";

              const statusColor = isCorrect
                ? 'text-emerald-300'
                : isPass
                  ? 'text-orange-300'
                  : 'text-slate-400';

              return (
                <li key={card.id}>
                  <button
                    type="button"
                    onClick={() => handleCardTap(card)}
                    className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition active:scale-[0.99] ${rowStyle}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBoxStyle}`}
                      >
                        {isCorrect ? (
                          <Check className="h-5 w-5 stroke-[3]" />
                        ) : isPass ? (
                          <SkipForward className="h-5 w-5 stroke-[2.5]" />
                        ) : (
                          <Clock className="h-5 w-5" />
                        )}
                      </span>
                      <span className="font-display text-lg font-bold text-white truncate sm:text-xl">
                        {card.prompt}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 text-xs font-bold tracking-wide whitespace-nowrap sm:text-sm ${statusColor}`}
                    >
                      {statusText}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* Fixed Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#0b1120]/92 px-4 py-3.5 backdrop-blur-md safe-pad">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button
            type="button"
            onClick={onChangeCategory}
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-800 px-4 py-3 font-display text-base font-bold text-white ring-1 ring-white/15 transition hover:bg-slate-700 active:scale-[0.98] whitespace-nowrap sm:text-lg"
          >
            <LayoutGrid className="h-5 w-5" />
            Change Category
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className={`inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r ${deck.gradient} px-5 py-3 font-display text-base font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap sm:text-lg`}
          >
            <RotateCw className="h-5 w-5" />
            {gameMode === 'teams'
              ? `Team ${teamState.activeTeam}: Play Again`
              : 'Play Again'}
          </button>
        </div>
      </footer>
    </div>
  );
}
