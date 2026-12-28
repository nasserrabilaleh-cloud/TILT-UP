import { useState, useEffect, useCallback } from 'react';
import {
  CustomDeckData,
  DeckDefinition,
  GameMode,
  GameScreen,
  PlayedCard,
  RoundDuration,
  SoundPack,
  TeamScoreState,
} from './types';
import { ALL_DECK_LIST } from './data/decks';
import {
  loadCustomDeck,
  loadMutedPref,
  loadSoundPackPref,
  loadTeamState,
  parseSharedDeckFromUrl,
  resetSeenCards,
  saveCustomDeck,
  saveMutedPref,
  saveSoundPackPref,
  saveTeamState,
} from './utils/storage';
import { setAudioMuted, setSoundPack as setAudioSoundPack } from './utils/audio';
import {
  isDocumentFullscreen,
  isFullscreenSupported,
  releaseWakeLock,
  toggleFullscreen,
} from './utils/device';
import { HomeScreen } from './components/HomeScreen';
import { ReadyScreen } from './components/ReadyScreen';
import { ActiveRoundScreen } from './components/ActiveRoundScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { CustomDeckModal } from './components/CustomDeckModal';

function makeCustomDeckDefinition(custom: CustomDeckData): DeckDefinition {
  const baseCustom = ALL_DECK_LIST.find((d) => d.id === 'custom')!;
  return {
    ...baseCustom,
    title: custom.title.trim() || 'Custom Deck',
    prompts: custom.prompts,
  };
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('home');
  const [gameMode, setGameMode] = useState<GameMode>('free');
  const [roundDuration, setRoundDuration] = useState<RoundDuration>(60);
  const [selectedDeck, setSelectedDeck] = useState<DeckDefinition>(
    ALL_DECK_LIST[0]
  );

  const [customDeck, setCustomDeck] = useState<CustomDeckData>(() =>
    loadCustomDeck()
  );
  const [isCustomModalOpen, setIsCustomModalOpen] = useState<boolean>(false);
  const [sharedNotice, setSharedNotice] = useState<string | null>(null);

  const [teamState, setTeamState] = useState<TeamScoreState>(() =>
    loadTeamState()
  );
  const [lastRoundTeam, setLastRoundTeam] = useState<1 | 2>(1);
  const [roundCards, setRoundCards] = useState<PlayedCard[]>([]);

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const initial = loadMutedPref();
    setAudioMuted(initial);
    return initial;
  });

  const [soundPack, setSoundPack] = useState<SoundPack>(() => {
    const initial = loadSoundPackPref();
    setAudioSoundPack(initial);
    return initial;
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    isDocumentFullscreen()
  );
  const canFullscreen = isFullscreenSupported();

  // Keep fullscreen state synced with browser fullscreen events
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(isDocumentFullscreen());
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Detect shared ?deck= URL parameter on initial mount so anyone can immediately play it
  useEffect(() => {
    const shared = parseSharedDeckFromUrl();
    if (shared && shared.prompts.length > 0) {
      saveCustomDeck(shared);
      resetSeenCards('custom');
      setCustomDeck(shared);
      setSelectedDeck(makeCustomDeckDefinition(shared));
      setSharedNotice(
        `Shared deck "${shared.title}" (${shared.prompts.length} prompts) loaded and ready!`
      );
      setScreen('ready');
    }
  }, []);

  // Persist team state in sessionStorage
  const updateTeamState = useCallback(
    (updater: (prev: TeamScoreState) => TeamScoreState) => {
      setTeamState((prev) => {
        const next = updater(prev);
        saveTeamState(next);
        return next;
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setAudioMuted(next);
      saveMutedPref(next);
      return next;
    });
  }, []);

  const handleChangeSoundPack = useCallback((pack: SoundPack) => {
    setSoundPack(pack);
    setAudioSoundPack(pack);
    saveSoundPackPref(pack);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const nextState = await toggleFullscreen();
    setIsFullscreen(nextState);
  }, []);

  const handleResetTeams = useCallback(() => {
    updateTeamState(() => ({ team1: 0, team2: 0, activeTeam: 1 }));
  }, [updateTeamState]);

  const handleSwapActiveTeam = useCallback(() => {
    updateTeamState((prev) => ({
      ...prev,
      activeTeam: prev.activeTeam === 1 ? 2 : 1,
    }));
  }, [updateTeamState]);

  const handleSelectDeck = useCallback((deck: DeckDefinition) => {
    setSelectedDeck(deck);
    setScreen('ready');
  }, []);

  const handleSaveCustomDeck = useCallback((deck: CustomDeckData) => {
    saveCustomDeck(deck);
    setCustomDeck(deck);
    resetSeenCards('custom');
  }, []);

  const handleSaveAndPlayCustomDeck = useCallback((deck: CustomDeckData) => {
    saveCustomDeck(deck);
    setCustomDeck(deck);
    resetSeenCards('custom');
    setSelectedDeck(makeCustomDeckDefinition(deck));
    setIsCustomModalOpen(false);
    setScreen('ready');
  }, []);

  const handleStartRound = useCallback(() => {
    setRoundCards([]);
    setScreen('playing');
  }, []);

  const handleFinishRound = useCallback(
    (cards: PlayedCard[]) => {
      releaseWakeLock();
      const roundScore = cards.filter((c) => c.outcome === 'correct').length;
      setRoundCards(cards);

      if (gameMode === 'teams') {
        const playingTeam = teamState.activeTeam;
        setLastRoundTeam(playingTeam);
        updateTeamState((prev) => ({
          team1: playingTeam === 1 ? prev.team1 + roundScore : prev.team1,
          team2: playingTeam === 2 ? prev.team2 + roundScore : prev.team2,
          activeTeam: playingTeam === 1 ? 2 : 1,
        }));
      }

      setScreen('results');
    },
    [gameMode, teamState.activeTeam, updateTeamState]
  );

  const handleAbortRound = useCallback(() => {
    releaseWakeLock();
    setScreen('home');
  }, []);

  // Tap-to-Fix on Results screen: toggles card between Correct and Passed, updating scores live
  const handleToggleCardOutcome = useCallback(
    (cardId: string) => {
      const targetCard = roundCards.find((c) => c.id === cardId);
      if (!targetCard) return;

      const wasCorrect = targetCard.outcome === 'correct';
      const nextOutcome = wasCorrect ? 'pass' : 'correct';
      const scoreDelta = wasCorrect ? -1 : 1;

      setRoundCards((prev) =>
        prev.map((card) =>
          card.id === cardId ? { ...card, outcome: nextOutcome } : card
        )
      );

      if (gameMode === 'teams') {
        updateTeamState((prev) => ({
          ...prev,
          team1:
            lastRoundTeam === 1
              ? Math.max(0, prev.team1 + scoreDelta)
              : prev.team1,
          team2:
            lastRoundTeam === 2
              ? Math.max(0, prev.team2 + scoreDelta)
              : prev.team2,
        }));
      }
    },
    [roundCards, gameMode, lastRoundTeam, updateTeamState]
  );

  const handlePlayAgain = useCallback(() => {
    setScreen('ready');
  }, []);

  const handleChangeCategory = useCallback(() => {
    releaseWakeLock();
    setScreen('home');
  }, []);

  return (
    <>
      {screen === 'home' && (
        <HomeScreen
          gameMode={gameMode}
          onChangeGameMode={setGameMode}
          teamState={teamState}
          onResetTeams={handleResetTeams}
          onSwapActiveTeam={handleSwapActiveTeam}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          soundPack={soundPack}
          onChangeSoundPack={handleChangeSoundPack}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          customDeck={customDeck}
          sharedNotice={sharedNotice}
          onDismissSharedNotice={() => setSharedNotice(null)}
          onSelectDeck={handleSelectDeck}
          onOpenCustomModal={() => setIsCustomModalOpen(true)}
        />
      )}

      {screen === 'ready' && (
        <ReadyScreen
          deck={selectedDeck}
          roundDuration={roundDuration}
          onChangeDuration={setRoundDuration}
          gameMode={gameMode}
          activeTeam={teamState.activeTeam}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          soundPack={soundPack}
          onChangeSoundPack={handleChangeSoundPack}
          onBack={handleChangeCategory}
          onStartRound={handleStartRound}
        />
      )}

      {screen === 'playing' && (
        <ActiveRoundScreen
          deck={selectedDeck}
          duration={roundDuration}
          onFinishRound={handleFinishRound}
          onAbortRound={handleAbortRound}
        />
      )}

      {screen === 'results' && (
        <ResultsScreen
          deck={selectedDeck}
          cards={roundCards}
          gameMode={gameMode}
          roundTeam={lastRoundTeam}
          teamState={teamState}
          onToggleCardOutcome={handleToggleCardOutcome}
          onPlayAgain={handlePlayAgain}
          onChangeCategory={handleChangeCategory}
        />
      )}

      <CustomDeckModal
        isOpen={isCustomModalOpen}
        initialDeck={customDeck}
        onClose={() => setIsCustomModalOpen(false)}
        onSave={handleSaveCustomDeck}
        onSaveAndPlay={handleSaveAndPlayCustomDeck}
      />
    </>
  );
}
