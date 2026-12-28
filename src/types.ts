export type DeckId =
  | 'act-it-out'
  | 'animals'
  | 'animals-with-jobs'
  | 'films'
  | 'famous-people'
  | 'games-and-books'
  | 'mix-up'
  | 'custom';

export interface DeckDefinition {
  id: DeckId;
  title: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  accentHex: string;
  borderGlow: string;
  prompts: string[];
}

export type RoundDuration = 60 | 90 | 120;

export type SoundPack = 'party' | 'arcade' | 'retro';

export type GameMode = 'free' | 'teams';

export type GameScreen = 'home' | 'ready' | 'playing' | 'results';

export type CardOutcome = 'correct' | 'pass' | 'timeout';

export interface PlayedCard {
  id: string;
  prompt: string;
  outcome: CardOutcome;
}

export interface TeamScoreState {
  team1: number;
  team2: number;
  activeTeam: 1 | 2;
}

export interface CustomDeckData {
  title: string;
  prompts: string[];
}
